# Checklist design principles for a phone checklist used during hands-on maintenance

Source note: the full texts of NASA CR-177549 (FAA-hosted copy), FAA AC 120-71B, the FAA Human Factors Guide for Aviation Maintenance ch. 14, the FAA/ERAU workcard reports (Phase IV, Phase V) and the WHO 2009 checklist form were downloaded and their text extracted locally. Quotes from them are verbatim. Items marked "(secondary)" come from summaries.

## Length, pause points and what to leave out (Gawande / Boorman, Degani & Wiener, WHO)

### Takeaway
Use one short list per clear pause point: about 5–9 items (7±2 is short-term memory), done in 60–90 seconds, holding only the critical "killer" items. Long lists cause skipped items. Checklists are deliberately "not comprehensive how-to guides".

### Cited Findings
- Degani & Wiener: "Some aircraft have as many as 76 items on the checklist … Many pilots have complained about inadvertently skipping items in long checklists." Citing Swain & Guttman: "as the list of items grows, there may be a higher probability of overlooking any given item." They invoke Miller's "seven plus-or-minus two" and chunking (§7.1.1, pp. 48–49) — [NASA CR-177549 (1990), FAA-hosted PDF](https://www.faa.gov/sites/faa.gov/files/2022-11/NASA%20Ames%20Rpt%20CR%20177549%20.pdf); [NTRS record](https://ntrs.nasa.gov/citations/19910017830)
- "Killer items" as a primary-source term: Degani & Wiener note that pilots facing long checklists perform "only what he/she perceives as the critical items ('killer items' as some call them)". Duplicating "a very few highly critical items ('killer items')" is acceptable, but "overemphasis of items might diminish the crew's overall checklist performance" (§7.2.5). Guideline 15: "There should be no compromise, however, regarding the critical 'killer' items." — [CR-177549](https://www.faa.gov/sites/faa.gov/files/2022-11/NASA%20Ames%20Rpt%20CR%20177549%20.pdf)
- Boorman, in Gawande: "You must define a clear pause point at which the checklist is supposed to be used" (loc. 1541). "keep it to between five and nine items, which is the limit of working memory" (loc. 1547). "after about sixty to ninety seconds at a given pause point, the checklist often becomes a distraction from other things" (loc. 1549–50). "The wording should be simple and exact … use the familiar language of the profession." "Ideally, it should fit on one page. It should be free of clutter and unnecessary colors." (loc. 1553) — [Kindle highlights of The Checklist Manifesto](https://notes.elie.net/zdata/kindle/Gawande-The+Checklist+Manifesto) (a reader's highlight export of the book text)
- Gawande's checklists "do not try to spell out everything—a checklist cannot fly a plane"; they give "reminders of only the most critical and important steps—the ones that even the highly skilled professionals using them could miss" (loc. 1509). Steps experts never miss "didn't need to be on the checklist—and in fact … shouldn't be there" (loc. 1613). "They are not comprehensive how-to guides" (loc. 1615). Test "in the real world"; "keep testing until the checklist works consistently" (loc. 1558–59) — [same](https://notes.elie.net/zdata/kindle/Gawande-The+Checklist+Manifesto)
- Gawande's own phrasing of "killer items" ("steps most dangerous to skip yet sometimes overlooked") appears only in summaries — [Shortform (secondary)](https://www.shortform.com/pdf/the-checklist-manifesto-pdf-atul-gawande)
- The WHO Surgical Safety Checklist (2009 form) has three pause points: "Before induction of anaesthesia" (Sign In), "Before skin incision" (Time Out) and "Before patient leaves operating room" (Sign Out). My count of the form's items is 7 + 7 + 5 = 19, which matches the commonly cited 19. The form footer reads: "This checklist is not intended to be comprehensive. Additions and modifications to fit local practice are encouraged." — [WHO checklist form PDF](https://cdn.who.int/media/docs/default-source/patient-safety/9789241598590-eng-checklist.pdf); 19 items also stated by [Wikipedia (secondary)](https://Www.Wikipedia.org/wiki/WHO_Surgical_Safety_Checklist)
  - Sign In: identity/site/procedure/consent; site marked; anaesthesia check; pulse oximeter; allergy; airway/aspiration risk; blood-loss risk.
  - Time Out: team introductions; confirm patient, procedure and incision; antibiotic within 60 min; surgeon's critical events; anaesthetist's concerns; nursing sterility and equipment; imaging.
  - Sign Out: procedure name; counts; specimen labelling; equipment problems; recovery concerns.
  - Several items are answer-the-state questions ("Yes / Not applicable"), not actions.
- Haynes et al. 2009 (8 hospitals, 7,688 patients, before/after design): deaths fell from 1.5% to 0.8% and inpatient complications from 11.0% to 7.0%. This shows association, not causation — [PubMed 19144931](https://pubmed.ncbi.nlm.nih.gov/19144931/)
- Compliance is worst at the last pause point: the Basel study found 96–100% adherence at Time Out but 22% at Sign Out. A UK study found Sign Out compliance "generally poor" — [search summary; PubMed 24264792](https://pubmed.ncbi.nlm.nih.gov/24264792/) (secondary)

### Inferences
- On a phone, one pause point should be one short list: 2–6 tick lines, with the procedure detail (photos, specs, method) one tap away.
- End-of-job checks (the Sign Out equivalent) get skipped most, so Garage's final "refit / torque / level / tools out" list must be short, explicit and never optional.
- "Leave out what experts never forget" only partly applies to a beginner. Keep every action in the expandable procedure, and keep the tick lines for killer items and state confirmations.

### Gaps
- I could not locate Gawande's verbatim "killer items" sentence; only summaries and Degani & Wiener's original usage were found. The WHO Implementation Manual PDF could not be text-extracted, so its timing guidance is unread.

## Degani & Wiener and FAA AC 120-71B: grouping, sequence, flow vs checklist, format

### Takeaway
Do the work as a "flow" (from memory or a procedure), then confirm it with a short checklist of critical and "representative" items. Chunk long lists by system or location and separate the chunks visually. Order items geographically, but put the most critical first. Responses should state the actual value. Keep supporting detail separate from the steps.

### Cited Findings: Degani & Wiener, [NASA CR-177549](https://www.faa.gov/sites/faa.gov/files/2022-11/NASA%20Ames%20Rpt%20CR%20177549%20.pdf)
- The two methods (p. 19):
  - Challenge-response: "the checklist is a backup for the initial configuration … the pilots use their memory and other techniques to configure the plane. After completing the initial configuration, the pilots use the checklist to verify that several critical items have been correctly accomplished."
  - Do-list ("call-do-response"): "the checklist is used to 'lead' and direct the pilot … using a step-by-step, 'cook book' approach … Most do-list checklists … are generally very detailed and time-consuming … due to the elimination of the configuration redundancy, a mistake can easily pass unnoticed once the sequence is interrupted."
- Chunking (p. 49, citing Wickens): retention is aided by "determining the logical chunks … and by physically separating these chunks from others". Chunks can be built by "1. Grouping the items corresponding to a system … 2. Physically (graphically), separating these chunks". "In a paper checklist, the order of the items is the only indicator as to the operator's point of progress" (§7.2).
- Selected Appendix A guidelines (pp. 66–67), verbatim:
  - (4) "Checklist responses should portray the desired status or the value of the item being considered (not just 'checked' or 'set')."
  - (5) "The use of hands and fingers to touch appropriate controls, switches, and displays while conducting the checklist is recommended."
  - (6) "The completion call of a task-checklist should be written as the last item on the checklist."
  - (7) "A long checklist should be subdivided to smaller task-checklists or chunks that can be associated with systems and functions."
  - (8) "Sequencing of checklist items should follow the 'geographical' organization of the items … and be performed in a logical flow. Training departments should provide a pictorial scheme of this flow."
  - (10) "The most critical items … should be listed as close as possible to the beginning of the task-checklist, in order to increase the likelihood of completing the task before interruptions may occur … this guideline (10) should take precedence" over (8) and (9).
  - (11) Critical items that might be reset "should be duplicated between task-checklists."
  - (12) Checklists should "not be tightly coupled with other tasks", with "buffers for recovery from failure".
  - (14) Checklists are "highly susceptible to production pressures".
  - (15) "no compromise … regarding the critical 'killer' items."
- Short checklists invite memorisation: "the minimal length (number of items) of the B-757 checklist … made it also inviting to commit this checklist to memory" (p. 47).
- The 1993 journal version: Degani & Wiener, "Cockpit checklists: concepts, design, and use", Human Factors 35(2):345–359 — [Semantic Scholar](https://www.semanticscholar.org/paper/Cockpit-Checklists:-Concepts,-Design,-and-Use-Degani-Wiener/51efb2efb0b7e4c48e1e9fbfb43a9b5e936f44c2)

### Cited Findings: [FAA AC 120-71B (2017)](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_120-71B.pdf)
- Flow and checklist:
  - §5.1.2: "a flow is conducted as a sequence of actions done from memory … The flow is followed by a checklist containing a subset of items from the flow that may be the most critical items within that flow and items that confirm the flow was done correctly."
  - §5.2.4 Representative items: "selected items that represent a whole subset of flow actions such that if the selected item was performed, the whole subset must have also been performed."
  - §5.1: "Instructions should be concise, but sufficient information must be provided so that actions are performed correctly."
- Order and length:
  - §5.3: order mirrors the flow when the flow is designed to "take advantage of the physical layout … account for the inherent dependencies … support human memory; and be short."
  - §5.3: "The probability of interruptions and distractions increases with checklist length and the time it takes to execute it"; higher-importance items "could be placed first."
- Wording:
  - §5.4: "The generic responses of set or checked may not be very informative."
  - §4.1.1–4.1.2: include only what is needed to execute, with rationale in a separate document; "separate the supplemental information from the presentation of the actual steps."
  - §4.1.4–4.1.6: short sentences, active verbs, imperatives.
  - §4.2.3: several actions in one step go on separate indented lines.
  - §4.2.5: memory items "less than three items."
- Format:
  - §4.5: 14–20 pt sans serif; "all capital letters is harder to read"; white space for grouping.
  - §4.6.3: numbered lines "reduce navigation and place-keeping errors in the event that an interruption occurs."
  - §4.6.5: mark the end ("Checklist Complete").
- Conditions and warnings:
  - §4.8: "Conditions should always precede actions"; irreversible actions are flagged in the condition. Conditionals are "a frequent source of confusion, particularly for novices."
  - §4.10: use warnings "sparingly. Overuse … will decrease their effectiveness"; place them "prior to" the steps they apply to, graphically separated.
- Start and finish:
  - §5.1.5: anchor initiation to a clear external cue; "floating" initiation risks "failing to initiate the checklist altogether."
  - §5.1.6: if the completion call is not listed, "the risk of omissions increases."
- Interruptions and errors:
  - §5.2.3 and §5.6.2: if unsure where you were after an interruption, redo the section "from the beginning."
  - §5.5 common errors include overlooked items, failure to verify visually, "Failing to complete a step after an interruption", and "Becoming disoriented within the checklist."
  - §5.6.3: "the more information included in a checklist, the longer it becomes"; include items that remind of "information they may not easily recall."

### Inferences
- Garage's video-led procedure is the "flow". The 2–6 tick lines are the checklist: representative confirmations that state values, ordered by physical location, critical items first, and ending with an explicit completion line.
- A pure do-list (one tick per micro-action) is slow and loses its redundancy, so tick lines should confirm states rather than narrate actions.

### Gaps
- None material. Degani's typography report (Degani 1988, unpublished) was not sought.

## Maintenance task cards (FAA/Drury program, Patel et al.)

### Takeaway
No more than 3 actions per step. Split long tasks into subtasks with their own sign-offs, and sign off right after each one. Sequence in the order the worker physically moves, show spatial information as diagrams, and layer information for novices and experts. Layout drives most of the benefit.

### Cited Findings ([FAA/ERAU Phase IV report](https://libraryonline.erau.edu/online-full-text/human-factors-in-aviation-maintenance/reports/Phase4.pdf); [Phase V report, June 1995](https://libraryonline.erau.edu/online-full-text/human-factors-in-aviation-maintenance/reports/Phase5.pdf))
- "More than 3 actions/step increases the probability of action slips."
- "Tasks should begin and end on the same page. For longer tasks, break into several subtasks with multiple sign-offs."
- "The inspector does not sign off workcard after each subtask. This may lead to errors of omission."
- "Tasks need to be sequenced in the natural order in which the task would be carried out by MOST inspectors." "All spatial information should be presented in a diagrammatic form."
- Computer workcard (Phase IV): "Information … was categorized and layered to assist both experienced and inexperienced inspectors. General information was separated from specific task-directive information." Guidelines include "Display only necessary information", "Use the display as an external working memory", "Provide input acknowledgments and progress indicators", "Avoid a display density higher than 15%", "Use upper case only for short captions, labels, and headings".
- Of the total usability gain, "an average of 81.6% across all rating scales was due to the improved paper-based workcard", meaning layout and organisation mattered more than computerisation.
- Phase V, §8.3.2:
  - A single sign-off for both main tyres "may increase the probability of a mechanic signing-off the task after checking one side."
  - "signing-off all tasks at a convenient break … instead of immediately after completing a task, increases the likelihood of an omission."
  - After an interruption, a mechanic "may honestly believe the task to have been completed."
  - Remedy: "Tasks are separated into small, logical groups so that a mechanic can quickly scan the card he or she was working with before being interrupted."
- Patel, Drury & Lofgren 1994, Applied Ergonomics 25(5):283–293: a significant usability gain on DC-9 inspections — [abstract](https://researchconnect.buffalo.edu/en/publications/design-of-workcards-for-aircraft-inspection/)

### Inferences
- One tick line equals one sign-off: at most about 3 actions, in one location. Give each corner or side its own line. Tick at the moment of doing, not in a batch. Each line's photo or diagram sits next to it.

### Gaps
- The Patel 1994 paper itself was not read; its guidelines are taken from the FAA reports that apply them.

## Omission errors: which steps must stay explicit (Reason, Hobbs)

### Takeaway
Omissions are the largest maintenance error type (56% of 122 lapses), and they cluster in reassembly: fastenings, caps, tools left behind, washers, lubrication. Isolated final steps and steps after interruptions are predictably omitted. The remedy is a visible reminder placed at the vulnerable step.

### Cited Findings ([FAA Human Factors Guide for Aviation Maintenance, ch. 14 "Human Error"](https://libraryonline.erau.edu/online-full-text/human-factors-in-aviation-maintenance/guide/chapter14.pdf), citing Reason, J. (1992), *An analysis of 122 quality lapses in aircraft engineering*, Univ. of Manchester)
- "Analysis of 122 quality lapses detected by a major airline over a period of three years": omissions 56%, incorrect installations 30%, wrong parts 8%, other 6%.
- Within omissions: fastenings left undone or incomplete 22%; items left locked or pins not removed 13%; filter/breather caps loose or missing 11%; items left loose or disconnected 10%; spacers, washers etc. missing 10%; tools or spare fastenings not removed 10%; lack of lubrication 7%; panels left off 3%; miscellaneous 11%.
- "reassembly is far more error-liable than disassembly. Well over half of the errors recorded involve the omission of necessary steps or parts during reassembly."
- Bolt-and-nuts example: disassembly has one order, guided by "knowledge-in-the-world"; reassembly has "over 40,000 ways" to go wrong and needs knowledge-in-the-head. "most people doing a hands-on job are reluctant to consult written instructions - the two activities do not go well together." "Double jeopardy": missing washers, caps or oil "can be concealed within the assembly".
- Omission-prone step principles:
  - "The larger the number of steps in a sequence, the greater the likelihood that one or more of them will be omitted."
  - Steps with high memory load.
  - Steps "not obviously cued by preceding actions".
  - "isolated steps at the end of a sequence (e.g., replacing caps or bushes, removing tools, etc.) have a reasonably high probability of being omitted."
  - After an interruption, the worker believes "he or she had completed more steps … than had actually been completed".
  - "premature exits … leaving out the final steps", especially under time pressure.
- Remedy: identify the omission-prone step, then place "a clearly visible reminder close to the vulnerable phase of the task". Boeing's example is a lock-wire bag with a picture on it. "Do not expect total success from any one method of reminding."
- Further sources:
  - Reason (2002), "Combating omission errors through task analysis and good reminders", Qual Saf Health Care 11:40–44 — [article info](https://qualitysafety.bmj.com/content/11/1/40.info) (full text blocked; summaries mention false completion signals and "timely and suitably located reminders", secondary)
  - [HSE](https://www.hse.gov.uk/humanfactors/topics/error.htm) lists "incorrect reassembly … omission of a task step" among common failures.

### Inferences
- Never treat these as "obvious": refit caps and plugs, fit a new washer or gasket, torque, remove pins and tools, lubricate, refill and check the level, reset the maintenance reminder.
- Put each one as an explicit, state-stating tick line in the step where it happens, and show it right after the step that feels like "done".
- Rules for the 2–6 line screen:
  1. One pause point per screen, 2–6 ticks.
  2. At most 3 actions per tick, in one location.
  3. Each line states the result or value to check.
  4. Order by location, most critical first.
  5. Warnings go just before their step.
  6. Detail and diagrams sit one tap away.
  7. Tick immediately, not in a batch.
  8. Show progress and an explicit completion line.
  9. After an interruption, resume at the first unticked line.

### Gaps
- Reason & Hobbs (2003) book pages were not read. The figures come from the FAA guide chapter citing Reason's 1992 analysis, which is the original source of the 56% breakdown.
