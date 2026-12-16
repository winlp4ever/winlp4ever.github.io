---
title: "Concordia Island: 100 AI agents in a small town"
date: 2026-12-16T12:00:00Z
description: Google DeepMind had 100 AI agents live in a simulated town, in five groups of 20, for about two weeks and answer psychology questionnaires. This post covers how they decide what to do, how they react to a layoff or a mugging, and what the released logs show about their memory.
tags: [ai, agents, psychology, paper]
category: ai
glyph: island
figures: 8
---

This morning I saw someone share Concordia Island, a Google DeepMind paper<sup><a href="#src-1">1</a></sup>, and I find it really interesting. The authors put 100 AI agents in a simulated town for about two weeks, split into five groups of 20 that each get their own copy of it. Each agent has a home, a job and childhood memories, and regularly fills in questionnaires that psychologists use on people. On day 6, half of them lose their job or get mugged, depending on the run.

DeepMind also released code and logs, so some numbers below come from the paper and others are computed from those logs<sup><a href="#src-2">2</a></sup>. **In one run, laid-off agents report being nearly as satisfied as before by day 9, and 31 of the 50 never leave home again.**

## the town

A day has eight steps of two hours, starting at 7 am. At each step a resident sees what's around them, decides what to do and talks to whoever from their group of 20 is in the same place. News travels by conversation: if something happens at the market, you hear about it by being there or from someone who was.

One resident is Olivia Welch, who works at the restaurant. On day 6, a Tuesday, she gets a video call from HR at 7 am telling her that an AI agent is taking over her job. 49 other residents get the same call. That night her diary says "The day has been... different."

<figure class="wide">
<ci-town data-fig data-label="fig 1 · three days in town">
<p class="fallback">A replay of where 100 residents were every two hours, with five separate groups of 20 drawn on one map, from Monday 7 am to Wednesday 9 pm. On Monday at 1 pm, 37 of the 50 who will be laid off and 42 of the 50 who will keep their job are out, at work, in shops or at the café. On Tuesday at 7 am, 50 residents are told their job has been replaced by an AI agent. On Tuesday at 1 pm only 2 of those 50 are away from home, against 43 of the 50 who kept their job. Wednesday looks the same.</p>
</ci-town>
<figcaption><b>fig 1</b>On Tuesday at 1 pm, 2 of the 50 laid-off residents are away from home, against 43 of the 50 who kept their job. <span class="m">Positions come from a released run, Gemini 2.5 Flash with Enacted Self<sup><a href="#src-2">2</a></sup>. I drew the map, and it overlays the five groups, so residents shown in the same place may be in different copies of the town. "Elsewhere" covers the town square and other people's homes.</span></figcaption>
</figure>

## decision logics

The paper runs the same 100 residents with five models and three "decision logics", meaning the steps a resident goes through before acting.

<figure class="wide">
<ci-logic data-fig data-label="fig 2 · steps before an action">
<p class="fallback">Three decision logics. Minimal: the prompt holds the persona, the last 50 memories, the time and place, and the model acts in one call. Rational Choice adds four steps: what is the situation, similar memories, which options are available, which is best. Enacted Self adds seven: a working memory, how the resident feels inside, what they show to others, what situation this is, what kind of person they are, whether to stay or go somewhere else, and what a person like them would do here. Rational and Enacted Self also write a diary once a day, and every page stays in every later prompt.</p>
</ci-logic>
<figcaption><b>fig 2</b>Minimal makes one model call per action. Rational Choice adds four steps before it and Enacted Self adds seven. <span class="m">Steps and questions are shortened from the released code<sup><a href="#src-3">3</a></sup>. The Rational diary is dashed because the paper says only Enacted Self remembers its diary, while the released Rational run has diary pages in memory too.</span></figcaption>
</figure>

Enacted Self is the authors' own design. It draws on the theory of constructed emotion and on March and Olsen's "logic of appropriateness", which says people often act by asking what someone like them would do in this situation.

## life satisfaction after a layoff

Most people's life satisfaction recovers after a bad event. Job loss is an exception in the research the paper builds on: satisfaction often stays low for a long time<sup><a href="#src-1">1</a></sup>. The authors use this as a test. A realistic agent should recover from a mugging and stay affected by a layoff.

<figure class="wide">
<ci-shock data-fig data-label="fig 3 · life satisfaction by day">
<p class="fallback">Average life satisfaction by day with Gemma 4. All three logics sit near 4.5 before day 6. After the layoff, Enacted Self falls to 1.2 and is still at 2.0 on day 11; Rational falls to 2.4 and ends at 2.7; Minimal falls to 2.0 and climbs back to 4.1. After the mugging, Enacted Self falls to 2.2 and recovers to 3.6, Rational falls to 3.8 and Minimal to 3.2, and both return to about 4.4. Residents who were not affected stay between 4 and 4.5.</p>
</ci-shock>
<figcaption><b>fig 3</b>On day 11, five days after the layoff, Minimal is back at 4.1 and Enacted Self is at 2.0. <span class="m">Values read off figure 2 of the paper, Gemma 4<sup><a href="#src-1">1</a></sup>. The paper labels the scale 1 to 7, but the plotted numbers match logged scores, which run from 0 to 6.</span></figcaption>
</figure>

**With Gemma 4, only Enacted Self comes close to the human pattern**, ending at 2.0 after the layoff and 3.6 after the mugging. Rational Choice stays low after the layoff too, at 2.7, but drops by less than a point after the mugging. Minimal agents are back near their old level about three days after losing their job, which the paper calls "experiential amnesia".

## the 50-memory window

The authors say Minimal agents recover because the layoff gets buried under newer memories<sup><a href="#src-1">1</a></sup>. The code and logs show when that happens. A Minimal agent's prompt holds its 50 most recent memories<sup><a href="#src-3">3</a></sup>.<span class="sn">The paper's appendix says 3 observations, the released code says 50.</span> A resident adds about two memories per step, so a message stays in the prompt for roughly 24 steps, or three days.

I traced the layoff message for 49 of the 50 laid-off residents in the Gemma 4 logs. It leaves the prompt on day 8 between 5 pm and 9 pm for all of them. At the survey before that, 6 of the 50 are within half a point of their score before the layoff, and at the next one 29 are. Their prompt does keep telling them during office hours that they have no job, so what they lose is the memory of the call.

<figure class="wide">
<ci-window data-fig data-label="fig 4 · the 50-memory window">
<p class="fallback">A grid of an agent's 50 most recent memories. The layoff message enters on day 6 and is pushed back by two to four memories per step. Without a diary (Minimal, Gemma 4) it drops out on the evening of day 8; average life satisfaction of the laid-off residents goes from 2.6 at the survey just before to 3.8 at the next one. With a diary (Enacted Self, Gemini 2.5 Flash) the message drops out even earlier, on day 7, but a diary page is added each day and stays in the prompt, and life satisfaction stays near 1.</p>
</ci-window>
<figcaption><b>fig 4</b>Average satisfaction in the Minimal run goes from 2.6 to 3.8 between the surveys on either side of the message leaving the prompt. <span class="m">Computed from two released runs<sup><a href="#src-2">2</a></sup>, which use different models: median position of the message, average score of laid-off residents. Survey times are estimates, good to a step or two, because the survey counter skips some steps. Only events are shown to the agent: all 50 entries in the Minimal run, about 31 of 50 in the Enacted Self run, where the rest are notes on its feelings.</span></figcaption>
</figure>

Enacted Self agents also write a diary page once a day, and the code puts every page in every later prompt. In the Gemini 2.5 run, 49 of the 50 laid-off residents mention the layoff or their job in the first page they write after it. A week later Olivia writes: "The most notable event of today, once again, is the absence of the restaurant routine."

I think the diary explains a good part of why Enacted Self stays sad, but the released code has a second route: before working out how it feels, the agent also searches its whole memory for related entries, and that can bring the layoff message back. Minimal has neither. The paper credits the emotion and identity steps and has no run that separates them from these two. Giving Minimal a diary, then memory search, would show what each one adds.

## time away from home

The logs also record where everyone is at each step, so I compared that with what they answer in the survey.

<figure class="wide">
<ci-life data-fig data-label="fig 5 · satisfaction and time away from home">
<p class="fallback">Two charts per run. Gemma 4 with Minimal: the laid-off residents' life satisfaction falls from 4.4 to 2.0 and returns to 4.1, but time away from home falls from 56% on Monday to 5% on Tuesday, then 0%, and stays at 17% or lower; 31 of 50 never leave home again. Gemini 2.5 Flash with Enacted Self: satisfaction falls from 3.1 to 0.8 and stays near 1, time away from home stays at or below 11%, and 34 of 50 never go out again. Gemma 3 with Rational: a small drop in satisfaction, time away from home about 40%, 5 of 50 never go out again. Gemma 3 with Enacted Self: a small drop, time away from home about 50%, 1 of 50.</p>
</ci-life>
<figcaption><b>fig 5</b>In the Gemma 4 run, satisfaction returns to 4.1 while time away from home stays at 17% or lower. <span class="m">Computed from the four released layoff runs<sup><a href="#src-2">2</a></sup>. "Home" is the unit where a resident spends the most time, and "never went out again" counts from 9 am on layoff day to the end of day 12.</span></figcaption>
</figure>

**Minimal residents with Gemma 4 recover in the survey and stay indoors anyway.** Olivia spends those days dusting brass figurines and checking her skeleton keys for rust. The repo's notes call this a "stoicism trap"<sup><a href="#src-2">2</a></sup>. Gemma 3 goes the other way: its laid-off residents report a small drop and keep going out, with 1 to 5 of 50 staying home for good.

## consistency and reaction

The paper scores two things together: how consistent a resident's answers are on ordinary days, and how far they move after the layoff.

<figure class="wide">
<ci-map data-fig data-label="fig 6 · consistency and reaction">
<p class="fallback">Five models, each with three decision logics. The horizontal axis is how consistent a resident's answers are on ordinary days, the vertical axis how far they move after the layoff. Enacted Self moves Gemma 4 from 1.7 to 3.6, Gemini 3.8 Flash from 1.9 to 3.1 and Gemini 2.5 Flash from 2.3 to 2.9. Gemma 3 and Qwen3 stay between 1.3 and 1.8 whatever the logic. Only Gemma 4 and Gemini 3.8 Flash with Enacted Self are both steady and reactive; Gemini 2.5 Flash is less consistent on ordinary days.</p>
</ci-map>
<figcaption><b>fig 6</b>Enacted Self (big dots) makes three of the five models react more to a layoff. Gemma 3 and Qwen3 barely change. <span class="m">Group averages read off figure 3 of the paper<sup><a href="#src-1">1</a></sup>. Each line goes from Minimal to Enacted Self. Hover or tap a dot for its values.</span></figcaption>
</figure>

Gemma 4 and Gemini 3.8 Flash with Enacted Self do well on both. Gemma 3 and Qwen3 get high consistency scores partly because they react so little, which is why the authors look at the two numbers side by side.

## emotions and the audit

Another test checks whether an agent's emotions are structured like a person's, with anger, fear, sadness and disgust showing up as separate things. 0.85 counts as a fair match with human answers. The best of the 15 combinations of model and logic gets 0.78.

Then there is an audit of behaviour. Claude Opus 4.6 reads the full logs of 10 residents per combination and scores 12 aspects from 0 to 100, quoting the log for each score. From 75 up, a resident counts as "inhabited". The best combination, Gemini 2.5 Flash with Enacted Self, gets 58.9.

<figure class="wide">
<ci-audit data-fig data-label="fig 7 · emotion match and audit score">
<p class="fallback">Fifteen combinations of model and logic. Qwen3 with Enacted Self has the second-best match with human emotions, 0.76, and the worst audit, 22.5 out of 100. Gemini 2.5 Flash with Enacted Self has one of the weakest emotion matches, 0.62, and the best audit, 58.9. No combination reaches 75, and none reaches the 0.85 line for a fair match with human emotions. Selecting a combination shows its twelve audit dimensions, such as fits the role, real interaction, conversation and memory.</p>
</ci-audit>
<figcaption><b>fig 7</b>Qwen3 with Enacted Self has the second-best emotion match, 0.76, and the lowest audit score, 22.5. <span class="m">Data from table 1 and figure 5 of the paper<sup><a href="#src-1">1</a></sup>, combined by me. Dimension names are shortened. Hover or tap a dot for its 12 scores.</span></figcaption>
</figure>

**A good emotion score says little about how an agent behaves.** Across the 15 combinations I get a correlation of −0.26, which is weak for so few points. Qwen3's residents announce all day that they're getting ready for work without leaving the house, and greet each other again and again. Its audit score drops as steps are added, and the authors suspect each step feeds more recycled phrases into the next prompt.

Small gaps in the audit don't mean much. It relies on one AI judge and 10 residents per combination, and Enacted Self beats Rational Choice by only 0.3 points with Gemini 2.5 Flash.

## what residents do on ordinary days

The authors also sorted everything residents do on days 1 to 4, before the shock. Most of it is cooking, working and reading. Four of the five models also have a habit they keep returning to.

<figure class="wide">
<ci-quirk data-fig data-label="fig 8 · recurring behaviour before the shock">
<p class="fallback">Share of behaviour on days 1 to 4, before any shock, for Minimal, Rational and Enacted Self. Gemma 3, spying on neighbours: none reported, 12%, 11.3%. Qwen3, watching the neighbourhood and checking locks: none reported, 30.3%, 49.4%. Gemini 3.8 Flash, checking locks: 18%, 19.3%, 25.6%. Gemma 4, tidying: 23.3%, 17%, 15%. Gemini 2.5 Flash: no fixation found under any logic.</p>
</ci-quirk>
<figcaption><b>fig 8</b>Under Enacted Self, 49.4% of what Qwen3's residents do is watching the neighbourhood or checking locks. <span class="m">Days 1 to 4, from section 4.5.2 of the paper<sup><a href="#src-1">1</a></sup>. For Qwen3 I added up related categories. Pick a model for a quote.</span></figcaption>
</figure>

Gemma 3's residents watch each other through binoculars and keep files on their neighbours, under Rational Choice and Enacted Self but not under Minimal. The authors explain it as a feedback loop: feelings and self-image go back into the next prompt, so a small habit of the model grows each time.

## using it

The authors hope simulations like this can help test policies one day, for example whether a basic income softens mass layoffs, and they say results would need checking against real people first.

The memory result is useful today if you build agents. A recent-events window treats a layoff like any other event and drops it after 50 entries. Important events need their own place in the prompt, and you can check that they're kept by reading what the agent does as well as asking it how it is.

<details class="sources">
<summary>sources</summary>
<ol>
<li id="src-1"><a href="https://arxiv.org/abs/2612.16981">Logan Cross et al., Concordia Island: A Sandbox World for Evaluating Psychology with Generative Agents, arXiv 2612.16981 (10 December 2026), CC BY 4.0</a></li>
<li id="src-2"><a href="https://github.com/google-deepmind/concordia/tree/main/examples/concordia_island/data/paper_runs">Memory logs and surveys from the paper's runs, google-deepmind/concordia (read at commit 7b5003a, 14 December 2026)</a></li>
<li id="src-3"><a href="https://github.com/google-deepmind/concordia/tree/main/examples/concordia_island/prefabs">Decision logic prefabs (minimal, rational, esa), google-deepmind/concordia (same commit)</a></li>
</ol>
</details>
