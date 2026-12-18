# Acceptance, adoption and retention of utility and self-tracking apps, and how beginners come to feel competent

Context: a private, mobile-first web app for one owner, a web developer who is new to car maintenance, covering two cars. The owner's own bar is: "if this is too difficult to use or overwhelming I'll just google it." The competitor is a web search, not another app.

Verification legend, used throughout:
- **[V]**: confirmed in this session from fetched text or from search-result abstracts and snippets.
- **[K]**: a well-established primary finding cited from the literature by DOI or canonical URL, but its full text was not re-read in this session (the PDF tooling was unavailable). Treat exact wording and numbers marked [K] as needing a check before anyone quotes them.

Evidence-strength labels:
- **Strong**: a meta-analysis or many replications.
- **Moderate**: a single peer-reviewed study or several qualitative studies.
- **Weak**: practitioner guidance or an extrapolation.

## 1. TAM and UTAUT/UTAUT2: how much ease of use weighs against usefulness

### Takeaway
Across decades of meta-analyses, perceived usefulness (performance expectancy) is the strongest direct driver of intention to use. Ease of use (effort expectancy) works mostly through usefulness, and it matters most early on, before use becomes habitual. Habit then predicts continued use. For a tool that is opened only every few months, use never becomes fully habitual, so ease of use keeps weighing more than it would in a daily app.

### Cited Findings
- **TAM, King and He meta-analysis (2006).** 88 studies pooled (*Information & Management* 43(6), 740–755). [V] for the study scope; [K] for the widely cited conclusion that perceived usefulness has a strong direct effect on behavioral intention, while ease of use acts largely through usefulness. Later work cites the paper for showing that relationships varied significantly across studies. Evidence: strong. — [King & He 2006 summary](https://fs-ise.github.io/literature-reviews-in-information-systems/papers/King2006b.html)
- **Davis (1989), the original TAM paper.** Usefulness was significantly more strongly linked to usage than ease of use, and ease of use may be an antecedent of usefulness rather than a parallel determinant. [K]. Evidence: moderate, from one paper, but it founded the field. — [Davis 1989, MIS Quarterly, doi:10.2307/249008](https://doi.org/10.2307/249008)
- **UTAUT, Venkatesh et al. (2003).** Effort expectancy was significant in the post-training (early-use) period and became non-significant over sustained use. Performance expectancy was the strongest predictor throughout. [K]. Evidence: strong; this pattern has been widely replicated. — [Venkatesh et al. 2003, doi:10.2307/30036540](https://doi.org/10.2307/30036540)
- **Blut, Chong, Tsigna and Venkatesh (2022), the largest UTAUT meta-analysis.** 25,619 effect sizes from 737,112 users in 1,935 independent samples. It argues that earlier replications were misspecified, and it adds compatibility, user education, innovativeness and cost as mechanisms. [V] for scope and argument; the predictor rankings were not retrieved. — [Blut et al. 2022, JAIS](https://aisel.aisnet.org/jais/vol23/iss1/10)
- **UTAUT2 meta-analysis, Tamilmani et al.** 60 studies with more than 122,000 observations; intention to behavior was the strongest path. [V]. — [Tamilmani et al., Information Systems Frontiers](https://link.springer.com/article/10.1007/s10796-020-10007-6)
- **Hedonic motivation in UTAUT2.** Only 46 of 79 UTAUT2 studies (58%) measured hedonic motivation. Hedonic motivation was associated with effort expectancy: enjoyment and ease travel together. [V]. — [Tamilmani et al. 2019, IJIM](https://econpapers.repec.org/RePEc:eee:ininma:v:46:y:2019:i:c:p:222-235)
- **Habit in UTAUT2.** Only 23 studies (35%) used the habit construct, so the evidence on habit is thinner than on the core constructs. [V]. — [Tamilmani et al., habit review](https://cronfa.swansea.ac.uk/Record/cronfa48014/Download/0048014-14012019120701.pdf)

### Inferences
- The owner has already stated the usefulness test: diagrams, reference photos, photo documentation and notes that a web search lacks. TAM predicts that usefulness wins adoption, but only if the effort of reaching it is no greater than a search. Within the owner's frame, effort expectancy works as a veto, not a tiebreaker.
- In UTAUT, ease of use fades as a predictor once use becomes routine. With a few sessions a year, the owner stays in the early-use regime almost permanently. The app should be designed as if every session were close to a first session.
- Hedonic motivation travels with ease. A calm, attractive, low-effort interface makes the tool feel worth opening.

### Gaps
- Pooled numeric path coefficients (perceived usefulness to intention, ease of use to intention, ease of use to usefulness) for King and He, Schepers and Wetzels (2007) and Blut et al. (2022) could not be extracted; their full texts were behind PDFs I could not parse in this session.
- I found no acceptance-model study of low-frequency, episodic utility apps such as home or car maintenance. The claim that "ease matters more when use never becomes habitual" is an extrapolation from the early-use versus sustained-use result in UTAUT.

## 2. Personal informatics and self-tracking abandonment

### Takeaway
The most-cited reason people stop tracking is the cost of collecting and entering data. Abandonment is not always failure: "learned enough" is a legitimate exit. Designs should make lapses cheap to recover from, not guilt-inducing. Continued use comes from routine, real usefulness and low upkeep.

### Cited Findings
- **Li, Dey and Forlizzi (CHI 2010), stage-based model.** Five stages: preparation, collection, integration, reflection and action. Barriers cascade to later stages, so a collection problem starves reflection. The stages are iterative, and each can be user-driven or system-driven. Recommendations: design holistically across stages, allow iteration, and balance automation against user control. [V]. Evidence: moderate (surveys and interviews), and highly influential. — [Li, Dey & Forlizzi 2010](https://courses.cs.washington.edu/courses/cse440/15au/readings/PersonalInformatics-Li2010.pdf); [Li publication page](https://ianli.owlstown.net/publications/17-a-stage-based-model-of-personal-informatics-systems)
- **Epstein, Ping, Fogarty and Munson (UbiComp 2015), lived informatics model.** Argues the Li model does not capture how people fold tracking into everyday life. The model adds deciding to track, selecting tools, lapsing and resuming. [V]. — [Epstein et al. 2015](https://my.eng.utah.edu/~cs5540/au16/readings/PersonalInformatics-Epstein2015.pdf)
- **Epstein et al. (CHI 2016), "Beyond Abandonment to Next Steps."** 193 survey respondents and 12 interviewees, covering activity, location and finance tracking. [V]. Evidence: moderate. — [Epstein et al. 2016 (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5428074). Six reasons for stopping, as the share of former trackers (activity / location / finance):
  - Cost of collecting and integrating data: 45.6% / 42.9% / 57.1%. This is the largest category; manual entry was a hassle, and one participant "got behind on keeping up with it and couldn't find the time to start back up."
  - Learned enough: 11.8% / 0% / 14.3%.
  - Life circumstances changed: 13.2% / 2.4% / 10.7%.
  - Data quality concerns: 5.9% / 9.5% / 0%.
  - Discomfort with what the data revealed: 5.9% / 0% / 5.4%.
  - Cost of having or sharing the data: 2.9% / 45.2% / 1.8%.
- **Feelings after stopping (same study).** Some people felt guilt (16.2% of activity trackers, 8.9% of finance trackers), some frustration, some freedom. The authors recommend supporting resumption, for example by tailoring programs to restarting, rather than "nagging notifications," and supporting "happy abandonment." [V]. — [Epstein et al. 2016 (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5428074)
- **Lazar, Koehler, Tanenbaum and Nguyen (UbiComp 2015).** Participants bought smart sensing devices toward a self-defined goal and were interviewed after two months. [V]. Evidence: moderate (qualitative). — [Lazar et al. 2015 abstract](https://experts.umn.edu/en/publications/why-we-use-and-abandon-smart-devices/); [PDF](https://thatlab.umd.edu/papers/2015_p635-lazar.pdf)
  - People abandoned devices because the devices did not fit their self-concept, the data seemed not useful, or upkeep became unmanageable.
  - People kept using devices when they had built routines, found them useful, were curious, or hoped for a benefit.
  - The authors question whether sustained long-term use is the right goal for every user, and suggest short-term use as a valid mode.

### Inferences
- Map "cost of collecting data" (the number one reason) directly to the record-results step. Prefill everything the app knows: date, odometer from the session, vehicle, operation, the researched part or fluid. Make a complete record a single confirmation, with photos and notes optional and one tap away.
- The barrier cascade argues for protecting the collection stage above all. If a record is too hard to enter, history and recalculated recommendations (the reflection and action stages) are starved. Allowing "record without a walkthrough" and shop records directly supports this.
- Maintenance is naturally episodic, so in self-tracking terms the owner is always lapsing and resuming. Resumption should never require catching up: no backlog guilt, no "you haven't logged in X months," and unknown history shown simply as due. This matches the existing owner preference against unknown-history labels.
- "Learned enough" is a success state for walkthroughs. The tool must keep its value as a planner and history once guidance is no longer needed, as the product direction already states, so outgrowing the guidance does not mean abandoning the app.
- Lazar's self-concept finding suggests the app should frame the owner as a capable owner doing routine care, not as a patient or a student. Avoid remedial or gamified tones.

### Gaps
- The Epstein 2015 full text (lapse subtypes such as forgetting, upkeep, skipping and suspending, and the survey size) and the Lazar quantitative abandonment counts could not be extracted from the PDFs in this session.
- I found no self-tracking abandonment study specific to vehicle or home-maintenance logs.

## 3. Learnability versus efficiency for infrequent tasks

### Takeaway
For tasks repeated every few months, users effectively return as novices each time, because procedural memory decays and interface conventions are forgotten. Prioritize recognition over recall, strict consistency, self-describing screens and a single obvious next step, over efficiency features such as shortcuts, dense dashboards, custom modes and gestures that must be relearned.

### Cited Findings
- **Paradox of the active user, Carroll and Rosson (1987).** Users skip learning and start using a tool immediately, and stay at a mediocre skill level rather than invest in training. [K]. Evidence: moderate (observational), and a classic. — [Carroll & Rosson 1987, in *Interfacing Thought*](https://dl.acm.org/doi/10.5555/28446.28451)
- **Recognition over recall and consistency.** Nielsen's ten heuristics include "Recognition rather than recall" and "Consistency and standards." [K]. Evidence: practitioner consensus. — [NN/g, 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)
- **Skill decay, Arthur, Bennett, Stanush and McNelly (1998), meta-analysis.** Skill retention declines with the length of the non-use interval, and cognitive (versus physical) and non-overlearned skills decay faster. [K]. Evidence: strong for the direction; exact effect sizes not re-checked. — [Arthur et al. 1998, *Human Performance*, doi:10.1207/s15327043hup1101_3](https://doi.org/10.1207/s15327043hup1101_3)
- **Expertise reversal applies here too.** Guidance helps novices, and the benefit shrinks as expertise grows (see question 4). Because skills decay between sessions, the owner's effective expertise at session start may be lower than at the end of the previous session. [V] for the effect; the decay linkage is an inference. — [Kalyuga 2007](https://link.springer.com/article/10.1007%2Fs10648-007-9054-3)

### Inferences
- Design for "perpetual first-timers": every screen must be understandable cold after a three- to six-month gap. Labels in plain words, not icons alone; no hidden gestures; no modes the owner must remember choosing.
- Keep the journey in a fixed order (vehicle, odometer, needs, operations, preparation, work, record) so the structure itself becomes the reminder. Never move or rename controls between releases without reason, because each change forces relearning.
- Put recall aids in the app, not in the owner's head: the last service date and odometer, last session's notes and photos at the relevant step, and what was used last time (oil, filter part number). These are recognition cues and directly lower effort.
- Efficiency features such as bulk entry or keyboard shortcuts give little return for someone who uses the app a few times a year. Don't build them at the cost of clarity.

### Gaps
- I found no study quantifying UI relearning cost after multi-month gaps for consumer apps specifically; the guidance above rests on general skill-decay and heuristic literature.
- The NN/g learnability article targeted in search was not retrieved.

## 4. Self-efficacy, competence and fading guidance

### Takeaway
Beginners build confidence mainly through successful hands-on mastery experiences, supported by seeing someone like them do it (worked examples, photos, videos), and by step-by-step scaffolding that is gradually withdrawn as competence grows. Detailed guidance that helps novices can slow and irritate experienced users (the expertise reversal effect). So guidance should be adaptable or collapsible, not fixed.

### Cited Findings
- **Bandura (1977), self-efficacy.** Four sources, in order of strength: mastery experiences (performance accomplishments), vicarious experience (seeing others succeed), verbal persuasion, and physiological or emotional states. [K]. Evidence: strong; extensive replication. — [Bandura 1977, *Psychological Review*, doi:10.1037/0033-295X.84.2.191](https://doi.org/10.1037/0033-295X.84.2.191)
- **Self-determination theory, Ryan and Deci (2000).** Intrinsic motivation and well-being depend on satisfying competence, autonomy and relatedness. [K]. The METUX framework applies this to technology design, holding that interfaces should support felt competence and autonomy at the interface, task and behavior levels. [K]. Evidence: strong for SDT in general; moderate for direct application to app design. — [Ryan & Deci 2000, doi:10.1037/0003-066X.55.1.68](https://doi.org/10.1037/0003-066X.55.1.68); [Peters, Calvo & Ryan 2018, METUX, *Frontiers in Psychology*](https://doi.org/10.3389/fpsyg.2018.00797)
- **Expertise reversal effect, Kalyuga, Ayres, Chandler and Sweller (2003); Kalyuga (2007).** [V]. Evidence: strong; many replications, often as a partial reversal. — [Kalyuga 2007 review](https://www.uky.edu/~gmswan3/EDC608/Kalyuga2007_Article_ExpertiseReversalEffectAndItsI.pdf); [overview](https://en.wikipedia.org/wiki/Expertise_reversal_effect)
  - The relative effectiveness of instructional methods reverses as domain knowledge grows. Guidance and worked examples that help novices become redundant, and can hinder more knowledgeable learners by adding cognitive load.
  - The effect has also been shown in ill-structured domains.
  - Some researchers question the subjective load measures used to detect it.
- **Fading worked examples.** Gradually removing solution steps eases the move from studying examples to doing the task. Adaptive fading, matched to the individual's knowledge, produced better learning than fixed fading in two experiments (Salden et al. 2010). [V]. Evidence: moderate to strong. — [Salden et al. 2010, *Instructional Science*](https://link.springer.com/doi/10.1007/s11251-009-9107-8); [Kalyuga et al. 2012](https://link.springer.com/doi/10.1007/s10648-012-9195-x)

### Inferences
- **Mastery experiences.** Break each job into small physical actions whose successful completion is visible: "drain plug back in, snug" with a photo of what done looks like. Completing a step is the confidence cue. Let the end-of-session record show what the owner did ("Oil and filter changed, 4.8 qt") as evidence of mastery.
- **Vicarious experience.** Real photos and owner video frames of the exact vehicle are the strongest vicarious source available. They are also the owner's stated payoff over search, so keep them at the top of the step, not behind a toggle.
- **Verbal persuasion.** Avoid empty reassurance ("You've got this!"), which the editorial guide also bans. Specific, factual "check this" cues work better than cheerleading.
- **Physiological and emotional state.** Overwhelm and anxiety lower self-efficacy. Short "do now" lists, one obvious next action and concise safety content inside the step reduce anxiety more than banners do.
- **Fading.** Use per-operation familiarity as a simple adaptive signal. After the owner has completed an operation once or twice, open it in a condensed mode by default (headline action, spec, photo), with full detail one tap away. Never remove access; let the owner expand at any time (autonomy). Given skill decay over months, prefer "condensed with easy expand" over hiding content entirely.
- **Autonomy.** Unguided recording, shop as a choice and no execution gates all support felt autonomy, which SDT predicts sustains motivation.

### Gaps
- Effect sizes for expertise reversal in procedural, hands-on tasks (as opposed to learning maths or text) were not found.
- I found no study on adaptive fading in consumer how-to apps.

## 5. Friction and trust: forgiving design, confirmations, perceived control

### Takeaway
Undo, autosave and no data loss build trust and reduce anxiety. Confirmation dialogs should be rare, specific and reserved for serious, irreversible actions; used routinely, users click through them on autopilot. Preventing errors with constraints and good defaults beats explaining them after the fact.

### Cited Findings
- **NN/g on confirmation dialogs.** [V]. Evidence: practitioner guidance grounded in observation. — [NN/g, Confirmation Dialogs](https://www.nngroup.com/articles/confirmation-dialog/)
  - Use them "before committing to actions with serious consequences," especially irreversible ones, and not for "routine actions."
  - Overuse habituates users: "if you cry wolf too many times, people will stop paying attention to the question."
  - Restate the specific request, and label buttons with actions ("Delete file" or "Keep file," not Yes or No).
  - "Do go to great lengths to provide undo."
- **Undo over confirm.** Practitioner sources prefer a visible undo notification over a pre-action confirmation for reversible actions; Google Drive's trash banner is the usual example. [V]. Evidence: weak to moderate (practitioner). — [Smashing Magazine, managing dangerous actions](https://www.smashingmagazine.com/2024/09/how-manage-dangerous-actions-user-interfaces); [Platt, MSDN, "To Confirm is Useless, to Undo Divine"](https://learn.microsoft.com/en-us/archive/msdn-magazine/2005/march/%7B-end-bracket-%7D-to-confirm-is-useless-to-undo-divine)
- **Nielsen heuristics** include "User control and freedom" (a clearly marked emergency exit, plus undo and redo) and "Error prevention" (eliminate error-prone conditions, or confirm before committing). [K]. — [NN/g, 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)

### Inferences
- **Autosave.** Autosave every walkthrough draft and every in-progress record, including photos and notes, so a phone call, a dead phone or a dirty-hands pause never loses data. A beginner with greasy hands is the extreme case for lost work.
- **Where integrity rules and reassurance conflict.** Finished records are immutable on the server, which is good for integrity. Pair that with a cheap correction path (amend or append a correction note) so the owner does not fear committing a record. Fear of permanence causes hesitation.
- **Confirm only truly destructive operations,** such as deleting a vehicle or deleting a record with photos, and phrase the confirmation specifically. Never confirm routine saves, step completion or navigation.
- **Prevent errors with defaults and constraints,** not error messages. Prefill the odometer from the last reading with a plausible-range check. Offer the researched oil quantity as the default. Use units already chosen. This matches "use defaults instead of questions" in CLAUDE.md.
- **Stale-write conflicts.** When the server rejects a stale write, preserve the owner's input and offer a merge or retry, never a blank form.

### Gaps
- The NN/g "Preventing User Errors: Avoiding Unconscious Slips" article was not retrieved.
- I found no quantitative study of how much autosave or undo increases perceived trust in personal record apps.

## 6. Delight versus basics: Kano, aesthetic-usability, peak-end, goal-gradient

### Takeaway
Basics (must-be quality: nothing lost, correct specs, fast load, works on a phone in a garage) cause strong dissatisfaction when missing and little credit when present, and they must come first. Attractive extras delight only on top of working basics, and they drift toward expected over time. A polished look raises perceived usability and tolerance of minor issues. People remember a task flow mostly by its worst or best moment and its end, so the end of a session deserves outsized care. Visible progress toward a near goal increases effort and completion.

### Cited Findings
- **Kano model.** Must-be features are taken for granted: their absence produces complaints, and improving them adds little satisfaction. Attractive features delight when present and cause no dissatisfaction when absent. Delighters become expected over time. [V]. Evidence: established framework; empirical classification depends on Kano surveys. — [Kano model overview](https://en.wikipedia.com/wiki/Kano_model); [Microsoft Research, Kano best practices](https://microsoft.com/en-us/research/uploads/prod/2022/01/KANO-Best-Practices.pdf?lang=fr_ca)
- **Aesthetic-usability effect.** Kurosu and Kashimura (1995) found that apparent (aesthetic) usability correlated with perceived usability of ATM layouts. Tractinsky, Katz and Ikar (2000) replicated this ("what is beautiful is usable"), with the effect persisting after use. NN/g notes that attractive design makes users more tolerant of minor usability issues and can mask problems in testing. [K]. Evidence: moderate; several replications, with debated effect size. — [NN/g, Aesthetic-Usability Effect](https://www.nngroup.com/articles/aesthetic-usability-effect/); [Tractinsky et al. 2000, doi:10.1016/S0953-5438(00)00031-X](https://doi.org/10.1016/S0953-5438(00)00031-X)
- **Peak-end rule.** People judge an experience mostly by its most intense moment and its end, not by its average (duration neglect). It originates in Kahneman et al. (1993), where a slightly less unpleasant ending to a longer experience was preferred. It applies only to experiences with a definite beginning and end. [V]. Evidence: strong in hedonic psychology; weaker as directly tested UX evidence. — [Laws of UX, Peak-End Rule](https://lawsofux.com/peak-end-rule/); [NN/g, Peak-End Rule](https://www.nngroup.com/articles/peak-end-rule/)
- **Goal-gradient effect.** Motivation and effort increase as people approach a goal. Kivetz, Urminsky and Zheng (2006) found coffee-card customers bought more often as they neared the free reward. [K for Kivetz]. Design implication: segment long processes into visible steps. [V]. — [Laws of UX, Goal-Gradient Effect](https://lawsofux.com/goal-gradient-effect/); [Kivetz, Urminsky & Zheng 2006, *JMR*, doi:10.1509/jmkr.43.1.39](https://doi.org/10.1509/jmkr.43.1.39)
- **Endowed progress effect, Nunes and Drèze (2006).** A 10-stamp card with 2 stamps pre-filled was completed more often than an 8-stamp card with none (reported as about 34% vs 19%), despite the same remaining effort. [K]. Evidence: moderate (field experiment). — [Nunes & Drèze 2006, *J. Consumer Research*, doi:10.1086/500480](https://doi.org/10.1086/500480)

### Inferences
- **Must-be basics** for this owner:
  - no data loss;
  - correct, sourced specs (never invented);
  - fast loading on a phone in the garage;
  - readable in sunlight and in dark mode;
  - photos that load offline;
  - one-handed, large touch targets.
  
  Get these right before any delighters.
- **Attractive features** for this owner are exactly the stated payoff: vehicle-specific photos with ringed parts and tap-to-zoom, the owner's own photos from last time at the same step, and auto-assembled history. Over time these become expected, so they too must stay reliable.
- **Peak-end.** Design the session end deliberately. After recording, show a short, satisfying summary (what was done, photos taken, when it's next due) and return the owner to a clean home with fewer items due. Avoid ending on an error, a long form or a wall of upcoming tasks. The likely negative peak, being stuck mid-step without the right tool or part, is best prevented by consolidated preparation before starting.
- **Goal-gradient.** In a walkthrough, show compact step progress ("Step 4 of 7") and group steps into a few named phases. Let preparation items already on hand count as done (endowed progress). Keep it modest: no gamification, streaks or badges, which clash with the owner's self-concept and the editorial voice.
- **Aesthetic-usability.** Polish genuinely raises acceptance and forgiveness. It also hides problems in self-testing, so a solo developer should rely on task-based measures (time and success) rather than impressions alone.

### Gaps
- The Kivetz and Nunes and Drèze numbers were not re-verified in this session.
- I found no direct experimental test of peak-end manipulation in multi-step how-to or maintenance app flows; the application is an inference.

## 7. Lightweight evaluation for a solo developer

### Takeaway
A solo developer can get most of the value from a few cheap methods:
- Heuristic evaluation against Nielsen's ten.
- A cognitive walkthrough of the core journey, asking the four standard questions at each step.
- A Single Ease Question after each task.
- UMUX-Lite for overall impressions.
- Timed task runs against a "just google it" baseline.
- Think-aloud with the owner, plus one other novice if possible.

Benchmarks: an SEQ average of about 5.5 out of 7 (above about 6.3 is the top 10%), a SUS average of 68, and a UX-Lite median of 78.8.

### Cited Findings
- **Single Ease Question.** One 7-point item after each task. [V]. Evidence: strong as a benchmarked instrument. — [MeasuringU, SEQ](https://measuringu.com/?p=28615)
  - Across 400 to 500+ tasks and more than 10,000 users, the average is about 5.3 to 5.6, with a median around 5.5.
  - Above about 6.3 is the 90th percentile; above 6.5 is "easiest imaginable."
  - The midpoint of 4 is only about the 25th percentile.
- **UX-Lite (UMUX-Lite).** Two items: usefulness and ease, which are TAM's two constructs. Scores run about 3 points higher than SUS collected at the same time. The current reference-group median is 78.8, against a historical SUS average of 68, and scores are interpreted with the Sauro-Lewis curved SUS grading scale. A secondary source says the old regression adjustment is no longer recommended. [V]. Evidence: strong for MeasuringU benchmarks; the regression note is from a secondary source. — [MeasuringU, UX-Lite grading scales](https://measuringu.com/grading-scales-for-the-ux-lite); [UMUX-Lite guide (secondary)](https://www.koji.so/docs/umux-lite-guide); [Lewis, Utesch & Maher 2013, CHI, doi:10.1145/2470654.2481287](https://doi.org/10.1145/2470654.2481287) [K]
- **SUS benchmark** drawn from 241 industrial usability studies. [V]. — [UXPA Journal comparison of SUS, UMUX-Lite and UEQ-S](https://uxpajournal.org/?p=6228)
- **Heuristic evaluation.** Nielsen's ten heuristics. Evidence: practitioner consensus. [K]. — [NN/g, 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)
- **Cognitive walkthrough** (Wharton, Rieman, Lewis and Polson 1994). At each step, ask:
  - Will the user try to achieve the right effect?
  - Will they notice the correct action is available?
  - Will they associate the action with the effect?
  - Will they see progress?
  
  It is designed for learnability by first-time users, which fits the "perpetual novice" profile. [K]. — [NN/g, Cognitive Walkthroughs](https://www.nngroup.com/articles/cognitive-walkthroughs/)
- **Small-sample think-aloud.** Nielsen and Landauer's model suggests about five users find most problems in a qualitative test, with diminishing returns. With one or two users, expect to catch only the largest issues. [K]. Evidence: moderate; the "5 users" figure is debated and depends on problem frequency. — [NN/g, Why You Only Need to Test with 5 Users](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/)
- **Peak-end and aesthetics bias self-report** (question 6). Pair satisfaction ratings with time and success measures. [V for peak-end; inference for this use]. — [NN/g, Peak-End Rule](https://www.nngroup.com/articles/peak-end-rule/)

### Inferences
- **"No harder than googling it" protocol** (Moderate evidence for the components; the protocol itself is an inference):
  1. Pick 4 to 6 representative tasks. For example: "What's due on the CR-V at 58,000 mi with Minder A1?", "How much oil does the Camry take and which filter?", "Start an oil change and get to the drain-plug step", "Record a tire rotation done yesterday with one photo", "Find the photo from the last brake inspection."
  2. For each task, time the Google baseline on the same phone: query typed through to the answer seen on a trustworthy page. Then time the same task in the app from the home screen.
  3. Record time to first useful action (time to the first screen that shows the needed answer or the first actionable step), task success, and taps.
  4. Ask the SEQ after each task.
  5. Acceptance rule: app time no worse than Google, SEQ of at least 6, and no task requiring recall of app-specific conventions.
- **Run a "cold start" test after a deliberate gap** of two or more weeks without using the app, to simulate the months between real sessions. Learnability for infrequent use is the critical metric, and it can't be measured right after building a feature.
- **First-click test the home screen:** for each task, is the first tap obvious? A five-second test for the home and journey-start screens: after 5 seconds, can the owner say what's due and what to do next?
- **Do a cognitive walkthrough per new journey step** before building the next one, and a heuristic pass per slice. UMUX-Lite (two questions: "meets my needs" and "easy to use") can be given to the owner monthly as a lightweight trend, since its items map directly to TAM's usefulness and ease.
- **Self-evaluation bias.** The developer cannot be a novice on their own UI. The owner (the real user) and one non-developer novice give the most valid signal.

### Gaps
- The commonly cited first-click finding (people who get the first click right complete the task about 87% of the time, versus about 46% otherwise, attributed to Bob Bailey and Cari Wolfson) could not be verified from a primary source in this session. Treat it as unverified.
- I found no published study benchmarking app task time against a web-search baseline for how-to or maintenance information. The Google-baseline protocol is a recommended method, not an established instrument.
- SEQ and UMUX-Lite benchmarks come from mostly commercial web and software tasks. Their transfer to a one-user private app is approximate; use them as trend markers, not pass/fail certification.
