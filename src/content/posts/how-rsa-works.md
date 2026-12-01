---
title: How RSA works, from clock arithmetic to a key you can type into
date: 2026-11-30
description: A beginner's walk through RSA, the public-key system behind signed software and most HTTPS certificates. Clock arithmetic, why multiplying is easy and factoring is hard, how a key pair is made, why decryption gives the message back, and what real RSA adds, with seven figures that compute every number in your browser.
tags: [cryptography, math, security]
category: code
glyph: key
figures: 7
math: true
---

There's a rumor circulating over the last few days that AI labs have cracked RSA-2048<sup><a href="#src-1">1</a></sup>, and it scared the whole internet. Why? Today RSA is one of the most used algorithms and basically the backbone of the security of most information systems in the world, so a much faster way to crack it would have enormous consequences for our lives (imagine if it could crack into your bank account, your phone, etc.). So it may be a good moment to understand a bit what it is, I guess.

You need school arithmetic and some patience with remainders. Every number in the figures below is computed in your browser, and the last figure is a working RSA you can type a message into.

## the problem with sharing a key

Say you want to send your card number to a shop you've never dealt with before. You want to scramble it so that only the shop can read it.

The old way to scramble needs one secret key that both sides share: you lock with it, the shop unlocks with the same key. But you and the shop have never met, so how do you agree on that key? If you send it over the internet, anyone listening gets the key too, and can unlock everything that follows.

In 1976 Whitfield Diffie and Martin Hellman proposed a way out: split the key in two<sup><a href="#src-2">2</a></sup>.

- a **public key** that can only lock. The shop publishes it, and anyone can have it: you, other customers, and also the attacker.
- a **private key** that unlocks. The shop keeps it and never sends it anywhere.

You lock your card number with the shop's public key and send it. The attacker sees the locked number and has the public key too, but the public key can't unlock anything. Only the private key can, and it never left the shop. So the public key is what lets a stranger send you a secret without the two of you ever agreeing on anything in private.

Diffie and Hellman didn't have a concrete way to build such a pair for encryption. A year later, three researchers at MIT, Ron Rivest, Adi Shamir and Leonard Adleman, found one, and their initials became the name<sup><a href="#src-3">3</a></sup>.<span class="sn">Clifford Cocks at GCHQ, the British signals agency, found the same scheme in 1973. It stayed classified until 1997<sup><a href="#src-4">4</a></sup>.</span>

## a padlock you can hand out

Think of the public key as an open padlock. Bob makes a pile of them and hands them out to anyone who asks. Alice puts her message in a box, snaps one of Bob's padlocks shut, and sends the box. Once it's shut, Alice herself can't open it again. Only Bob's key can.

In RSA the padlock and the key are numbers, and so is the message. Fig 1 is the whole trip with the small example key this post uses all the way through.

<figure class="wide">
<rsa-mail data-fig data-label="fig 1 · the whole trip">
<p class="fallback">Bob makes a key pair: a public key, n = 3233 and e = 17, and a private key, d = 2753, which he keeps. He sends the public key to Alice. Alice's message is the number 65. She computes 65 to the power 17, mod 3233, which is 2790, and sends 2790. Eve, listening on the internet, sees n, e and 2790; to read the message she needs d, and finding d needs the factors of 3233. Bob computes 2790 to the power 2753, mod 3233, and gets 65 back.</p>
</rsa-mail>
<figcaption><b>fig 1</b>Locking and unlocking with a toy key. The arithmetic is real: you can check both powers in fig 6. Real keys are the same shape, with n about 617 digits long.</figcaption>
</figure>

Here is what happens in it, with only numbers.

Alice's message is the number 65. (Computers already store text as numbers: 65 is the code for the letter A.) Bob's public key is two numbers, 3233 and 17. To lock her message, Alice does two things:

1. She raises 65 to the power 17, $$65^{17}$$, a number 31 digits long.
2. She divides that by 3233 and keeps only the remainder, the bit left over. The remainder is 2790.

2790 is what goes over the internet. To unlock it, Bob does the same two things with his private number, 2753, in place of 17: he raises 2790 to the power 2753, divides by 3233, and keeps the remainder. He gets 65 back.

Notice what Eve has: the public key, 3233 and 17, and the locked number 2790. She can lock messages of her own with it, exactly as Alice did. What she can't do is go backwards from 2790 to 65, because that needs 2753, and 2753 never left Bob.

That's the whole of RSA: same recipe, two different powers, and the second one undoes the first. The rest of this post explains why that works, where 3233, 17 and 2753 come from, and why Eve can't do what Bob does.

## clock arithmetic

Step 2 above, "divide and keep the remainder", has a short name: **mod**. 17 divided by 5 is 3, with 2 left over, so we write 17 mod 5 = 2.

You do this every day with a clock. If it's 0:00 now, 38 hours later a 12-hour clock shows 2, because 38 is three full laps of 12 hours plus 2 more. The clock forgets the full laps and only shows the remainder. 38 mod 12 = 2.

<figure class="wide">
<rsa-clock data-fig data-label="fig 2 · clock arithmetic">
<p class="fallback">A clock with n positions, numbered 0 to n − 1. Walking x steps from 0 lands on x mod n. With n = 12 and x = 38: 38 = 3 × 12 + 2, so three full laps and two more steps, landing on 2. With n = 7, the same idea gives the day of the week: 38 days after a Monday is a Thursday.</p>
</rsa-clock>
<figcaption><b>fig 2</b>Drag x to walk around the clock; the green arc is the part of the walk that's left after the full laps. Switch n to 7 for days of the week, or 33 for the clock fig 4 uses.</figcaption>
</figure>

One fact about mod makes RSA possible: you can take the remainder in the middle of a calculation, as often as you like, and the final remainder doesn't change. Take 7 × 8 mod 5:

- multiply first: 7 × 8 = 56, and 56 mod 5 = 1
- or take remainders first: 7 mod 5 = 2 and 8 mod 5 = 3, then 2 × 3 = 6, and 6 mod 5 = 1

Same answer, 1, and the second way never dealt with a number bigger than 6.

A power is only repeated multiplication, so Alice can do the same thing. She never has to write down the 31-digit number. She multiplies by 65, takes the remainder, multiplies by 65 again, takes the remainder, and so on:

- 65 × 65 = 4225, and 4225 mod 3233 = 992
- 992 × 65 = 64480, and 64480 mod 3233 = 3053
- … and so on until seventeen 65s have been multiplied together. The last remainder is 2790.

No number along the way is bigger than about 3233 × 3233. That matters a lot for Bob, whose power 2753 would otherwise give a number with about 9,500 digits. Fig 6 shows an even quicker way to do it.

## a one-way street

RSA needs something that's easy to do and hard to undo. That thing is multiplication. Multiplying two primes takes one step, even for primes hundreds of digits long. Going back, from the product to the two primes, is **factoring**, and nobody knows a fast way to do it.

The simplest way to factor is trial division: try 3, 5, 7, 9 and so on, until one divides evenly. Fig 3 runs it in your browser.

<figure class="wide">
<rsa-factor data-fig data-label="fig 3 · easy one way, hard the other">
<p class="fallback">Multiplying 3109 by 4703 gives 14,621,627 in one step. Finding 3109 again from 14,621,627 by dividing by 3, 5, 7, 9 and so on takes 1,554 tries. For a 12-digit product it takes about 155,000 tries, and for a 14-digit one about 1.55 million. Every two extra digits multiply the work by ten, so a 617-digit number, the size of an RSA-2048 key, would need about 10 to the power 308 tries.</p>
</rsa-factor>
<figcaption><b>fig 3</b>Pick a size and watch trial division run; the counts are real and the milliseconds depend on your machine. The dashed rows are estimates, about √n ÷ 2 tries. The bar for 617 digits is to scale on the log axis.</figcaption>
</figure>

Every two extra digits make the search ten times longer. 617 digits would take about $$10^{308}$$ tries. For comparison, there are something like $$10^{80}$$ atoms in the observable universe.

Real attackers don't use trial division. The best known method, the general number field sieve, is enormously faster, and it's what set the public records. In 2020 a team factored RSA-250, an 829-bit number, using about 2,700 CPU core-years<sup><a href="#src-5">5</a></sup>. In September 2026 Stephen Weis factored the 896-bit RSA-896 with help from Claude<sup><a href="#src-6">6</a></sup>, which is the current record. Each extra bit makes the sieve noticeably slower, and 2048 bits is a long way from 896.

## powers that come back around

Here's the strange part that makes RSA work. Pick a clock, say n = 33, take any number m, and keep multiplying it by itself, writing down the remainder each time: $$m^1, m^2, m^3, \ldots \bmod 33$$. The remainders don't wander forever. They come back round to m.

<figure class="wide">
<rsa-cycle data-fig data-label="fig 4 · powers come round again">
<p class="fallback">A table of m to the power k, mod 33, for every m from 0 to 32 and every k from 1 to 21. For m = 7 the row reads 7, 16, 13, 25, 10, 4, 28, 31, 19, 1, then repeats: 7, 16, … The 21st column equals the 1st column in every single row. For n = 33 every row already repeats at k = 11 too; the note under the next paragraph says why. For m = 10 the row alternates 10, 1, 10, 1.</p>
</rsa-cycle>
<figcaption><b>fig 4</b>Each row is one m, each column one power k; darker cells have bigger remainders. The two green columns, k = 1 and k = 21, match in every row. Hover or tap a row to read its numbers.</figcaption>
</figure>

Why 21? Because 33 = 3 × 11, and (3 − 1) × (11 − 1) = 20. That number is called φ(n), "phi of n". The rule, worked out by Fermat in the 1600s and generalised by Euler in the 1700s<sup><a href="#src-7">7</a></sup>, is that for n = p × q with two different primes, raising to the power φ(n) + 1 always gives back what you started with:

$$m^{\varphi(n)+1} \bmod n = m$$

And the cycle keeps going: power 41 = 2 × 20 + 1 gives m back too, and so does any power that's a multiple of 20, plus 1.<span class="sn">In fig 4 every row comes back even sooner, at 11. The smallest exponent that works for every row is called the Carmichael function, here λ(33) = 10, and φ is always a multiple of λ, which is why φ + 1 works too. φ is the textbook choice. Some libraries use λ instead; it gives a smaller d that works just as well.</span>

That's the trick. If I can find two numbers e and d with e × d = (a multiple of φ) + 1, then raising to e and then raising to d is the same as raising to φ + 1, or 2φ + 1, or some kφ + 1, which gives m back. e scrambles, d unscrambles. And working out φ needs p and q, which is exactly what fig 3 says nobody can get from n.

## making a key pair

Fig 5 builds the key from fig 1 one step at a time.

<figure class="wide">
<rsa-keys data-fig data-label="fig 5 · making a key pair">
<p class="fallback">Six steps. Pick two secret primes, p = 61 and q = 53. Multiply them: n = 3233, which is public. Compute φ = 60 × 52 = 3120, which is secret. Pick a public exponent e = 17, which shares no factor with 3120. Find the private exponent d = 2753, because 17 × 2753 = 46801 = 15 × 3120 + 1. The public key is (3233, 17), the private key is 2753, and p, q and φ are thrown away.</p>
</rsa-keys>
<figcaption><b>fig 5</b>Green cards are public, dashed ones are secret. Step through with the buttons. This is the textbook example from Wikipedia's RSA article<sup><a href="#src-8">8</a></sup>.</figcaption>
</figure>

The step that looks like magic is finding d. It's a puzzle: which d makes 17 × d one more than a multiple of 3120? The **extended Euclidean algorithm**, a cousin of the gcd method from school, answers it in a handful of divisions. In Python it's one call, and the whole of fig 1 fits in seven lines:

```python
p, q = 61, 53
n = p * q                  # 3233, public
phi = (p - 1) * (q - 1)    # 3120, secret
e = 17                     # public
d = pow(e, -1, phi)        # 2753, the private key (Python 3.8+)

c = pow(65, e, n)          # lock 65: 2790
assert pow(c, d, n) == 65  # unlock: 65 again
```

A real key generator does the same thing with primes of about 309 digits each. It finds them by picking random odd numbers of the right size and testing them until one is prime. Testing whether a number is prime is fast (there are quick probabilistic tests), even though splitting a number into its primes is slow, and RSA is built on that gap.

## computing huge powers

$$2790^{2753}$$ has about 9,500 digits, and the powers in a real key have exponents hundreds of digits long. Multiplying 2,752 times would already be slow; multiplying about $$10^{616}$$ times is impossible. The fix is **square-and-multiply**: write the exponent in binary and read it from the left. For each bit, square what you have, which doubles the exponent. If the bit is 1, also multiply by m, which adds one. Take the remainder after every step so the numbers stay small.

<figure class="wide">
<rsa-power data-fig data-label="fig 6 · square and multiply">
<p class="fallback">To compute 65 to the power 17 mod 3233: 17 is 10001 in binary. Start with 65 for the first bit, then square four times, multiplying by 65 after the last square because the last bit is 1. That's 5 multiplications instead of 16, and the answer is 2790. To unlock, 2790 to the power 2753: 2753 is 101011000001 in binary, 12 bits, and square-and-multiply finishes in 15 multiplications instead of 2,752. The answer is 65.</p>
</rsa-power>
<figcaption><b>fig 6</b>Step through the bits of the exponent. Green marks the bit being read; the line under the bits shows the power computed so far. Switch to "unlock" for the 12-bit exponent 2753.</figcaption>
</figure>

The number of multiplications is between one and two times the number of bits. A 2048-bit exponent takes around 3,000 multiplications of 2048-bit numbers, which a laptop does in about a millisecond.

## why unlocking gives the message back

Now the pieces fit. Lock, then unlock:

$$(m^e)^d = m^{e \cdot d}$$

d was chosen so that $$e \cdot d = k \cdot \varphi(n) + 1$$ for some whole number k. With our key, 17 × 2753 = 15 × 3120 + 1, so k = 15. Then:

$$m^{e \cdot d} = m^{15 \cdot 3120 + 1} \equiv m \pmod{3233}$$

That's the cycle from fig 4: every $$\varphi(n)$$ multiplications bring m back to where it started, and the + 1 lands exactly on m.<sup><a href="#fn-euler" id="fnref-euler" aria-label="footnote: messages that share a factor with n">*</a></sup>

Eve has n and e. To find d she needs φ(n), and to get φ(n) she needs p and q. As far as anyone has publicly shown, there's no way around factoring n.

<p class="fn" id="fn-euler"><a href="#fnref-euler" aria-label="back to the text">*</a> Euler's theorem as usually stated needs m to share no factor with n. RSA works for every m below n anyway, including the rare ones that are multiples of p or q: check the result mod p and mod q separately and the Chinese remainder theorem glues them together. Fig 4 shows it: the rows for multiples of 3 and 11 come back at column 21 too.</p>

## try it

Fig 7 is a working toy RSA. It turns each character into its ASCII code and locks each one separately.

<figure class="wide">
<rsa-toy data-fig data-label="fig 7 · a toy RSA you can type into">
<p class="fallback">The message HELLO with the key p = 61, q = 53, n = 3233, e = 17, d = 2753. Each letter becomes its character code: H is 72, E is 69, L is 76, O is 79. Each code is locked with m to the power 17 mod 3233 and unlocked with c to the power 2753 mod 3233, giving the letters back. The two Ls lock to the same number, which shows that this textbook RSA leaks repeated letters.</p>
</rsa-toy>
<figcaption><b>fig 7</b>Type up to ten characters and switch keys. The middle row is what travels over the wire. Toy keys only: anyone can factor these n in their head.</figcaption>
</figure>

Type HELLO and look at the two Ls. Same letter in, same number out. An eavesdropper who can't read a single letter can still see which ones repeat, and with enough text, that's enough to guess the rest, the same way you'd crack a newspaper cryptogram.

## what real RSA adds

The math above is called **textbook RSA**, and nobody uses it as is. Three changes matter.

**Padding.** Before locking, the message is mixed with fresh random bytes in a structured way, so the same message never produces the same ciphertext twice. The standard scheme is OAEP<sup><a href="#src-9">9</a></sup>. Padding also blocks a family of tricks where an attacker multiplies ciphertexts together to learn something, since RSA without padding has the property that $$(a \cdot b)^e = a^e \cdot b^e$$. Getting padding wrong has cost real systems: Daniel Bleichenbacher's 1998 attack on the older PKCS#1 v1.5 padding let an attacker decrypt messages by watching which ones a server rejected<sup><a href="#src-10">10</a></sup>, and variants of it kept turning up in TLS libraries for twenty years.

**Size.** Today's minimum is a 2048-bit n, 617 digits. NIST's current draft plan deprecates 2048-bit RSA after 2030 and disallows it after 2035, because of quantum computers (more on that below)<sup><a href="#src-11">11</a></sup>.

**RSA rarely encrypts your data.** It's slow next to symmetric ciphers like AES, and it can only lock a message shorter than n. In practice RSA's main job today is signatures.

## signatures: running it backwards

Swap the keys round. Bob raises a message to his *private* d: $$s = m^d \bmod n$$. Anyone can raise s to the *public* e and check that they get m back. Only the holder of d could have produced an s that passes, so s proves Bob signed m. (In practice Bob signs a hash of the message, with padding again, the PSS scheme.)

This is where you meet RSA every day. When your browser opens an HTTPS page, the server proves it is who it claims to be with a certificate, and that certificate is very often signed with RSA. The encryption key for the session itself is agreed a different way. TLS 1.3, the current version, dropped the old mode where the browser locked a key with the server's RSA public key<sup><a href="#src-12">12</a></sup>. One reason: if the server's private key leaked years later, every recorded session could be unlocked.

## is it still safe

Against ordinary computers, yes, as far as anything public shows. The records in fig 3's section are still far below 2048 bits, and last week's rumour came with no factored number. A real break would be easy to prove: publish the two primes of the RSA-2048 challenge number, and anyone can check them by multiplying.

The serious long-term threat is quantum computers. In 1994 Peter Shor found a quantum algorithm that factors in polynomial time<sup><a href="#src-13">13</a></sup>. It needs a large, error-corrected quantum computer that doesn't exist yet. That's why NIST published new **post-quantum** standards in 2024, and why the main one for key exchange, ML-KEM, is built on lattice problems rather than factoring<sup><a href="#src-14">14</a></sup>. Browsers already use it alongside the classical methods.

What I find nice about RSA is how little is in it. Two primes, one multiplication, one remainder, one power. Everything else, the padding, the sizes, the protocols, is there because people found ways to attack the simple version.

## exercises

<details class="ex">
<summary><span class="ex-n">E1</span><span class="ex-t">Your own key by hand</span><span class="ex-d"><b>●</b>○○ by hand</span></summary>
<div class="ex-b">

Build a key from p = 5 and q = 11 with e = 3. Find n, φ and d, then lock m = 7 and unlock it again.

<details><summary>hint</summary>

φ = 4 × 10 = 40. You want 3 × d = 40k + 1; try k = 1 and k = 2.

</details>
<details><summary>solution</summary>

n = 55, φ = 40, d = 27 (3 × 27 = 81 = 2 × 40 + 1). Lock: 7³ = 343 = 6 × 55 + 13, so c = 13. Unlock: 13²⁷ mod 55 = 7.

</details>
</div>
</details>

<details class="ex">
<summary><span class="ex-n">E2</span><span class="ex-t">Play Eve</span><span class="ex-d"><b>●</b>○○ by hand</span></summary>
<div class="ex-b">

You intercept c = 2 sent with the public key n = 91, e = 5. Recover the message.

<details><summary>hint</summary>

91 is small enough to factor with trial division (fig 3). Then do what Bob does in fig 5.

</details>
<details><summary>solution</summary>

91 = 7 × 13, so φ = 6 × 12 = 72 and d = 29 (5 × 29 = 145 = 2 × 72 + 1). 2²⁹ mod 91 = 32, so m = 32. Check: 32⁵ mod 91 = 2.

</details>
</div>
</details>

<details class="ex">
<summary><span class="ex-n">E3</span><span class="ex-t">Why not e = 2?</span><span class="ex-d"><b>●●</b>○ proof</span></summary>
<div class="ex-b">

Explain why e can never be 2 in RSA. Then explain why e = 3 doesn't work when p = 7.

<details><summary>hint</summary>

d exists only if e shares no factor with φ = (p − 1)(q − 1).

</details>
<details><summary>solution</summary>

p and q are odd primes, so p − 1 and q − 1 are even and φ is even. 2 shares the factor 2 with φ, so there is no d. With p = 7, p − 1 = 6 is a multiple of 3, so 3 shares a factor with φ and has no d either.

</details>
</div>
</details>

<details class="sources">
<summary>sources</summary>
<ol>
<li id="src-1"><a href="https://hacked.com/news/musk-ai-rsa-2048-encryption-rumor/">Hacked.com, Musk confirms he's heard the rumor that AI cracked RSA-2048 (November 2026)</a></li>
<li id="src-2"><a href="https://ee.stanford.edu/~hellman/publications/24.pdf">Diffie and Hellman, new directions in cryptography, IEEE Transactions on Information Theory 22(6) (1976)</a></li>
<li id="src-3"><a href="https://people.csail.mit.edu/rivest/Rsapaper.pdf">Rivest, Shamir and Adleman, a method for obtaining digital signatures and public-key cryptosystems, Communications of the ACM 21(2) (1978)</a></li>
<li id="src-4"><a href="https://en.wikipedia.org/wiki/Clifford_Cocks">Wikipedia, Clifford Cocks (read 30 November 2026)</a></li>
<li id="src-5"><a href="https://en.wikipedia.org/wiki/RSA_numbers#RSA-250">Wikipedia, RSA numbers: RSA-250 (read 30 November 2026)</a></li>
<li id="src-6"><a href="https://en.wikipedia.org/wiki/Integer_factorization_records">Wikipedia, integer factorization records (read 30 November 2026)</a></li>
<li id="src-7"><a href="https://en.wikipedia.org/wiki/Euler%27s_theorem">Wikipedia, Euler's theorem (read 30 November 2026)</a></li>
<li id="src-8"><a href="https://en.wikipedia.org/wiki/RSA_(cryptosystem)#Example">Wikipedia, RSA (cryptosystem): example (read 30 November 2026)</a></li>
<li id="src-9"><a href="https://www.rfc-editor.org/rfc/rfc8017">RFC 8017, PKCS #1: RSA cryptography specifications version 2.2</a></li>
<li id="src-10"><a href="https://archiv.infsec.ethz.ch/education/fs08/secsem/bleichenbacher98.pdf">Bleichenbacher, chosen ciphertext attacks against protocols based on the RSA encryption standard PKCS #1, CRYPTO 1998</a></li>
<li id="src-11"><a href="https://csrc.nist.gov/pubs/ir/8547/ipd">NIST IR 8547 (initial public draft), transition to post-quantum cryptography standards (2024)</a></li>
<li id="src-12"><a href="https://www.rfc-editor.org/rfc/rfc8446">RFC 8446, the transport layer security (TLS) protocol version 1.3</a></li>
<li id="src-13"><a href="https://arxiv.org/abs/quant-ph/9508027">Shor, polynomial-time algorithms for prime factorization and discrete logarithms on a quantum computer (1994; SIAM Journal on Computing 1997)</a></li>
<li id="src-14"><a href="https://csrc.nist.gov/pubs/fips/203/final">NIST FIPS 203, module-lattice-based key-encapsulation mechanism standard (2024)</a></li>
</ol>
</details>
