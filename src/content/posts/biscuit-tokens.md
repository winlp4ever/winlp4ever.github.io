---
title: How biscuit tokens work, and why I like them more than JWTs
date: 2026-12-02
description: A walk through Biscuit, the authorization token that its holder can cut down to fewer rights without asking the server, and that anyone with a public key can verify. Where it came from (macaroons, Clever Cloud), how the chain of signatures works, the Datalog inside, and what it costs, with four figures that run real cryptography in your browser.
tags: [security, cryptography, auth]
category: code
glyph: biscuit
figures: 4
---

Here's a thing I want to do all the time. I have a token that can read and write my photos. I want to give a script a token that can only *read*, only the `/photos/` folder, and only until tomorrow. With a JWT I can't do that myself. I have to go back to whoever issued the token and ask for a smaller one, which means an endpoint, a round trip, and usually some code I didn't want to write.

Biscuit lets me do it on my own laptop, offline. I take my token, add a block that says "only read, only `/photos/`, only until tomorrow", and hand the result to the script. The script's token can do strictly less than mine, and any service holding one public key can check it without calling anyone. The first time I read that I didn't believe it could work, because the person cutting the token down doesn't have any of the issuer's secrets. This post is me working out how it does.

You don't need much to follow: what a hash is roughly, and the idea of a public and private key pair (my [RSA post](/blog/how-rsa-works/) covers that one). Every figure below runs real cryptography in your browser, with keys made fresh when the page loads.

## what a JWT is, and what it can't do

A JSON web token is three pieces of base64 glued together with dots: a header that says which algorithm signed it, a payload with the claims ("this is alice, she can read and write photos, until this time"), and a signature over the first two<sup><a href="#src-1">1</a></sup>. The most common algorithms are HS256, an HMAC with a secret only the issuer knows, and RS256, an RSA signature that anyone with the public key can check<sup><a href="#src-2">2</a></sup>.

The signature covers the exact bytes of the header and the payload. Change one character and it no longer fits. That's the whole point, it's what stops Alice from giving herself admin. It also stops her from giving herself *less*.

<figure class="wide">
<bs-jwt data-fig data-label="fig 1 · a JWT can't be narrowed by its holder">
<p class="fallback">A JWT signed with HMAC-SHA256 for alice, with the scope "photos:read photos:write". The server recomputes the HMAC over header and payload and compares it with the signature in the token: they match. If Alice edits the payload to drop "photos:write", the payload bytes change while the signature stays the same, so the server's HMAC no longer matches and the token is rejected. Adding "admin" is rejected the same way.</p>
</bs-jwt>
<figcaption><b>fig 1</b>A real HS256 token, signed in your browser with a made-up secret that stands for the issuer's. Switch between the versions: the server can't tell "Alice removed a right" from "Alice added one", both are just different bytes.</figcaption>
</figure>

So with a JWT, narrowing is the issuer's job. Every service that receives my token gets everything my token can do, and if I want a weaker one for a script, the issuer has to mint it.<span class="sn">JWTs have their own famous footguns too: libraries that accepted <code>"alg": "none"</code>, or that let an attacker switch RS256 to HS256 and sign with the public key as if it were a secret. RFC 8725 lists them<sup><a href="#src-3">3</a></sup>; Tim McLean's 2015 write-up is the classic<sup><a href="#src-4">4</a></sup>.</span>

## the problem that started it

Biscuit came out of Clever Cloud, a French hosting company. Geoffroy Couprie made the first commit in December 2018<sup><a href="#src-5">5</a></sup>, and when he announced the release in April 2021, after two years of work, he described the problem like this: one request from a user turns into a chain of calls between internal services, and "the service that launches virtual machines never hears about who requested a new deployment"<sup><a href="#src-6">6</a></sup>. The design notes put a number on the fan-out: one request can become "hundreds of internal requests between microservices", too many to check each one against a central authorization server<sup><a href="#src-7">7</a></sup>.

If the user's JWT travels down that chain, every service along the way holds the user's full rights. What you'd like is for each hop to pass on a weaker token than the one it received, without calling home. Someone had already half solved that.

## macaroons: chaining HMACs

In 2014 a team at Google published macaroons<sup><a href="#src-8">8</a></sup>. The trick is small enough to fit in a sentence: compute an HMAC over the token's id with the root secret, then use that result as the *key* for the HMAC of the first restriction, and so on. Each restriction (they call them caveats) is folded into the tag, and the tag of one step is the key of the next.

<figure class="wide">
<bs-mac data-fig data-label="fig 2 · a macaroon is a chain of HMACs">
<p class="fallback">A macaroon with the id "alice-photos" and up to three caveats: op = read, path starts with /photos/, expires 2026-12-03. Tag 0 is HMAC(root key, id); each later tag is HMAC(previous tag, caveat). Adding a caveat only needs the current tag. If the holder removes the last caveat but keeps the final tag, the server recomputes the chain from the root key, gets a different tag, and rejects the token.</p>
</bs-mac>
<figcaption><b>fig 2</b>Real HMAC-SHA256, computed in your browser. Add caveats, then try to remove one. The root key stands for the photo service's secret.</figcaption>
</figure>

Adding a caveat needs only the last tag, which the holder has, so anyone can narrow a macaroon. Removing one would mean going back a step, finding the tag *before* the last caveat, and HMAC doesn't run backwards. That's attenuation, offline, in about ten lines of code.

The catch is checking. To verify, you recompute the chain from the root secret, so only the service that holds that secret can check a macaroon. The paper says it plainly: macaroons have "the clear disadvantage of being verifiable only by the target service"<sup><a href="#src-8">8</a></sup>. In Clever Cloud's chain of services, that means every service that wants to check a token needs the root secret, and every service that has it can mint any token it likes. Couprie's question was the obvious next one: "what if we could attenuate the token, but still be able to verify it with public key cryptography?"<sup><a href="#src-6">6</a></sup>

## the trick: hand out a private key

With signatures instead of HMACs, the holder can't sign anything with the issuer's private key, so how do they add a block? Biscuit's answer (since version 2.0, in January 2022<sup><a href="#src-9">9</a></sup>) is to give them a different private key, one made for exactly one use.

Here's how a token is built, following the spec<sup><a href="#src-10">10</a></sup>:

1. The issuer writes the first block, the **authority** block, with the rights. It makes a fresh key pair (pk₁, sk₁), puts the public half pk₁ inside the block, and signs the block with its root private key.
2. The token is that block plus a **proof**: the private key sk₁, in the clear.
3. To attenuate, whoever holds the token makes another fresh pair (pk₂, sk₂), writes a block with pk₂ inside, signs it with sk₁ from the proof, and replaces the proof with sk₂. Then sk₁ is thrown away.

The person who receives that token has sk₂, so they can add a block of their own. They don't have sk₁, so they can't change the block before theirs or replace it with a laxer one. Each block also signs the previous block's signature, which glues them in order.

To check the whole thing you need one key, the issuer's root public key. Block 0's signature checks against it, block 1's checks against the pk₁ written inside block 0, block 2's against pk₂ inside block 1, and finally the private key in the proof has to be the partner of the public key in the last block.

<figure class="wide">
<bs-chain data-fig data-label="fig 3 · a biscuit is a chain of signatures">
<p class="fallback">A biscuit token with an authority block holding right("/photos/cat.jpg", "read") and right("/photos/cat.jpg", "write"). Each block shows the next public key it carries and its Ed25519 signature, and the proof at the bottom holds the next private key. Attenuating adds blocks such as check if operation("read"), signed with the key from the proof. Every signature verifies with the root public key alone. Editing block 1 after the fact breaks its signature; dropping the last block leaves a proof key that no longer matches; sealing replaces the private key with a final signature so no block can be added.</p>
</bs-chain>
<figcaption><b>fig 3</b>Real Ed25519 signatures from Web Crypto, with fresh keys on every page load. What each block signs is simplified: the spec adds tags, a version number and the algorithm to the signed bytes, and encodes blocks with protobuf.</figcaption>
</figure>

The seal button is the other half of the design. If I'm handing a token to something I don't want narrowing it further (or I want it frozen as it is), I sign the last block with the proof's private key and replace the key with that signature. Nobody holds a private key for the chain any more, so nobody can add a block, and the final signature still proves the token is intact.

Version 1.0 used fancier cryptography, "gamma signatures" (the history before that went through pairing-based cryptography and verifiable random functions)<sup><a href="#src-6">6</a></sup>. Version 2.0 replaced it with the plain chain above, on Ed25519. Since version 3.3 a block can also be signed with ECDSA on the P-256 curve<sup><a href="#src-11">11</a></sup>.

## what the blocks say: datalog

The blocks don't hold a list of scopes. They hold a small logic language, Datalog. If you've never seen it, it reads like a tiny Prolog. Biscuit's version has no negation<sup><a href="#src-10">10</a></sup>, and like any Datalog every evaluation finishes, which is what you want from something a stranger can write into your token.

- A **fact** is a row of data: `right("/photos/cat.jpg", "read");`
- A **check** is a condition that must hold: `check if operation("read");` passes only if the fact `operation("read")` exists.
- A **policy** lives on the service's side and decides: `allow if right($r, $op), resource($r), operation($op);` matches if there's a right for the resource and operation of this request.

When a request arrives, the service runs an **authorizer**. It adds the facts it knows about the request, like the resource, the operation and the current time, then evaluates the token's blocks together with its own policies. Every check in every block must pass, and the policies are tried in order until one matches. If none matches, the request is denied<sup><a href="#src-12">12</a></sup>.

<figure class="wide">
<bs-auth data-fig data-label="fig 4 · the authorizer">
<p class="fallback">The token's authority block has three rights: read and write on /photos/cat.jpg, read on /notes/todo.txt. Block 1 checks that the operation is read; block 2 checks that the resource starts with /photos/; block 3 tries to add right("/notes/todo.txt", "write"). The authorizer adds resource and operation facts for the request and the policy allow if right($r, $op), resource($r), operation($op). Reading cat.jpg is allowed. Writing is denied by block 1. Reading todo.txt is denied by block 2. With block 3 attached and blocks 1 and 2 removed, writing todo.txt is still denied, because the authorizer doesn't trust facts from block 3.</p>
</bs-auth>
<figcaption><b>fig 4</b>A small Datalog evaluator running in your browser, for the subset the figure needs: facts, checks and an allow policy (Biscuit also has rules, more expression types and deny policies). Pick a request and switch blocks on and off.</figcaption>
</figure>

Block 3 is the attack you'd try first. Checks can only take rights away, fine, but what if my added block just *states* a new right? That's what the scoping rules are for. By default a check or a policy only trusts facts from the authority block, from the authorizer, and from its own block. The docs spell out the consequence: "this model guarantees that adding a block can only restrict what a token can do"<sup><a href="#src-13">13</a></sup>. Block 3's fact exists, but only block 3's own checks can see it, and the policy that grants access never does. This rule arrived in a breaking change to v2 in March 2022<sup><a href="#src-14">14</a></sup>; version 3 added `trusting` annotations for when you deliberately want a block to trust facts signed by some other key.

That last part is what third-party blocks are for. A block can carry a signature from an outside party that never saw the token, say a social network vouching that Alice is in some group, so a file service can check group membership without ever calling the social network<sup><a href="#src-15">15</a></sup>.

## why I like it more than JWTs

Put together, I get the thing from the first paragraph. My script's token is my token plus one block:

```
check if operation("read");
check if resource($r), $r.starts_with("/photos/");
check if time($t), $t <= 2026-12-03T00:00:00Z;
```

I wrote that block on my machine, with nobody's permission, and the photo service checks the result with a public key it already had. The script can narrow it again before passing it on, and can't widen it.

The other thing I like is less flashy. A JWT's `scope` is a string, and what it means is decided by whatever code reads it, slightly differently in every service. A biscuit's restrictions are Datalog with one meaning, written down in a spec, evaluated by the same kind of authorizer everywhere. And every block's signature doubles as a revocation id, so a service can ban one attenuated token without banning the one it came from<sup><a href="#src-10">10</a></sup>.

## what it costs

Each block makes the token bigger: its Datalog, a 32-byte public key and a 64-byte signature, before encoding. The Rust library's own example token is 249 bytes, and 385 after one block<sup><a href="#src-16">16</a></sup>. That's fine in a header and gets awkward if you attenuate ten times.

Revocation still needs state. Biscuit gives you an id to revoke, but someone still has to keep a list of revoked ids and every service has to check it. The project lists this as a non-goal<sup><a href="#src-17">17</a></sup>, which I appreciate, because JWTs have the same problem and are less upfront about it.

And it's a smaller world than JWT. The README lists full v3 implementations in Rust, Haskell, Python, C# and WebAssembly (for JavaScript), while Java is partway through v3.3 and Go stops at v3.0, and the README says the project is still looking for an audit<sup><a href="#src-5">5</a></sup>. In July 2024 the maintainers published an advisory about a key-confusion bug in third-party blocks<sup><a href="#src-18">18</a></sup>, which is a reminder that a chain of signatures with private keys travelling inside the token is clever, and clever is where bugs live. The project moved to the Eclipse Foundation in February 2025, with Outscale sponsoring the move and the same maintainers in charge<sup><a href="#src-19">19</a></sup>.

## exercises

<details class="ex">
<summary><span class="ex-n">E1</span><span class="ex-t">Make block 3 work</span><span class="ex-d"><b>●</b>○○ figure</span></summary>
<div class="ex-b">

In fig 4, try every combination of requests and blocks. Is there any way to get "write todo.txt" allowed? Why not?

<details><summary>hint</summary>

The allow policy needs a `right` fact for todo.txt and write. Which blocks can it see facts from?

</details>
<details><summary>solution</summary>

No. The only `right("/notes/todo.txt", "write")` fact lives in block 3, and the policy trusts only the authority block and the authorizer. Removing blocks 1 and 2 doesn't help: they only take rights away, and the authority block never granted that one.

</details>
</div>
</details>

<details class="ex">
<summary><span class="ex-n">E2</span><span class="ex-t">Why sign the previous signature?</span><span class="ex-d"><b>●●</b>○ think</span></summary>
<div class="ex-b">

In fig 3 each block signs its own Datalog, the next public key, and the previous block's signature. Suppose blocks didn't include the previous signature. What could someone holding two tokens from the same issuer do?

<details><summary>hint</summary>

Think about the very first block. What does its signature say about which blocks may come after it?

</details>
<details><summary>solution</summary>

Without the link, a block is tied only to the key it was signed with, not to the exact block before it. That opens the door to taking blocks from one token and splicing them onto another in ways the signer never intended. Biscuit 3.3 hardened this: its versioned block signature was introduced "to prevent block re-use"<sup><a href="#src-11">11</a></sup>.

</details>
</div>
</details>

<details class="ex">
<summary><span class="ex-n">E3</span><span class="ex-t">Who can check a macaroon?</span><span class="ex-d"><b>●</b>○○ think</span></summary>
<div class="ex-b">

Alice holds a macaroon from the photo service (fig 2). Can she check, on her own, that it hasn't been tampered with? Can a second service that the photo service trusts?

<details><summary>hint</summary>

What does the server need to recompute the tag?

</details>
<details><summary>solution</summary>

Neither can, unless they get the root key. Recomputing the chain starts from the root secret, and anyone who has that secret can also mint new macaroons. With a biscuit, both can check, using only the public key.

</details>
</div>
</details>

<details class="sources">
<summary>sources</summary>
<ol>
<li id="src-1"><a href="https://www.rfc-editor.org/rfc/rfc7519.html">RFC 7519, JSON web token (JWT) (May 2015)</a></li>
<li id="src-2"><a href="https://www.rfc-editor.org/rfc/rfc7518.html">RFC 7518, JSON web algorithms (JWA) (May 2015)</a></li>
<li id="src-3"><a href="https://www.rfc-editor.org/rfc/rfc8725.html">RFC 8725, JSON web token best current practices (February 2020)</a></li>
<li id="src-4"><a href="https://auth0.com/blog/critical-vulnerabilities-in-json-web-token-libraries/">Tim McLean, critical vulnerabilities in JSON web token libraries, Auth0 (March 2015)</a></li>
<li id="src-5"><a href="https://github.com/eclipse-biscuit/biscuit">eclipse-biscuit/biscuit on GitHub: README and commit history (read 2 December 2026)</a></li>
<li id="src-6"><a href="https://clever.cloud/blog/engineering/2021/04/12/introduction-to-biscuit/">Geoffroy Couprie, Biscuit, the foundation for your authorization systems, Clever Cloud (12 April 2021)</a></li>
<li id="src-7"><a href="https://github.com/eclipse-biscuit/biscuit/blob/main/DESIGN.md">Biscuit DESIGN.md (read 2 December 2026)</a></li>
<li id="src-8"><a href="https://research.google/pubs/macaroons-cookies-with-contextual-caveats-for-decentralized-authorization-in-the-cloud/">Birgisson, Politz, Erlingsson, Taly, Vrable and Lentczner, macaroons: cookies with contextual caveats for decentralized authorization in the cloud, NDSS 2014</a></li>
<li id="src-9"><a href="https://www.biscuitsec.org/blog/biscuit-2-0/">Biscuit 2.0 release (24 January 2022)</a></li>
<li id="src-10"><a href="https://github.com/eclipse-biscuit/biscuit/blob/main/SPECIFICATIONS.md">Biscuit specification, SPECIFICATIONS.md (read 2 December 2026)</a></li>
<li id="src-11"><a href="https://www.biscuitsec.org/blog/biscuit-3-3/">Biscuit 3.3 (27 November 2024)</a></li>
<li id="src-12"><a href="https://doc.biscuitsec.org/getting-started/my-first-biscuit.html">Biscuit documentation, my first biscuit (read 2 December 2026)</a></li>
<li id="src-13"><a href="https://doc.biscuitsec.org/reference/datalog.html">Biscuit documentation, Datalog reference (read 2 December 2026)</a></li>
<li id="src-14"><a href="https://www.biscuitsec.org/blog/new-v2-breaking-changes/">Biscuit blog, new v2 breaking changes (26 March 2022)</a></li>
<li id="src-15"><a href="https://www.biscuitsec.org/blog/third-party-blocks-why-how-when-who/">Biscuit blog, third-party blocks: why, how, when, who? (15 August 2022)</a></li>
<li id="src-16"><a href="https://docs.rs/biscuit-auth/6.0.0/src/biscuit_auth/lib.rs.html">biscuit-auth 6.0.0 crate documentation, lib.rs example (read 2 December 2026)</a></li>
<li id="src-17"><a href="https://www.biscuitsec.org/docs/why-biscuit/">Biscuit documentation, why Biscuit (read 2 December 2026)</a></li>
<li id="src-18"><a href="https://www.biscuitsec.org/blog/public-key-confusion/">Biscuit blog, public key confusion in third-party blocks (31 July 2024)</a></li>
<li id="src-19"><a href="https://www.biscuitsec.org/blog/joining-eclipse/">Biscuit blog, joining the Eclipse Foundation (4 February 2025)</a></li>
</ol>
</details>
