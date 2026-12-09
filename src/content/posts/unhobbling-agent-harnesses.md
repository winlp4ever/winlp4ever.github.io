---
title: "Babysit the model less: Anthropic's latest harness post"
date: 2026-12-09T16:00:00Z
description: Anthropic's latest harness post says to stop over-managing current Claude models. Verification after every step, fixed teams of specialist sub-agents and rules in capital letters mostly add tokens without improving results. Here's the summary, in figures.
tags: [ai, agents, claude]
category: ai
glyph: goldilocks
figures: 9
---

A lot of agent work this year went into the loop around the model. People call it loop engineering: a planner, a router, a team of specialist sub-agents each with its own skills and prompt, a reviewer after every step, and instructions to verify everything twice. Plenty of prompts end with "make no mistakes.", which started as an internet meme and is now a habit.

Anthropic's latest harness post, by Lance Martin on 8 December, says most of that is no longer needed<sup><a href="#src-1">1</a></sup>. **On his benchmark, each of these patterns added 11% to 89% to the cost of a ticket and none of them improved accuracy.** My one-line version: babysit the model less. His version: "as Claude gets more capable, it's important to get out of Claude's way by removing structure that is no longer helpful."

In October I wrote that [the best agent harness is a while loop and a lot of upkeep](/blog/best-agent-harness/). This post is about the part of that upkeep that deletes things.

<figure class="wide">
<uh-fit data-fig data-label="fig 1 · the peak moves">
<p class="fallback">Two curves of score against how much structure a harness adds. The older model's curve peaks at a fairly high amount of structure. The newer model's curve peaks higher and further left, at less structure. A harness tuned for the older model, run with the newer one, lands on the newer curve's right slope, below its peak. Taking structure out moves it up to the new peak.</p>
</uh-fit>
<figcaption><b>fig 1</b>A harness tuned for one model holds the next one back. <span class="m">Redrawn from the first figure in Martin's post<sup><a href="#src-1">1</a></sup>. The curves are illustrative.</span></figcaption>
</figure>

## where the structure came from

Anthropic's 2024 guide to agents said to start simple and add complexity only when needed<sup><a href="#src-2">2</a></sup>. Each piece that followed answered a failure someone could see. A "think" tool helped Claude 3.7 Sonnet on multi-step tool use<sup><a href="#src-3">3</a></sup>. A claude.ai clone built by Opus 4.5 got an initializer agent and a 200-feature checklist<sup><a href="#src-4">4</a></sup>. Opus 4.5 needed sprints and an evaluator to finish a game maker: 6 hours and $200, where a solo run took 20 minutes, cost $9 and shipped a game that ignored input<sup><a href="#src-5">5</a></sup>. One model later most of it could go. Prithvi Rajasekaran, who built that game-maker harness, put it this way: "every component in a harness encodes an assumption about what the model can't do on its own."

<figure class="wide">
<uh-history data-fig data-label="fig 2 · when each piece went">
<p class="fallback">Seven pieces of harness structure and the model that made each one unnecessary. Reasoning written out in tags, from before built-in thinking until Opus 5.5, which always thinks and may refuse requests to write its reasoning out. "Double-check your work" instructions, until Opus 5, which checks its own work. 80% of Claude Code's system prompt, cut for Opus 5 and Fable 5 in July 2026. The think tool, from Claude 3.7 Sonnet until interleaved thinking arrived with Claude 4. Context resets with a handoff file, from Sonnet 4.5 until Opus 4.5. Sprints with an evaluator after each, from Opus 4.5 until Opus 4.6, which needed one QA pass at the end. The Prove2Me coordination platform, used with a model close to Fable 5.1 and replaced by git and a shared Postgres database with Fable 5.2.</p>
</uh-history>
<figcaption><b>fig 2</b>Most pieces lasted one or two model generations. <span class="m">From the posts and docs cited here<sup><a href="#src-1">1</a>,<a href="#src-3">3</a>,<a href="#src-5">5</a>,<a href="#src-6">6</a>,<a href="#src-8">8</a>,<a href="#src-9">9</a>,<a href="#src-10">10</a>,<a href="#src-12">12</a></sup>. Bars that start at the left edge were in use before Claude 3.7 Sonnet. Hover a ✕ for the reason.</span></figcaption>
</figure>

## what old structure costs

Martin measured each pattern on a support-desk benchmark: 44 tickets, Opus 5.5, cost per ticket with and without the pattern. **None of the four patterns improved accuracy, and all four made tickets more expensive.** Opus 5 already "verifies its own work without being told to"<sup><a href="#src-6">6</a></sup>, so an extra check only adds tokens.

<figure class="wide">
<uh-cost data-fig data-label="fig 3 · cost per ticket">
<p class="fallback">Cost per ticket with and without four patterns. Re-checking the order after refunds: 1.59 to 1.95 cents, 23% more. A reviewer on every tool call: 1.81 to 3.42 cents, 89% more. Sending all fact-finding to a subagent: 1.63 to 2.52 cents, 55% more. "Be extra careful on every ticket": 1.59 to 1.77 cents, 11% more. None of the four raised accuracy. Below a line: with eight planted patterns a harness cost 2.23 cents per ticket, and 1.72 cents after the audit commands removed them, 23% less.</p>
</uh-cost>
<figcaption><b>fig 3</b>A reviewer on every tool call nearly doubled the cost. <span class="m">Martin's benchmark<sup><a href="#src-1">1</a></sup>, which the post calls a toy. The audit row averages five prompt and three harness patterns the authors planted themselves.</span></figcaption>
</figure>

## rules and steps

For Opus 5 and Fable 5, Anthropic deleted over 80% of Claude Code's system prompt with no measurable loss on its coding evaluations<sup><a href="#src-10">10</a></sup>. A rule against comments became "match its comment density, naming, and idiom".

<figure class="wide">
<uh-prompt data-fig data-label="fig 4 · the prompt that got cut">
<p class="fallback">On the left, Claude Code's system prompt drawn as 36 lines; 30 of them fade and the remaining six stay, darkened, for over 80% removed with no loss on coding evaluations. On the right, the TodoWrite tool description, about 9,100 characters of examples and when-to-use lists, is replaced by a two-line description, a status enum with pending, in_progress and completed, and one rule: only one task in progress at a time.</p>
</uh-prompt>
<figcaption><b>fig 4</b>Rules gave way to judgment, and examples to a small interface. <span class="m">Thariq Shihipar's post on the Claude Code rewrite<sup><a href="#src-10">10</a></sup>. The line counts are illustrative; the 80% and the 9,100 characters are from the post.</span></figcaption>
</figure>

The Fermat's Last Theorem proofs show the same change with many agents. In September, dozens of agents needed Prove2Me, a platform that tracks which theorems are left, because earlier attempts "quickly lost track of the project's state"<sup><a href="#src-11">11</a></sup>. In November, 1,000 agents on Fable 5.2 got git, a shared Postgres database and a lead agent, and organised themselves<sup><a href="#src-12">12</a></sup>.

<figure class="wide">
<uh-flt data-fig data-label="fig 5 · two proofs of fermat">
<p class="fallback">Two runs that formalized Fermat's Last Theorem in Lean. September: dozens of agents with the Prove2Me platform took 11 days and about 6 billion output tokens. November: 1,000 agents with git and one Postgres database took 28.7 hours and about 2 billion output tokens, and the proof was one-seventh as long. The lead agent created five tables in its first ten minutes: announce, assign, notes, subtasks and landed, with 36,612 writes and 311,734 reads by hour 30. The November run started from 47 lemmas proved in September.</p>
</uh-flt>
<figcaption><b>fig 5</b>The November team ran 9 times faster on a third of the tokens. <span class="m">Anthropic's Fermat posts<sup><a href="#src-11">11</a>,<a href="#src-12">12</a></sup>. The September model was internal, "roughly comparable" to Fable 5.1. "About 2 billion" is the post's "one-third as many output tokens".</span></figcaption>
</figure>

A database is a general tool. A messaging tool would have fixed how agents talk to each other, and Martin's point is that a narrow tool's author sets a ceiling the model can't go past.

Fixed sub-agent teams follow the same pattern. Across several enterprise deployments, a single agent with skills often did better than a team of specialists<sup><a href="#src-13">13</a></sup>. On the benchmark, a required specialist made Claude look up the same order twice.

<figure class="wide">
<uh-team data-fig data-label="fig 6 · a mandatory specialist">
<p class="fallback">Two lanes. In the first, Claude must hand fact-finding to a specialist sub-agent: the specialist looks up the order, reports back, and then Claude looks the order up again itself. Cost: 2.52 cents per ticket. In the second, the specialist is only offered; Claude looks the order up once and answers. Cost: 1.63 cents per ticket.</p>
</uh-team>
<figcaption><b>fig 6</b>Making delegation mandatory added 55% to each ticket. <span class="m">Costs from Martin's benchmark<sup><a href="#src-1">1</a></sup>. The number of lookups in each lane is illustrative.</span></figcaption>
</figure>

## budgets and clocks

Claude plans from the time and tokens it thinks it has. Martin's post sorts limits into three cases.

<figure class="wide">
<uh-limits data-fig data-label="fig 7 · three kinds of limit">
<p class="fallback">Three runs of the same task. With a hidden limit, work runs until the limit cuts it off mid-task. With a limit that is shown but too small, Claude wraps up early and spends the rest on hand-off notes. With a limit that is shown and sized to the work, Claude finishes.</p>
</uh-limits>
<figcaption><b>fig 7</b>Only a visible limit sized to the work lets Claude finish. <span class="m">Redrawn from fig 7 in Martin's post<sup><a href="#src-1">1</a></sup>. Illustrative.</span></figcaption>
</figure>

He tested the middle case: a 6,000-token budget for a 12-ticket shift, shown as a countdown. Nothing enforced it, yet Claude stopped early to write hand-off notes that nothing picked up. Opus 5.5 thinks on every request, so budgets written for older models run out sooner<sup><a href="#src-14">14</a></sup>.

<figure class="wide">
<uh-budget data-fig data-label="fig 8 · a budget that is too small">
<p class="fallback">Two grids of 90 cells, one per late-shift ticket: 18 shifts times the last five tickets of each. With a 6,000-token budget shown as a countdown, 37 of the 90 tickets were resolved and Claude stopped on the rest to write hand-off notes. With a 40,000-token budget, all 90 were resolved.</p>
</uh-budget>
<figcaption><b>fig 8</b>37 of 90 late tickets resolved with 6,000 tokens, and all 90 with 40,000. <span class="m">Martin's benchmark<sup><a href="#src-1">1</a></sup>, 18 shifts. Only totals are published, so cells fill shift by shift here.</span></figcaption>
</figure>

For time, the Opus 5.5 guide suggests a line such as `elapsed 340s / 1200s` on each message, and a hard timeout of your own if you need one<sup><a href="#src-9">9</a></sup>. For effort, use the effort parameter (`low` to `max`)<sup><a href="#src-15">15</a></sup>. IMPORTANT, MUST and CRITICAL are now "a secondary, uncalibrated effort signal", and "be extra careful on every ticket" cost 11% more for nothing.

## remove, keep, add

<figure class="wide">
<uh-keep data-fig data-label="fig 9 · remove, keep, add">
<p class="fallback">Three columns. Remove: "double-check your work", a reviewer after every step, scripted reasoning in tags, fixed step lists and old rules, overlapping narrow tools, mandatory sub-agents, IMPORTANT, MUST and CRITICAL, budgets too small for the task. Keep: one final check against clear completion criteria, a cap on retries, narrow tools that enforce a boundary, hard limits as backstops, required approvals. Add: real time and token limits the model can see, the effort parameter, a "don't stop while you owe work" line at low effort, and a tool to report problems on unattended runs.</p>
</uh-keep>
<figcaption><b>fig 9</b>The guidance from Martin's post on one card. <span class="m">From the post's guidance section<sup><a href="#src-1">1</a></sup>, with the persistence line from the Fable 5.2 guide<sup><a href="#src-17">17</a></sup> and final checks as the Claude Code team and <code>/goal</code> run them<sup><a href="#src-16">16</a>,<a href="#src-7">7</a></sup>.</span></figcaption>
</figure>

Anthropic ships the checklist as two commands in the claude-api skill<sup><a href="#src-18">18</a></sup>. In Claude Code, run `claude update`, then `/doctor prompt-audit`. For your own harness, `/claude-api prompt-audit` reads prompts, tool descriptions and skills, and `/claude-api harness-audit` reads harness code. With eight planted patterns they cut cost per ticket from 2.23¢ to 1.72¢ and moved accuracy from 99.1% to 99.9%. The post's last advice: run your evals before and after each change, because the guidance "may not apply to every harness".

<details class="sources">
<summary>sources</summary>
<ol>
<li id="src-1"><a href="https://claude.dev/blog/unhobbling-agent-harnesses/">Lance Martin, Unhobbling agent harnesses, claude.dev (8 December 2026)</a></li>
<li id="src-2"><a href="https://www.anthropic.com/research/building-effective-agents">Erik Schluntz and Barry Zhang, Building effective agents, Anthropic (19 December 2024)</a></li>
<li id="src-3"><a href="https://www.anthropic.com/engineering/claude-think-tool">The "think" tool: enabling Claude to stop and think in complex tool use situations, Anthropic (20 March 2025, note added 15 December 2025)</a></li>
<li id="src-4"><a href="https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents">Justin Young, Effective harnesses for long-running agents, Anthropic (26 November 2025)</a></li>
<li id="src-5"><a href="https://www.anthropic.com/engineering/harness-design-long-running-apps">Prithvi Rajasekaran, Harness design for long-running application development, Anthropic (24 March 2026)</a></li>
<li id="src-6"><a href="https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5">Prompting Claude Opus 5, Claude docs: task scope and over-verification, controlling subagent spawning</a></li>
<li id="src-7"><a href="https://code.claude.com/docs/en/goal">/goal, Claude Code docs</a></li>
<li id="src-8"><a href="https://platform.claude.com/docs/en/build-with-claude/extended-thinking">Extended thinking, Claude docs: interleaved thinking</a></li>
<li id="src-9"><a href="https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5">Prompting Claude Opus 5.5, Claude docs: prompts written for thinking disabled, time signals for multi-agent harnesses</a></li>
<li id="src-10"><a href="https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/">Thariq Shihipar, The new rules of context engineering for Claude 5 generation models, claude.dev (24 July 2026)</a></li>
<li id="src-11"><a href="https://www.anthropic.com/research/formalizing-fermats-last-theorem">Formalizing Fermat's Last Theorem, Anthropic (4 September 2026)</a></li>
<li id="src-12"><a href="https://claude.dev/blog/safely-scaling-multi-agent-teams-with-fable-5-2/">Barry Zhang, Tianyi Peng, Elle Najt, Keller Scholl and Lance Martin, Safely scaling multi-agent teams with Claude Fable 5.2, claude.dev (9 November 2026)</a></li>
<li id="src-13"><a href="https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop">Diane Sarkis, Building agents: when to fold subagents into your main agent loop, Claude (22 October 2026)</a></li>
<li id="src-14"><a href="https://platform.claude.com/docs/en/models/opus-5-5/migration-guide">Migrating to Claude Opus 5.5, Claude docs</a></li>
<li id="src-15"><a href="https://platform.claude.com/docs/en/build-with-claude/effort">Effort, Claude docs</a></li>
<li id="src-16"><a href="https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/">Addy Osmani, How the Claude Code team thinks about verification, claude.dev (16 November 2026)</a></li>
<li id="src-17"><a href="https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2">Prompting Claude Fable 5.2, Claude docs: finish the whole task</a></li>
<li id="src-18"><a href="https://github.com/anthropics/skills/tree/main/skills/claude-api">anthropics/skills, the claude-api skill (prompt-audit and harness-audit)</a></li>
</ol>
</details>
