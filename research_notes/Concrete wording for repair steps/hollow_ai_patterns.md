# Hollow, "read it but got nothing" patterns in short procedural steps (with diagnosis of the Garage oil-change text)

Scope: numbered hands-on steps read on a phone mid-task. Source text diagnosed: `research_notes/Concrete wording for repair steps/garage_current_oil_text.txt` (Camry + CR-V oil and filter). Line numbers below refer to that file.

Measured on that file: 16 of roughly 90 numbered substeps (about 1 in 6) end in a trailing ", verb-ing ..." clause (lines 9, 22, 36, 46, 52, 58, 68, 82, 106, 119, 128, 132, 142, 152, 156, 165). There are 33 hits for degree and manner qualifiers ("a little", "a few", "slowly", "quickly", "early", "just", "thin", "fully", "right away", "more than"). Some of these qualifiers are fine (see pattern 5).

## Q1. What do catalogs and studies of AI writing tells say, and which apply to very short instructions?

### Takeaway
The best-evidenced *grammatical* fingerprint of instruction-tuned LLM prose is heavy use of present participial clauses (2 to 5 times the human rate) and nominalizations (1.5 to 2 times), which together make a dense, noun-heavy style. The best-known *editorial* catalog (Wikipedia's "Signs of AI writing") puts the trailing "-ing" clause at the center of its "superficial analysis" sign, and also names vague association, synonym cycling and regression to the mean. In 8 to 20 word instructions, the transferable tells are the trailing -ing clause, generic or flattened verbs, name drift (synonym cycling) and loss of specifics. Rhetorical tells such as "testament", "pivotal" and rule-of-three are mostly absent from step text. That is why the Garage text "sounds AI" without containing any AI vocabulary.

### Cited Findings
- Instruction-tuned models use present participial clauses at 2 to 5 times the human rate. GPT-4o is at 5.3x (Cohen's d = 1.38). Example from the paper: "Bryan, leaning on his agility, dances around the ring, evading Show's heavy blows." — [Reinhart et al., "Do LLMs write like humans?", arXiv 2410.16107v2 (Aug 2025)](https://arxiv.org/html/2410.16107v2); [CMU news release](https://www.cmu.edu/dietrich/news/news-stories/2025/large-language-models-writing-text)
- The same models use nominalizations at 1.5 to 2 times the human rate (GPT-4o 2.1x, d = 1.23) and phrasal coordination at 1.9x (GPT-4o). GPT-4o models also overuse downtoners ("barely", "nearly"). The authors attribute this to instruction tuning, which trains "a particular informationally dense, noun-heavy style". Base models are closer to human rates. — [Reinhart et al.](https://arxiv.org/html/2410.16107v2)
- CMU's release says the work was published in PNAS. I saw only the arXiv v2 with a placeholder DOI, so the final published numbers are unverified. — [CMU](https://www.cmu.edu/dietrich/news/news-stories/2025/large-language-models-writing-text)
- Wikipedia's "superficial analyses" sign: "a present-participle ('-ing') clause attached to the end of a sentence", e.g. "further enhancing its significance". Words to watch: "highlighting/underscoring", "contributing to", "fostering". — [Wikipedia: Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing)
- The same page lists other signs: "vague expression of connection or association" (hinting at a link instead of stating it); loss of specificity or "regression to the mean", where a specific fact becomes generic (its example: "inventor of the first train-coupling device" becomes "a revolutionary titan of industry"); "lexical diversity / elegant variation" (synonym cycling); avoidance of plain "is/has" ("serves as", "features"); and abstract instead of direct comparisons ("remarkably small", "efficiently"). The page warns that these are signs, not the problems themselves, and that detectors are unreliable. — [Wikipedia: Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing)
- "Semantic ablation" (opinion essay, not peer-reviewed) is defined as "the algorithmic erosion of high-entropy information", "a structural byproduct of greedy decoding and RLHF". Its stages are metaphoric cleansing, lexical flattening (precise terms swapped for common synonyms) and structural collapse (content forced into a predictable template). The result is "a syntactically perfect but intellectually void shell" with a "hollow, frictionless aesthetic". — [Claudio Nastruzzi, The Register, 16 Feb 2026](https://www.theregister.com/2026/02/16/semantic_ablation_ai_writing). I found no peer-reviewed study of the term. — [EverybodyWiki summary](https://en.everybodywiki.com/Semantic_ablation)
- ASD-STE100 (Simplified Technical English, the aerospace maintenance-writing standard) restricts "-ing" forms: "Use the '-ing' form of a verb only as a technical noun or as a modifier in a technical noun". It also requires "Write one instruction per sentence", procedural sentences of no more than 20 words, and "Make instructions as clear and specific as possible". — [Wikipedia: Simplified Technical English](https://en.wikipedia.org/wiki/Simplified_Technical_English)
- STE also requires "One word, one part of speech, one meaning" and approved words used only in their dictionary sense. — [Wikipedia: STE](https://en.wikipedia.org/wiki/Simplified_Technical_English)

### Inferences
- **Trailing participial clause = "superficial analysis" in miniature.** In the Garage text the participle does not add significance. It smuggles in a second instruction, a negative instruction or a condition: "…, leaving READY off and the shift-lock override alone" (l.9); "…, backing it out and starting again if it gets hard to turn early" (l.58); "…, keeping it off the plastic undertray, oil pan, differential, exhaust and floor panel" (l.106). That is the very construction both the CMU study and Wikipedia flag, and the one STE bans in procedures. This is the single most "AI-sounding" feature of the file.
- **One template for every step ("structural collapse").** Most substeps follow "Verb the X [by hand / with a Y], verb-ing Z." When every line has the same rhythm, the eye stops parsing differences, and lines start to feel interchangeable.
- **Synonym cycling (name drift) in the Garage text.** The heading "Open the service cover" (l.19, l.113) covers steps about "center under cover", "No. 4 engine under cover", "under cover lid" and "under cover". The "off" state appears as "READY off", "hybrid system fully off", "car fully off" and "switch the hybrid system off". The CR-V uses "stand saddle", "saddles", "support point" and "side support points". A beginner can't tell whether two names are one thing or two. That doubt is part of the "strange" feeling.
- **Polysemous generic verb "set" (lexical flattening).** The same text uses "Set the parking brake" (engage), "Set the drain pan" (place under), "set both stands" (place and adjust), "Set the panel and screws aside" (put down) and "Set the parking brake" again. That is four senses of one verb, against STE's one-word-one-meaning rule. The owner singled out "Set the drain pan". It reads as an action but names no position. "Put the drain pan under the drain plug" says where.
- **Tells that do NOT apply to short steps:** puffery vocabulary, "testament", rule-of-three, "not X but Y" and "challenges and future outlook". Scanning steps for AI vocabulary will miss the real problems. Look for grammar (participles, nominalized states, comparatives) and grounding instead.

### Gaps
- I did not obtain the final PNAS version of Reinhart et al. The numbers are from arXiv v2.
- The parts of the Wikipedia page past the first 100k characters (elegant-variation body text, "false ranges") were not read.
- I found no study that measures AI tells specifically in imperative procedural text. The transfer to step text is my inference.

## Q2. Why do relational or positional descriptions without a visible reference point fail, and what is that called?

### Takeaway
Spatial descriptions need a **frame of reference**: a figure (the pan), a ground or relatum (the plug), and, for "relative" terms such as left, toward or closer, a viewpoint. Levinson's framework calls this the *relative* frame, a three-part relation that depends on whose viewpoint is taken. "The side the plug faces" and "where the first stream lands" name a relatum the reader cannot see at that moment: the plug's facing direction is never stated, and the stream has not happened yet. The reader parses the sentence but can't place anything, which is the "I read something but didn't" effect. The practitioner name is roughly "ungrounded or deictic reference" or "missing landmark". In iFixit practice this is handled by naming parts and pointing at them in the photo.

### Cited Findings
- Levinson divides spatial reference into intrinsic, relative and absolute frames. Intrinsic and absolute are binary figure–ground relations. The relative frame is ternary: it adds a viewpoint, which is why relative terms are viewpoint-dependent and ambiguous. — [Levinson 1996, "Frames of reference and Molyneux's question" (MPI)](https://pure.mpg.de/pubman/item/item_66625_3/component/file_66626/1996_Molyneux%27s_question.pdf); [Senft, Frames of Spatial Reference (MPI)](https://pure.mpg.de/pubman/item/item_64698_6/component/file_66568/Senft-FramesofSpatialReference_SIL_2001.pdf)
- Older taxonomies use "absolute, intrinsic and deictic"; Levinson's replaces "deictic" with "relative". — [Senft (MPI)](https://pure.mpg.de/pubman/item/item_64698_6/component/file_66568/Senft-FramesofSpatialReference_SIL_2001.pdf)
- In route descriptions, objects are described from the changing viewpoint of a traveler ("your left, right, front, back"). Speakers often mix perspectives, which creates ambiguity. — [Tversky, Lee & Mainwaring, "Why speakers mix perspectives"](https://www.tc.columbia.edu/faculty/bt2158/faculty-profile/files/rsky_Lee_Mainwaring_Whyspeakersmixperspectives.pdf)
- iFixit tells authors to "Identify tools and components correctly", naming each part by the component it belongs to. Its markup system "can highlight the location of screws and other key components". Location is shown on the photo, not described in relational prose. — [iFixit: Write Guide Text](http://edu.ifixit.com/standard-project/write-guide-text); [iFixit guide pages (search snippet)](https://www.ifixit.com/Info/Writing_Guides)
- Vague quantity words are context-dependent. People are less consistent with low-magnitude quantifiers ("few", "several") than high ones (Newstead et al. 1987). Individual mappings to numbers differ widely even though people order the words the same way. — [Psychonomic Bulletin & Review 2024, s13423-024-02502-7](https://link.springer.com/article/10.3758/s13423-024-02502-7)

### Inferences
- **The "ungrounded relatum" pattern.** "Place the pan a little to the side the plug faces, where the first stream lands" (l.32, repeated for the CR-V at l.131) stacks three failures:
  1. "the side the plug faces" is an intrinsic frame keyed to an unstated orientation. A drain plug's "face" is not obvious to a beginner, and the text never says which way it points.
  2. "where the first stream lands" refers to a future event. The reader must imagine oil physics to place a pan now.
  3. "a little" is an unscaled quantity.

  Every word is easy, but no position comes out of it.
- **Comparatives without a baseline the reader holds.** "closer to the tires than on most cars" (l.16) assumes the reader knows where support points are on most cars, and this owner doesn't. "lands closer as it slows" (closer to what?) and "near the edge of the pan" (l.27: which edge?) do the same. This matches Wikipedia's "abstract comparisons instead of direct ones".
- **Good grounding already in the file**, to keep as the house model: "the metal crossbar with a small round hole, seen through the slot in the front under cover. The oil pan sits just behind it" (l.12); "the silver hex bolt on the pan right beside it, above the cast ENGINE OIL lettering" (l.122); "the one with a square hole further toward the driver's side" (l.124). Each names a visible landmark (lettering, hole shape, slot) and uses car-fixed directions (driver's side). Those are absolute or intrinsic frames tied to the car, which don't change with how the owner is lying.
- **Rule:** use car-fixed directions (front, rear, driver's side, passenger side) or a named visible landmark, never the part's own "facing" or a future event. If the direction is not in the research, flag it for lookup (from the reference photo or the owner's video) instead of writing around it.

### Gaps
- I found no empirical study of landmark-based versus relational wording specifically in vehicle-maintenance instructions. The wayfinding and frame-of-reference literature is the nearest evidence.

## Q3. What other hollow patterns produce the effect (participles, physics instead of action, explaining instead of instructing, vague criteria, stacked conditions, summaries)?

### Takeaway
Procedural research consistently finds that *action* information is what readers use during a task. Descriptions of how the system behaves ("declarative" information) have inconclusive benefits and can add cognitive load. A sentence that describes physics ("The oil shoots out…") or a state, and doesn't turn it into a reader action and a check, is read and then dropped. Standards (STE, iFixit) independently require one instruction per sentence, active imperative, specific wording and complete sentences. The Garage text breaks these in a small number of recurring ways, listed below as named patterns.

### Cited Findings
- Procedural information (about the actions) is the most important information type during use. The effects of declarative or explanatory information are "not conclusive". — [Karreman, Ummelen & Steehouder 2005, IEEE (record)](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_ieee_primary_1494193)
- One experiment found that declarative (system) information worsened cognitive-load and self-efficacy ratings, with only moderate positive effects on performance. — [University of Twente: "Some effects of system information in instructions for use"](https://research.utwente.nl/en/publications/some-effects-of-system-information-in-instructions-for-use/); [Ummelen thesis record](https://research.utwente.nl/en/publications/the-selection-and-use-of-procedural-and-declarative-information-i/). Note: Ummelen also found users read more declarative information than assumed, so the evidence is mixed rather than "never explain".
- Farkas frames procedural discourse as moving a reader "in one set of circumstances" to another. He analyzes actions versus states and notes that the "streamlined-step" model dominates online help. — [Farkas 1999, "The Logical and Rhetorical Construction of Procedural Discourse", Technical Communication](https://faculty.washington.edu/farkas/dfpubs/Farkas-ConstructionOfProceduralDiscourse.pdf) (I could not extract the PDF's text. This claim comes from search summaries.)
- iFixit's bad/good example: "Remove the battery" versus "Use an iFixit opening tool to pry the battery up and out of the case". Other rules: "Tell your audience what to do and how to do it"; "Simply stating that a component *can* be removed is passive and weak"; "Write complete sentences"; avoid obvious filler such as "Remember to keep track of your screws"; write for "an audience with little technical knowledge". — [iFixit: Write Guide Text](http://edu.ifixit.com/standard-project/write-guide-text)
- iFixit's review checklist asks: "Do the guide steps avoid vague language and outline the procedure with adequate detail?" Guidance: "Each bullet should represent one idea or action." — [iFixit edu pages (search snippets)](https://edu.ifixit.com/milestone-3-checklist)
- STE: one instruction per sentence; at most 20 words per procedural sentence; "Do not omit parts of the sentence (e.g. verb, subject, article) to make the text shorter"; "Start safety instructions with a clear command or condition"; active voice. — [Wikipedia: STE](https://en.wikipedia.org/wiki/Simplified_Technical_English)

### Inferences: the named patterns (each with why it fails and the fix)

1. **Physics narration instead of action** ("describing the system, not the hand"). *Example:* "The oil shoots out a few inches at first and lands closer as it slows." *Why it fails:* there is no verb for the reader. The reader must work out what to *do* with the fact (move the pan? when? how far?), and the step leaves that unsaid. Declarative information has weak, inconclusive value during use. *Fix:* convert to "when [observable event], [action]": "When the stream weakens, slide the pan back under the plug."
2. **Trailing participial rider** (", leaving…", ", keeping…", ", backing…", ", staying…"). *Why it fails:* a separate action, condition or prohibition is demoted to background, and its timing is ambiguous (during? after?). It also breaks STE's one-instruction rule and is the top grammatical AI tell. *Fix:* give the rider its own line, or its own sentence in a condition-first form.
3. **Phantom negative** (forbidding something never introduced). *Example:* "leaving READY off and the shift-lock override alone" (l.9). *Why it fails:* the reader has to picture a thing (what is the shift-lock override? why would I touch it?) only to be told not to use it. That raises a question with no answer, a "cold" feeling of something withheld. *Fix:* if the owner would really be tempted (e.g. the CVT drain bolt, l.124), keep it with a landmark. Otherwise delete it, or say where the thing is and why it matters.
4. **Ungrounded relatum or future reference** (Q2). "the side the plug faces", "where the first stream lands", "closer". *Fix:* a car-fixed direction or a named landmark plus a distance, or flag it for lookup.
5. **Unscaled degree words with no observable criterion.** "a little" (l.32, 64, 91), "a few turns" (l.35), "early" (l.58, 156), "a little less than 4.8 US qt" (l.64, 162), "Let the engine run" with no time (l.68). *Why it fails:* people's mappings of vague quantifiers vary widely (Q2 source). A beginner has no calibration, so they read it, can't act on it, and feel they missed something. *Not every vague word is bad:* "until it only drips" (l.37), "until the gasket just touches" (l.53), "just high enough to fit the stands" (l.13) and "until both saddles are fully seated" (l.111) are vague-sounding but tied to something the reader can see or feel. Keep those. *Fix:* replace with a number, or with an "until [visible or felt state]" end point.
6. **Condition last, inside a clause** (stacked conditions). "backing it out and starting again if it gets hard to turn early". The condition comes after the action it governs, inside a participle, with an undefined trigger ("early"). *Fix:* "If [observable trigger], [action]." Put it on its own line. STE starts safety instructions "with a clear command or condition".
7. **Unexplained counterintuitive step.** "Shift to N and release the parking brake" before jacking the front (l.9) looks wrong to a beginner, since parking brakes usually stay on. An instruction that contradicts expectation, with no reason, is where a short reason *earns* its place. It's the exception to "don't explain". *Fix:* add one clause of reason from the source, or re-check the source. Don't invent one.
8. **Echo heading** (title restated as step 1). "Check the old gasket came off" followed by "1. Check that the old filter's rubber gasket came off with the filter." (l.47–48). The reader reads the same content twice and gains nothing. *Fix:* the heading names the goal, and the steps say how to see it.
9. **Telegraphic fragment headings (headlinese).** "Pour in 0W-16, cap on" (l.63), "Refit the under cover, tools out" (l.75), "Cap on, oil to recycling" (l.92), "Take off the filler cap, let it drain" (l.133). Two goals are joined by a comma, and articles and verbs are dropped, against STE's "do not omit parts of the sentence" and iFixit's "write complete sentences". These read clipped and machine-made. *Fix:* one short goal per heading ("Add the new oil").
10. **Name drift (synonym cycling).** Several names for one part or state (Q1). *Fix:* one name per part, introduced once with its landmark, reused exactly.
11. **Polysemous generic verb.** "Set" carries four meanings (Q1). *Fix:* one verb per action: "put" for placing, "apply" or "set" only for the parking brake.
12. **Negative-list positioning.** "keeping it off the plastic undertray, oil pan, differential, exhaust and floor panel" (l.106) is five places *not* to put the jack. The reader can't build a picture from exclusions. *Fix:* state the one place it goes, with a landmark and a check ("only the steel bracket touches the jack saddle"). Keep a single negative for the one real mistake.
13. **Manner adverb without method.** "Wipe the flat sealing face clean without scratching it" (l.50), "Lower the car slowly" (l.17, 83), "pulling your hand away quickly" (l.36). These describe a quality but not the means. *Fix:* name the tool or method that produces the quality (e.g. "with a clean rag"), or delete the adverb if any reasonable action works.
14. **Missing feedback / end state.** "Look for drips at the drain plug and filter" (l.71): how long, and what counts? "Let the engine run" (l.68). Farkas's procedural models treat the resulting state as part of a step (source above). Without it, the reader doesn't know when the step is done, which feels like reading without finishing. *Fix:* end with what they should see.
15. **Obvious filler.** "keeping the screws and fasteners together" (l.119), "Take all tools out from under the car" (l.77, then again at l.79 as "Get people and tools out"). iFixit names this exact case ("Remember to keep track of your screws") as filler to remove. The repetition also adds an echo.
16. **Insider labels as the main noun.** "Center under cover (No. 4 engine under cover)" (l.23), "Techstream Inspection Mode, under Hybrid Control > Utility > Inspection Mode" (l.67). The menu path is concrete and good if the owner has Techstream. Catalog names like "No. 4" are lexical noise for a beginner. Keep them in provenance, not in the step.

### Gaps
- I could not extract Farkas 1999 (scanned PDF), so its exact component names (goal, prerequisite, action, feedback, result) are not quoted. Pattern 14 relies on the search summary plus iFixit and STE.
- I did not reach NN/g or digital.gov plain-language subpages (redirects). The plain-language "concrete words" guidance is not cited here.
- No source tests the "empty feeling" directly. The explanation in Q4 is inference.

## Q4. What does the reader need in each step, how does a missing element produce the empty feeling, and what do the rewrites look like?

### Takeaway
A usable hands-on step answers five things. (1) **Action:** a concrete verb. (2) **Object:** the part's one stable name. (3) **Location:** anchored to a visible landmark or a car-fixed direction. (4) **Tool or method:** when it isn't obvious. (5) **End state:** what you see or feel when it's done, or the trigger for the next action. Conditions go first and stand alone. Each missing element leaves a sentence that parses fluently but changes nothing in the reader's picture of the car. That gap between fluent reading and no new picture is the "read something but didn't" feeling.

### Cited Findings
- "Tell your audience what to do and how to do it"; name components correctly; complete sentences; one idea or action per bullet; avoid vague language. — [iFixit: Write Guide Text](http://edu.ifixit.com/standard-project/write-guide-text); [iFixit checklist](https://edu.ifixit.com/milestone-3-checklist)
- One instruction per sentence, at most 20 words, active imperative, clear and specific, condition or command first for safety. — [Wikipedia: STE](https://en.wikipedia.org/wiki/Simplified_Technical_English)
- Action information is the type readers rely on during use. — [Karreman, Ummelen & Steehouder 2005](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_ieee_primary_1494193)
- Relative spatial terms need a viewpoint and a relatum. Without them they are ambiguous. — [Levinson 1996](https://pure.mpg.de/pubman/item/item_66625_3/component/file_66626/1996_Molyneux%27s_question.pdf)

### Inferences: the mechanism
- Hollow steps are *grammatically fluent*: short familiar words, correct syntax, confident tone. Fluency signals "understood", but the content can't be anchored: no landmark, no number, no end state, or an event that hasn't happened. The reader gets the sense of having read with nothing to act on. That mismatch is the "cold, confused, strange" feeling. This is my synthesis. It matches the "syntactically perfect but intellectually void" description in the semantic-ablation essay, but I found no controlled study of it.
- Quick test for any line: **"Could I do this with my eyes on the car and the phone face down?"** If the reader has to re-derive a position, a quantity or a timing, a slot is missing.

### Before/after rewrites (no invented facts; `[LOOK UP: …]` marks anything the text does not supply)

1. **Before (l.32/131):** "Place the pan a little to the side the plug faces, where the first stream lands."
   **After:** "Put the drain pan under the drain plug, then slide it about [LOOK UP: distance] toward the [LOOK UP: front / rear / passenger side of the car: the direction the plug points, from the reference photo or the owner's video]."
2. **Before:** "The oil shoots out a few inches at first and lands closer as it slows."
   **After:** "When the stream weakens, slide the pan back under the plug." (The physics is gone. Only the action it implied stays.)
3. **Before (l.9):** "Shift to N and release the parking brake, leaving READY off and the shift-lock override alone."
   **After:**
   - 1. "Turn the power on without starting the hybrid system (READY stays off). [LOOK UP: exact Camry Hybrid button sequence for this mode]"
   - 2. "Press the brake pedal and shift to N."
   - 3. "Release the parking brake. [LOOK UP: the source's reason for this before front jacking; add one clause of reason, since it surprises a beginner]"
   - Drop "shift-lock override" unless the source says the owner will need it. If kept, give it its own line with its location.
4. **Before (l.58/156):** "Thread the drain plug in by hand with a new washer, backing it out and starting again if it gets hard to turn early."
   **After:** "1. Put a new washer on the drain plug. 2. Screw the plug in by hand. 3. If it gets hard to turn before the washer touches the pan, unscrew it and start again." ("Before the washer touches the pan" replaces "early" with a felt, visible trigger.)
5. **Before (l.35–36):** "Loosen the drain plug a few turns with a six-point socket. / Unscrew the last turns by hand, pulling your hand away quickly as the oil comes out."
   **After:** "1. Loosen the drain plug with a [LOOK UP: size] six-point socket until it turns by hand. 2. Unscrew it by hand. 3. As the last thread lets go, pull the plug and your hand away."
6. **Before (l.128, CR-V):** "Use a six-point socket, leaving the bolt threaded in until the pan is under it."
   **After:** "Break the drain bolt loose with a [LOOK UP: size] six-point socket. Leave it in for now." (The drain-pan step that follows supplies the "until".)
7. **Before (l.52):** "Wipe a thin film of clean engine oil on the new filter's gasket, leaving the filter itself empty."
   **After:** "1. Wipe clean engine oil around the new filter's rubber gasket with a fingertip. 2. Don't fill the filter with oil." (Keep line 2 only if the source flags pre-filling as a real risk for this filter's mounting angle.)
8. **Before (l.106):** "Center the jack on the front jacking bracket, keeping it off the plastic undertray, oil pan, differential, exhaust and floor panel."
   **After:** "Center the jack saddle on the steel jacking bracket inside the round opening in the undertray. Only the bracket should touch the saddle."
9. **Before (l.68):** "Let the engine run, staying out from under the car."
   **After:** "1. Let the engine run for [LOOK UP: Camry inspection-mode run time; the CR-V text uses more than 3 minutes]. 2. Stay out from under the car while it runs."
10. **Before (l.64):** "Pour in a little less than 4.8 US qt (4.5 L) of 0W-16."
    **After:** "Pour in [LOOK UP: first-fill amount, e.g. the amount the owner's video pours before checking] of 0W-16. Then check the dipstick before adding more." (4.8 qt is the capacity. The step needs the amount to pour.)
11. **Before (l.91):** "Add a little oil if the level is low, then check again."
    **After:** "If the oil is below the [LOOK UP: name of the lower dipstick mark], add [LOOK UP: amount, e.g. the volume between the marks] and check again. Stop when it reaches the upper mark."
12. **Before (l.27):** "Find the drain plug, the one silver bolt pointing down near the edge of the pan."
    **After:** "Find the drain plug: the silver bolt head on the [LOOK UP: front / rear / side] edge of the ribbed pan, pointing down."
13. **Before (l.16):** "Support points: just behind the front tires, closer to the tires than on most cars."
    **After:** "Support points: [LOOK UP: the visible feature, e.g. pinch-weld notch or reinforced pad] about [LOOK UP: distance] behind each front tire." (Drop "than on most cars": the owner has no "most cars" to compare with.)
14. **Before (l.71–72):** "Look for drips at the drain plug and filter. / Without Techstream, look for drips with the car fully off, then again after your first short drive."
    **After:** "1. Look at the drain plug and the edge of the filter gasket. No drop should form. 2. No Techstream? Skip the engine run. Check for drops now and again after your first short drive."
15. **Before (l.47–48):** heading "Check the old gasket came off" + "1. Check that the old filter's rubber gasket came off with the filter."
    **After:** heading "Check for the old gasket" + "1. Look at the base of the old filter for the rubber ring. 2. If it isn't there, peel it off the engine."
16. **Before (l.152):** "Tighten the filter 3/4 turn more by hand, using the turn marks on the filter if it has them."
    **After:** "1. Tighten the filter 3/4 turn more by hand. 2. If the filter has numbered marks, use them to count the turn."
17. **Before (l.119):** "Lower the lid away, keeping the screws and fasteners together."
    **After:** "Lower the lid." (The rider is the filler iFixit names.)
18. **Before (headings l.63, 75, 92):** "Pour in 0W-16, cap on" / "Refit the under cover, tools out" / "Cap on, oil to recycling"
    **After:** "Add the new oil" / "Refit the under cover" / "Clean up". (The oil grade goes in the step line, where it is used.)
19. **Before (l.31 heading):** "Set the drain pan"
    **After:** "Place the drain pan". Better still, fold it into the next heading: "Drain the oil" with step 1 "Put the drain pan under the drain plug". ("Set" already means "engage" in "Set the parking brake" in the same guide.)
20. **Before (l.19/113 heading vs. steps):** "Open the service cover" → "Remove the center under cover (No. 4 engine under cover)…"
    **After:** heading "Remove the under cover panel"; step "Remove the four screws from the small panel in the middle of the plastic cover under the engine." Use exactly one name ("under cover panel") in every later step (l.76, l.172).

### Gaps
- Every `[LOOK UP]` above needs a value from `research/automotive/` or the owner's videos (`docs/STEP-VIDEO-PLAN.md`). I did not check those, per the brief.
- I did not check whether "release the parking brake" before front jacking (l.9) is what the source says. It is flagged as counterintuitive, not as wrong.
