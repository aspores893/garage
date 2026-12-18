# Step granularity for physical procedures: chunking a procedure into steps and screens

Scope note: I opened and text-extracted these primary PDFs:
- Rey et al. 2019 (segmenting meta-analysis)
- Morrison, Margulieux & Decker (subgoal labels)
- Farkas, "Designing and Writing Procedures"
- van der Meij & van der Meij 2013 (eight video guidelines)
- Zacks & Tversky (hierarchical procedural interfaces, two assembly experiments)

Everything else comes from abstracts, publisher records or search summaries, marked as such. Wright's work and Dixon's papers could not be retrieved in full text; what is known of them is cited only through secondary sources.

## 1. Segmenting principle: what a segment is, whether finer always helps, and over-segmentation costs

### Takeaway
Breaking continuous instruction into meaningful segments reliably helps, but the effect is small to medium: d ≈ 0.32 for retention and 0.36 for transfer. It also costs time (learning-time d ≈ −0.92). The research compares segmented with continuous material. It does not compare fine with coarse segmentation, so it does not show that finer is always better. The authors themselves flag that segment coherence ("meaningful and coherent units") was assumed rather than tested.

### Cited Findings
- **Definition.** "The segmenting effect states that people learn better when multimedia instructions are presented in (meaningful and coherent) learner-paced segments, rather than as continuous units." — [Rey, Beege, Nebel, Wirzberger, Schmitt & Schneider 2019, *Educational Psychology Review* 31:389–419 (author PDF)](https://maria-wirzberger.de/wp-content/uploads/2019/01/Rey2019_Article_AMeta-analysisOfTheSegmentingE.pdf)
- **Size of the meta-analysis.** 56 investigations and 88 pairwise comparisons. Studies used control-group instruction averaging about 19 min (M = 1137 s, SD = 1438). Segments averaged **75.5 s** (SD = 109.6). — [Rey et al. 2019](https://maria-wirzberger.de/wp-content/uploads/2019/01/Rey2019_Article_AMeta-analysisOfTheSegmentingE.pdf)
- **Overall effects (Table 3):**

  | Outcome | k | n | d [95% CI] |
  |---|---|---|---|
  | Retention | 67 | 6100 | 0.32 [0.20, 0.43] |
  | Transfer | 56 | 4754 | 0.36 [0.24, 0.48] |
  | Cognitive load (reduction) | 20 | 1687 | 0.23 [0.06, 0.39] |
  | Learning time | 19 | 1625 | −0.92 [−1.64, −0.20] |

  Segmented material took longer. Only 45 of 67 retention effects and 34 of 56 transfer effects were positive. Heterogeneity was very high (retention Q = 2093.94, df = 66). — [Rey et al. 2019](https://maria-wirzberger.de/wp-content/uploads/2019/01/Rey2019_Article_AMeta-analysisOfTheSegmentingE.pdf)
- **System-paced segmentation** (the designer inserts the breaks): retention d = 0.42 [0.21, 0.63]; transfer d = 0.35 [0.16, 0.54]; cognitive load d = 0.29 [0.05, 0.53]; learning time d = −0.87. **Learner-paced segmentation** (for example, a pause/continue button): retention d = 0.19 (n.s., CI crosses 0); transfer d = 0.45 [0.24, 0.66]; cognitive load d = 0.08 (n.s.). — [Rey et al. 2019](https://maria-wirzberger.de/wp-content/uploads/2019/01/Rey2019_Article_AMeta-analysisOfTheSegmentingE.pdf)
- **Learning-time results are less certain.** The authors state that learning-time results "have to be interpreted with caution due to the significant publication bias." — [Rey et al. 2019](https://maria-wirzberger.de/wp-content/uploads/2019/01/Rey2019_Article_AMeta-analysisOfTheSegmentingE.pdf)
- **Prior-knowledge moderator (retention), contrary to hypothesis.** No prior knowledge: d = 0.29 (p < .001). Some prior knowledge: d ≈ 0.12, n.s. (the sign is ambiguous in my text extraction). High prior knowledge: d = 0.73 (p < .001). Transfer was not moderated by prior knowledge. The authors note restricted variance in expertise and call for studies with "more genuine experts" (citing Oksa et al. 2010 as an expertise-reversal example). — [Rey et al. 2019](https://maria-wirzberger.de/wp-content/uploads/2019/01/Rey2019_Article_AMeta-analysisOfTheSegmentingE.pdf)
- **Coherence of segments was assumed, not tested.** "This meta-analysis also relied on the assumption that all studies decomposed their learning materials into meaningful and coherent events… future studies should examine possible differences between a segmentation of meaningful and coherent units and less coherent and meaningful units." — [Rey et al. 2019](https://maria-wirzberger.de/wp-content/uploads/2019/01/Rey2019_Article_AMeta-analysisOfTheSegmentingE.pdf)
- **Optimal pace and segment size are open questions.** Future research "should also explore whether the provision of more time… always improves learning performance or if the provision of an (optimal) time period as well as a proper presentation pace… might be better." — [Rey et al. 2019](https://maria-wirzberger.de/wp-content/uploads/2019/01/Rey2019_Article_AMeta-analysisOfTheSegmentingE.pdf)
- **Mechanism: pauses and cues.** Spanjers et al. (2012, *Computers & Education*, 161 secondary students) separated pauses from temporal cueing at segment boundaries. Both contributed, in different ways: pauses give processing time, and cues reveal the structure of the process. Source is the abstract via a search summary. — [Spanjers, van Gog, Wouters & van Merriënboer 2012, record](https://cris.maastrichtuniversity.nl/en/publications/explaining-the-segmentation-effect-in-learning-from-animations-th/); [dblp](https://dblp.dagstuhl.de/rec/journals/ce/SpanjersGWM12.html)
- **Theoretical account (Spanjers et al. 2010).** Segmentation helps because transient dynamic information imposes extraneous load. Breaking it up lets learners process each piece before it disappears. Source is the abstract. — [Spanjers et al. 2010, *Educational Psychology Review*](https://link.springer.com/doi/10.1007/s10648-010-9135-6)
- **Expertise reversal for segmentation.** In Spanjers, Wouters, van Gog & van Merriënboer (2011, *Computers in Human Behavior* 27(1):46–52, DOI 10.1016/j.chb.2010.05.011), segmentation of animated worked examples helped learners with lower prior knowledge but not those with higher prior knowledge. The segmented animations paused automatically after each segment and resumed after 2 s. Bibliographic data is verified on the OU record; the result comes from a search summary. — [Open Universiteit record](https://research.ou.nl/en/publications/an-expertise-reversal-effect-of-segmentation-in-learning-from-ani/). This pattern conflicts with Rey et al.'s pooled retention moderator, where high prior knowledge showed the larger effect. The meta-analysis authors attribute the uncertainty to restricted expertise variance. — [Rey et al. 2019](https://maria-wirzberger.de/wp-content/uploads/2019/01/Rey2019_Article_AMeta-analysisOfTheSegmentingE.pdf)
- **Short pauses may be enough.** "Empirical research indicates that even short pauses of 2 seconds may suffice to benefit the user (Spanjers, Wouters, et al., 2010)." — [van der Meij & van der Meij 2013, "Eight guidelines for the design of instructional videos for software training", *Technical Communication* 60(3)](https://ris.utwente.nl/ws/portalfiles/portal/6827789/s4.pdf)
- **Where to break.** "The best moment for such an interruption is at points of subtask completion. Precisely then are users likely to benefit from a short pause in which they can reflect on the just completed task. They can possibly even benefit from a preview of what follows." The authors cite Ertelt (2007): built-in stops that the user had to restart improved learning from instructional video. — [van der Meij & van der Meij 2013](https://ris.utwente.nl/ws/portalfiles/portal/6827789/s4.pdf)
- **Length per unit (video, practitioner guidance).** Plaisant & Shneiderman (2005) suggest 15–60 s as optimal "for keeping the user engaged and minimizing what needs to be remembered together." Chan et al. (2010) suggest up to about 3 min. Guideline 7 is "Keep videos short", and long tasks were split into sub-tasks. — [van der Meij & van der Meij 2013](https://ris.utwente.nl/ws/portalfiles/portal/6827789/s4.pdf)
- **Procedural-skill video: one system pause per step beats a pause button.** Biard, Cojean & Jamet (2018): 68 occupational-therapy students learned a clinical procedure from (a) non-interactive video, (b) video with learner pause control, or (c) video with a system-imposed stop at each procedural step. Condition (c) was best for procedural performance, with no difference on recall. Learners with a pause button barely used it: fewer than 3 voluntary pauses, against 24 imposed pauses in the segmented condition. Source is the abstract and a follow-up summary via search. — [Biard, Cojean & Jamet 2018, HAL](https://hal.archives-ouvertes.fr/hal-01783949)

### Inferences
- The robust finding is that a procedure split at meaningful boundaries beats one undivided stream. Finer is not shown to be better. No study in the meta-analysis varied granularity among segmented conditions, so "finer always helps" is unsupported, as is any specific optimal size.
- The large learning-time cost (d ≈ −0.9) is the closest thing to evidence of overhead. Segmenting adds time. For an owner who compares the app with "just googling it", every additional screen boundary has a real time cost that must buy comprehension or accuracy.
- Biard et al. suggest that for novices doing a procedure, the designer should impose the step boundaries rather than rely on the user to pause. Novices do not self-segment, which supports one screen per step for a beginner.
- Rey's finding that high-prior-knowledge learners benefited more on retention is surprising. Treat it as weak (few high-knowledge studies) and do not use it to argue that experts need finer steps.

### Gaps
- No primary study found that compares levels of segmentation granularity (for example, 5 vs 10 vs 20 segments of the same procedure) for physical tasks.
- Effect sizes for Spanjers et al. 2011 were not retrieved; only the direction is known.
- No study found that directly measures "losing the big picture" from over-segmentation. The closest evidence is the subgoal and heading evidence below.

## 2. Procedural-text research (Ganier, Eiriksdottir & Catrambone, Farkas, minimalism)

### Takeaway
Procedural-text research converges on the following: present actions in the order of use, as numbered discrete steps; pair them with pictures; use headings for goals; and let the reader alternate between reading and doing. There is a documented trade-off: specific step-by-step instructions maximize first-time performance, and more general instructions support learning and transfer. I found no verified empirical number of actions per step.

### Cited Findings
- **Ganier (2004), *InfoDesign*.** The paper reviews reading goals, comprehension, action planning and inference-making in using instructions. It recommends:
  - "using pictures together with text to help mental model elaboration"
  - "following a use-order principle to improve action planning"
  - "using numbered lists of instructions to facilitate switching activities and reduce cognitive load"
  - "using headings or pictures to help execute control activities"

  User testing should accompany these recommendations. Source is the abstract. — [Ganier 2004, "Contribution of cognitive psychology to the design of procedural instructions"](https://infodesign.emnuvens.com.br/infodesign/article/view/1)
- **Ganier (2004), *IEEE Transactions on Professional Communication* 47(1):15–26,** "Factors affecting the processing of procedural instructions: implications for document design." It proposes a model that combines how users interact with the document and the device with the cognitive processes involved. Source is the index record only. — [index record](https://manuscript.isc.ac/Inventory/49/919809.htm)
- **Heurley & Ganier (Intellectica review).** Following instructions is framed as translating text into action. The field "still requires specific modelling." — [Heurley & Ganier, Intellectica 44](https://intellectica.org/SiteArchives/archives/n44/44-2-Heurley_Ganier.pdf)
- **Eiriksdottir & Catrambone (2011), *Human Factors* 53(6):749–770.** This review separates procedural instructions (stepwise), principles (rules) and examples. It finds a usability–learnability trade-off: specific instructions that mirror the task best support initial performance, and more general instructions that require some problem solving support learning and transfer. There is some evidence that general instructions combined with examples or principles can also aid initial performance. Source is the abstract. — [PubMed 22235535](https://www.pubmed.gov/22235535/)
- **Eiriksdottir's related studies (macramé and knot tasks).** How people use instructions depends on the task, and people do not consistently follow one preferred strategy, such as reading everything first versus step-by-step. Source is the thesis and HFES 2008 abstracts. — [Eiriksdottir 2007 thesis, Georgia Tech](https://core.ac.uk/download/4690004.pdf); [HFES abstract record](https://iris.landsbokasafn.is/en/publications/how-do-people-use-instructions-in-procedural-tasks/)
- **Farkas, "Designing and Writing Procedures" (practitioner text).**
  - Steps come in four types: "Do it steps", "user option steps", "conditional steps" and "local purpose steps". A **feedback statement** (the result to check) may follow a step.
  - A Do it step may also state or show "the location of the object to be acted upon."
  - "Feedback statements are often unnecessary, and they make procedures longer and more tedious… Writers, therefore, must decide (ideally through user testing) which steps really require feedback statements."
  - Steps "do not ask users to make new decisions." The decision is made at the title and introduction level.

  This is opinion and craft guidance, not an experiment. — [Farkas, course reading PDF](https://faculty.washington.edu/farkas/FarkasInBridgeford/FarkasReadingAssignment.pdf)
- **Minimalism (van der Meij & Carroll 1995, *Technical Communication* 42(2):243–261).** The principles are: be action-oriented, anchor the instruction in the user's real tasks, support error recognition and recovery, and support reading to do, study and locate. One heuristic is "Be brief; don't spell out everything." These are secondary summaries; I did not retrieve the paper. — [instructionaldesign.org summary (secondary)](https://instructionaldesign.org/?p=181); [TU Delft course slides (secondary)](https://ocw.tudelft.nl/wp-content/uploads/ESmodule7.pdf)
- **Follow the user's mental plan (Dixon, via van der Meij & van der Meij).** Guideline 6.1 ("Follow the user's mental plan in describing an action sequence") "originates with Dixon's foundational research (1982). According to Dixon, people who must carry out (written) instructions do so by constructing a mental plan that consists of a hierarchy of action schemas (see also Zacks & Tversky, 2003). One of the interesting implications… is that when the user's actions vary under certain conditions, the instructions should begin by stating the conditions." Guideline 6 is "Make tasks clear and simple". The 2013 paper splits complex tasks into simpler sub-tasks, with the simpler one first. This is a secondary account of Dixon. — [van der Meij & van der Meij 2013](https://ris.utwente.nl/ws/portalfiles/portal/6827789/s4.pdf)
- **Dixon's primary papers (records only).**
  - "Plans and written directions for complex tasks" (1982, *JVLVB*)
  - "The processing of organizational and component step information in written directions" (1987, *JML* 26:24–35)
  - "The structure of mental plans for following directions" (1987, *JEP:LMC* 13:18–26)
  - Dixon, Faries & Gabrys (1988), "The role of explicit action statements…" (*JML* 27:649–667)

  Dixon's model holds that understanding directions means constructing, top-down, a mental plan for the task. — [Scilit record (JML 1987)](https://scilit.com/publications/a917c434f6388953f9fd1e4a762a301b); [Benjamins abstract of "Actions and procedural directions" (1987)](https://benjamins.com/online/ebop/publications/10652)
- **Task titles are goals, and previews give the big picture.** A title should contain "a verb and an object, telling the user what task the video demonstrates." The title should also give "a succinct description of the goal" (citing Farkas 1999; van der Meij & Gellevij 2004). "A preview of the task ahead brings across the big picture, orients the user, and should help in developing a general, condensed schema for task completion." "Previews should not give detailed step-by-step instructions." The support cited is advance-organizer research and event cognition (Zacks & Tversky 2003): "procedural learning is best supported by a combination of top-down and bottom-up methods." — [van der Meij & van der Meij 2013](https://ris.utwente.nl/ws/portalfiles/portal/6827789/s4.pdf)
- **Procedural rather than conceptual.** Guideline 5 is "Provide procedural rather than conceptual information." Its source is minimalism. — [van der Meij & van der Meij 2013](https://ris.utwente.nl/ws/portalfiles/portal/6827789/s4.pdf)
- **Steps alone can be "meaningless" (Steehouder, Karreman & Ummelen 2000, IPCC/SIGDOC, pp. 463–475).** Instructions that are only a sequence of steps can be carried out but may not make sense to users. The paper tested three additions:
  - Functional information that ties the steps together: supported by research.
  - Real-life use: weak evidence.
  - How the device works: users will read it, and it improves understanding and long-term performance, but only when closely tied to the procedure.

  Source is the abstract. — [University of Twente record](https://research.utwente.nl/en/publications/making-sense-of-step-by-step-procedures/)
- **"One action per step" in practitioner and regulator guides.** The US CPSC *Manufacturer's Guide to Developing Consumer Product Instructions* reportedly advises that "each step should describe a single action, when possible." A University of Auckland SOP guide advises splitting a complicated step into two or more actions. Both are known only from search snippets; I could not text-extract the CPSC PDF. They are guidance, not research. — [CPSC guide](https://www.cpsc.gov/s3fs-public/pdfs/guide.pdf); [University of Auckland SOP guide](https://assets.ctfassets.net/vbuxn5csp0ik/66kifftvcqk4YmN38Idnx7/b38a46074f4bdfbdac6d1586ca0a53fa/39_Writing_Standard_Operating_Procedures.pdf)
- **Steehouder & van der Meij (2005, IEEE).** They propose a "four component model" for designing and evaluating procedural instructions that integrates best practice and research. Source is a search snippet only; I did not see the component names. — [University of Twente record](https://research.utwente.nl/en/publications/5c433e0a-3562-415d-9402-a420d1fe2a7b)

### Inferences
- For a novice doing a one-off physical job, the "specific" end of Eiriksdottir & Catrambone's trade-off fits. Detailed, task-mirroring steps maximize first-time success. Short "why" lines in a step may support later independence (transfer) without hurting first-time performance.
- Farkas's step anatomy (action, optional location, optional result check) is a useful screen template. His warning that feedback statements make procedures "longer and more tedious" supports including a check only where the result is not obvious.
- Two sources describe readers as building a hierarchical plan: Dixon's mental-plan model and Steehouder et al.'s "meaningless steps" finding. A bare list of micro-actions without the goal that ties them together is harder to make sense of than goal-grouped steps with a brief purpose. Closely tied "why" information is read and helps; loosely related background is not.
- The guidance for this context is as follows: title each job and phase by goal (verb and object); give a short preview of the whole job before the steps; state conditions before the action they govern; and break at subtask completion. None of these is a numeric rule.
- Ganier's "numbered lists… facilitate switching activities" refers directly to the read–act–read cycle. A visible step number or position is functional: it helps the reader find their place again after looking away.

### Gaps
- **van der Meij's "1–3 actions per step" guideline.** I could not find a primary source giving a specific number of actions per step, including in the van der Meij & van der Meij 2013 guidelines, which I read in full text. Do not cite a number unless the original (probably the 2004 van der Meij & Gellevij chapter or van der Meij's paper-tutorial work) is checked. The "single action when possible" rule exists in regulator and practitioner guidance (CPSC), not as a tested research finding.
- **Wright ("Printed instructions", "Writing to be understood")** was not retrieved. **Dixon's** experimental results (for example, the condition-first and action-first ordering effects) are known here only through the secondary account above.
- **Farkas 1999,** "The logical and rhetorical construction of procedural discourse" (*Technical Communication* 46(1)). Not retrieved; the Farkas text cited above is his later practitioner chapter.

## 3. Task analysis: HTA stopping rule, goal-level vs action-level steps, subgoal labels

### Takeaway
HTA decomposes goals into subgoals and operations, with a "plan" at each level. It stops expanding when the probability of failure times its cost (P×C) is acceptably low. In other words, granularity should follow risk and difficulty, not uniformity. Catrambone's subgoal-learning line shows that labeling groups of steps with their purpose improves transfer. The best-replicated effects are in programming and statistics, with small-to-medium sizes (η² ≈ .05–.06 in a pooled computing analysis).

### Cited Findings
- **Origin and stopping rule.** HTA was developed by Annett & Duncan (1967) and Annett et al. (1971). Decomposition continues until a stopping criterion is met. The usual criterion is the P×C rule: stop expanding when the probability of inadequate performance times the cost of that failure is acceptably low. The stopping point also depends on the purpose of the analysis; for example, an operations manual may need further expansion. Sources are secondary lecture material and a review summary via search. — [University of Athens HTA lecture slides (secondary)](https://eclass-b.uoa.gr/modules/document/file.php/MEDIA342/lectures/Lecture4_2_Task%20analysis.pdf); [Stanton 2006 review, "HTA: developments, applications and extensions" (record)](https://www.bohrium.com/paper-details/hierarchical-task-analysis-developments-applications-and-extensions/812139059903201285-3898)
- **Novices find the stopping rule hard.** Patrick, Gregov & Halliday (2000, *Instructional Science*) studied how novices learn HTA, including the P×C criterion. Stanton describes the stopping rule as one of HTA's challenging aspects. Source is the abstract/summary. — [Patrick, Gregov & Halliday 2000](https://link.springer.com/article/10.1023/A:1003583420137)
- **Subgoal mechanism (Catrambone).** A label leads learners to group a set of steps, and learning the subgoal lets them adapt the steps to new problems. Abstract labels (for example, "Ω") helped learners with more prior knowledge more than context-specific labels on delayed or altered problems (Catrambone 1998). The explanation is that abstract labels force self-explanation. — [Morrison, Margulieux & Decker, "The Curious Case of Loops" (NSF PAR author manuscript)](https://par.nsf.gov/servlets/purl/10171483)
- **Pooled subgoal experiments in programming (Morrison, Margulieux & Decker).** Three experiments with three populations compared no subgoals, given labels and learner-generated labels.
  - Transfer interaction: F(2, 188) = 4.04, p = .02, η² = .06 for nearer transfer; F = 2.99, p = .03, η² = .05 for farther transfer.
  - On isomorphic transfer, learners who generated their own labels did best.
  - Subgoal conditions took longer. The no-subgoal group finished faster by about 19–20 min (d = .83 and .75). In context transfer, the differences were 12–20 min (d = .32 and higher). Given vs generated labels did not differ on time (d = .04).

  — [Morrison, Margulieux & Decker (NSF PAR)](https://par.nsf.gov/servlets/purl/10171483)
- **Labels in text vs in examples (Margulieux & Catrambone 2016, *Learning and Instruction* 42:58–71).** Labels in both the expository text and the worked example produced better novel-problem solving than no labels. Text labels had a different, not additive, effect: they helped learners articulate the procedure, while labels in examples helped them apply it. A 2018 follow-up was mixed: additive in chemistry, no effect in statistics. Source is the abstract via search. — [Margulieux & Catrambone 2016 (BL record)](https://eld.bl.uk/catalog/100031120336_0x000001); [GSU ScholarWorks](https://scholarworks.gsu.edu/ltd_facpub/4)

- **GOMS unit tasks (Card, Moran & Newell).** Given a large task, "a user will break it into a series of small, cognitively manageable, quasi-independent tasks, which we call unit tasks." Each unit task has an acquisition phase (reading or deciding what to do) and an execution phase. Acquisition takes about 2–3 s when the task is read from a page and 5–30 s when the user must generate it mentally (excerpt via search). In GOMS, methods achieve goals and operators sit at the lowest level; CMN-GOMS makes the goal hierarchy explicit. — [Card, Moran & Newell, Keystroke-Level Model paper (CMU Newell archive)](https://iiif.library.cmu.edu/file/Newell_box00072_fld05094_doc0001/Newell_box00072_fld05094_doc0001.pdf); [TiChi GOMS summary (secondary)](https://www.cs.umd.edu/class/fall2002/cmsc838s/tichi/goms.html)

### Inferences
- GOMS's "unit task" is the closest formal analogue to "one step screen": the chunk a person acquires, then executes without re-reading. Reading a step costs seconds, which is cheap. The expensive part is re-acquiring after losing the place. Grouping a few actions on the same part into one unit task is consistent with GOMS. GOMS models expert, error-free performance, though, so it says nothing direct about novices.
- P×C gives a defensible granularity rule for a maintenance guide. Decompose finely where an error is likely or costly (lift point, torque, drain plug, hybrid power state). Keep coarse "do X" steps where failure is unlikely or cheap.
- HTA's goal → subgoal → operation hierarchy maps onto phase heading → step → action. Subgoal-label research supports naming phases by purpose ("Drain the old oil") rather than by sequence number alone.
- Subgoal labels cost time on first use (d ≈ 0.75–0.83 in the programming data). Purpose labels should be short headers, not paragraphs.
- The subgoal evidence comes from learning to solve problems (programming, statistics, probability), not from following a physical procedure once. Applying it to a phone-guided car job is an extrapolation.

### Gaps
- Annett's own wording and any numeric threshold for P×C were not retrieved; the Annett 2003 handbook chapter link was behind a login. HTA has no universal numeric threshold; it is a judgment call.
- I did not read the GOMS originals in full; the acquisition-time figures come from a single excerpt.
- No subgoal-label study on physical maintenance or assembly was found.

## 4. Working memory and chunking; interleaving reading and doing; resuming after interruption

### Takeaway
The modern estimate of working-memory capacity is about 3–5 chunks (Cowan), not 7±2, and the number depends on what counts as a chunk. That limits how much a reader can carry from screen to hands, but it gives no direct "actions per step" rule. Memory-for-goals research shows that visible cues to the suspended goal reduce the cost of resuming after an interruption. That favors screens that show "where am I" at a glance.

### Cited Findings
- **Cowan (2001).** A central capacity limit averages about **4 chunks**, when chunking and rehearsal are controlled. Cowan treats Miller's "seven" as a rough estimate and rhetorical device rather than a real capacity limit. — [Cowan 2001, *Behavioral and Brain Sciences* 24:87–114 (PubMed)](https://pubmed.ncbi.nlm.nih.gov/11515286/); [Cambridge page](https://www.cambridge.org/core/journals/behavioral-and-brain-sciences/article/magical-number-4-in-shortterm-memory-a-reconsideration-of-mental-storage-capacity/44023F1147D4A1D44BDC0AD226838496)
- **Range 3–5.** Cowan's later review reports a central working-memory faculty limited to 3–5 chunks in adults. Source is a search summary of Cowan's "The Magical Mystery Four." — [PMC2864034](https://pmc.ncbi.nlm.nih.gov/articles/PMC2864034)
- **Contested.** A 2024 *Journal of Cognition* paper compares Cowan's 4-unit model with Pascual-Leone's 7-unit model and concludes that capacity "depends on what you are counting." — [PMC11259112](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11259112/)
- **Memory for goals (Altmann & Trafton).** Resuming a task means retrieving its suspended goal. Older goals interfere. Cues available before an interruption (the primary-task display visible during the interruption lag) reduce the resumption lag. Hodgetts & Jones (2006) found that removing the visual cues impeded retrieval. Sources are search summaries of the papers. — [Altmann & Trafton (eScholarship)](https://escholarship.org/content/qt18b4r661/qt18b4r661.pdf); [Altmann & Trafton 2015, brief lags (DTIC)](https://apps.dtic.mil/sti/pdfs/ADA623031.pdf)
- **Interleaving reading and doing.** Ganier recommends numbered lists to "facilitate switching activities and reduce cognitive load" (see section 2). — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/view/1)

### Inferences
- Applying the 3–5 chunk limit to instructions is an inference, not a tested rule. A novice who reads a step, puts the phone down and works can reliably hold only a few unfamiliar items, such as a location, an action, a tool and a value. Steps that ask the reader to remember more than about 3–4 new elements before acting are likely to send them back to the screen mid-action.
- For phone use with busy hands, the resumption research argues that every step screen should show its place (phase name, step position) and the image of the part immediately. Hands-busy work is effectively a series of self-interruptions.

### Gaps
- No study found that empirically ties Cowan's or Miller's limits to an optimal number of actions per instruction step. Practitioner claims such as "7±2 steps per procedure" or "1–3 actions per step" lack primary support in what I retrieved.
- I did not retrieve the Altmann & Trafton 2002 *Cognitive Science* paper itself.

## 5. Headings/phases above steps, layered "expand for detail", and the expertise reversal effect

### Takeaway
Two kinds of evidence support headings above steps: subgoal labels (section 3) and Ganier's recommendation of headings for control activities. Layered detail for novices vs experts is supported in principle by the expertise reversal effect: guidance that helps novices becomes redundant or harmful as expertise grows. I found no direct experiment on expandable or progressive-disclosure procedural steps.

### Cited Findings
- **Expertise reversal (Kalyuga 2007 review).** It is "a reversal in the relative effectiveness of instructional methods as levels of learner knowledge in a domain change." Redundant guidance forces experts to cross-reference it with their own schemas, which "may also consume additional cognitive resources." Example: novices given additional text scored higher on retention and transfer, and the result reversed for experts. Worked examples lose their effectiveness as expertise grows. — [Kalyuga 2007, *Educational Psychology Review* (PDF)](https://www.uky.edu/~gmswan3/EDC608/Kalyuga2007_Article_ExpertiseReversalEffectAndItsI.pdf)
- **Headings as control aids.** Ganier recommends "using headings or pictures to help execute control activities," meaning checking progress and correctness. — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/view/1)
- **Subgoal labels group steps and aid transfer** (see section 3). — [Morrison, Margulieux & Decker](https://par.nsf.gov/servlets/purl/10171483); [Margulieux & Catrambone 2016](https://eld.bl.uk/catalog/100031120336_0x000001)
- **The key physical-task experiment on hierarchy: Zacks & Tversky, "Structuring information interfaces for procedural learning".** Two assembly experiments, read in the full-text PDF:
  - **Natural units.** People segment activities hierarchically. Coarse boundaries fall at separate objects or large object parts, and fine boundaries fall at "different actions performed on the same part or object." More than 90% of segment descriptions were actions on objects. For the saxophone task, 14 normative observers divided the 185-s activity into **7 large parts × 3 small parts**. Seven and three were the median numbers of coarse and fine units from earlier online segmentation (Zacks et al. 2001). Large parts were labeled "tasks" and small parts "steps"; for example, "Attach the neck": pick up the neck; insert it into the body; tighten the neck screw.
  - **Experiment 1 (saxophone, n = 35).** Conditions crossed a hierarchical layout (task heading above its 3 steps) or a flat list of 21 steps with text, text plus stills, or text plus video. Assembly performance was high in all conditions: 94% of steps were in the correct place, assistance was requested on 4 of 735 parts, and there were no significant effects. Recall was best with video (video vs text t(21) = 3.3, Cohen's f = .72). Order errors in recall were lower with the hierarchical layout, but this effect "approached but did not reach statistical significance". The general discussion summarizes that hierarchy "facilitated memory for assembly order".
  - **Experiment 2 (Zoob toy bug, n = 32).** Here the hierarchy came from the manufacturer's instructions rather than from user segmentation, and order was less constrained. The hierarchical interface produced more large out-of-order displacements and incorrect starts. These were non-significant trends (χ²(1) = 3.33 and 3.31), and the hierarchy reduced memory. The authors' explanation: "The hierarchical interface is more complex than the linear interface, placing more demands on information processing and memory," and "Whenever the hierarchical structure of a task allows for variation, it may be important to identify an optimal variant in order for structure to be a help rather than a hindrance."
  - **Conclusion.** "Hierarchically structured interfaces are more likely to have effects on memory than on performance." During performance, the physical parts themselves cue manner and order ("Performance is situated").

  — [Zacks & Tversky (2003), *Journal of Experimental Psychology: Applied* (author PDF)](https://www.tc.columbia.edu/faculty/bt2158/faculty-profile/files/ringinformationinterfacesforprocedurallearning.pdf)
- **Segment boundaries as cues.** Spanjers et al. 2012 found that temporal cues at boundaries help learners perceive a process's structure, separately from the benefit of pausing. — [Spanjers et al. 2012](https://cris.maastrichtuniversity.nl/en/publications/explaining-the-segmentation-effect-in-learning-from-animations-th/)

### Inferences
- A two-level structure (purpose-labeled phases containing short action steps) is the best-supported way to keep "the big picture" while segmenting finely. Zacks & Tversky add two conditions:
  - Phase boundaries must match how people naturally carve the job: by object or location at the coarse level, and by action on that object at the fine level.
  - A badly chosen hierarchy can hurt.

  Their observed natural grain (about 7 coarse units of about 3 fine actions, roughly 25 s per coarse unit for a 3-minute task) is one empirical anchor for "a few actions on the same part per step". It comes from perception norms in one task, not from an optimization study.
- During hands-on work, the object itself supplies much of the order and manner cueing (Zacks & Tversky). Instruction structure matters most where the object does not cue the next action: hidden fasteners, non-obvious order, values to remember.
- Expertise reversal supports a default layer for a beginner, with detail available but not pushed. As the owner repeats a job, the same detail becomes redundant. An "expand" or "less detail" affordance, or collapsed step text on repeat runs, is the theory-consistent design. This is inferred from the theory and is not directly tested for procedural UIs.

### Gaps
- No controlled study found on "tap for detail" or progressive disclosure inside step-by-step physical instructions.
- Beyond Zacks & Tversky's two small experiments (n = 35 and n = 32, mostly non-significant on performance), no study was found that compares phase headings with flat step lists for physical tasks.

## 6. Mobile/tablet/AR step-by-step instructions for physical tasks that compare granularity

### Takeaway
AR and digital work-instruction research has no settled design rules for how much to put in a step. Recent studies suggest that over-minimal steps raise error risk, that richer or redundant content stabilizes performance, and that step complexity, more than step count, drives completion time. I found no controlled mobile study that varies the number of actions per step.

### Cited Findings
- **Minimal vs redundant AR content (*Virtual Worlds*, MDPI, 2026).** The study compared a redundant AR concept (3D model, photos and video together) with a minimal concept that adapts visualization to each step's complexity.
  - Step complexity strongly predicted completion time but not error rate.
  - The authors conclude that "overly minimal AR instructions increase error risk, whereas redundant AR instructions stabilize performance."
  - The paper also notes a lack of established patterns and design rules for AR instructions.

  Source is the abstract and search summary. — [MDPI *Virtual Worlds* 5(1):14](https://www.mdpi.com/2813-2084/5/1/14)
- **Step-level evaluation (UCD).** Some task steps are better supported by AR than others. The authors argue that AR work instructions must be evaluated step by step; the user study used an 11-step maintenance procedure. Source is a search summary. — [UCD research repository](https://researchrepository.ucd.ie/rest/bitstreams/39468/retrieve)
- **Level of detail (Colorado State dissertation, construction).** Higher-detail AR models sped completion and reduced errors and rework. Source is a search summary. — [Mountain Scholar](https://mountainscholar.org/bitstreams/d2888d19-b50c-4fc4-a663-e1cc8b5ee4dc/download)
- **Minimal AR authoring (Poliba 2024).** Guidelines for minimal AR assembly signifiers were derived from 10 experts and validated with 34 participants on 4 assembly tasks. Source is a search summary. — [Politecnico di Bari](https://iris.poliba.it/retrieve/0d551913-93aa-4e85-b2d4-9e911a1875aa/2024_The_minimal_AR_authoring_approach_pdfeditoriale.pdf)

- **Tablet step-by-step vs paper drawings (*Applied Sciences* 16(13):6442, 2026).** Five novice assemblers built a 10-step servo transmission board, first from paper drawings and then from step-by-step iPad instructions (Vuforia Capture). Each digital step had text, reference images, a video clip, colored overlays on critical features and a check step.

  | Measure | Paper | Digital |
  |---|---|---|
  | Mean time | 1084.8 s | 599.4 s (−44.75%) |
  | Errors | 56 | 9 |
  | Steps needing help | 58% | 2% |

  Order was fixed, not counterbalanced. There were no inferential statistics; the authors say to interpret the results "with caution". No granularity manipulation was made. — [MDPI *Applied Sciences*](https://www.mdpi.com/2076-3417/16/13/6442)
- **Projection-based work instructions (2026, *J. Manufacturing Technology Management*).** Digital instructions let lower-educated participants perform comparably to higher-educated participants using paper. A related write-up reports 46–60% fewer errors and 69–83% fewer help requests. Source is the abstract and summary via search. — [JMTM DOI](https://doi.org/10.1108/JMTM-10-2025-1056)
- **Agrawala et al. (2003), "Designing effective step-by-step assembly instructions" (ACM TOG 22:828–837).** Design principles came from studies of how people conceive of assembly. The system plans which assembly operations go in each diagram and renders action diagrams for each attachment. Highly ranked instructions led to faster assembly with fewer errors. A related origami study found that showing each step beat showing only start and end states. Source is the abstract and search summaries; the parts-per-step rule was not retrieved. — [Stanford project page](https://graphics.stanford.edu/papers/assembly_instructions)

### Inferences
- What the evidence varies is the richness of content per step (images, video, models), not the number of actions per step. Its direction favors enough visual content per step to remove ambiguity. That is consistent with a step built around the photo or figure of the part plus a short action.
- Because step complexity drives time, it is better to split steps at points of real complexity (a new location, tool or decision) than to split uniformly.

### Gaps
- No peer-reviewed study found that compares granularity levels (for example, one action per screen vs 3–5 actions per screen) for phone-based instructions during a physical task with a novice. Searches for tablet, AR, assembly and work-instruction studies returned paper-vs-digital and content-richness comparisons only. This is the most important unanswered question for the Garage design, and any recommendation on it is an inference.
- The best synthesized answer from the evidence: steps grouped around one part or location, each holding a few actions (the event-perception grain of about 3 fine actions per coarse unit), within purpose-named phases. Use system-imposed breaks at subtask completion and finer splits where P×C (error likelihood × cost) is high. This is consistent with the evidence but has not been directly tested.
- Agrawala's grouping rule for parts per step, and the Reading University "Readers and instructions" briefing, could not be extracted.
- The AR sources were read only as abstracts or summaries. Sample sizes and effect sizes for the MDPI and UCD studies were not verified.
