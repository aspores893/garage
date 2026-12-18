# Why some instructions land and others leave nothing: concreteness, imageability and mental simulation in short physical-task steps

Scope note: research for the Garage oil-change steps (`garage_current_oil_text.txt`). Evidence strength is flagged as **[strong]** (replicated experimental work or major review), **[moderate]** (single experiments, or findings known only through a reliable review), or **[inference]** (my reasoning from cited work, not tested directly on car-maintenance steps). Several primary papers are paywalled; where a finding is known only through Ganier's (2004) open-access review, it is cited "as reviewed by Ganier 2004". That review is in French. I read the full PDF ([Ganier 2004, InfoDesign 1(1):16-28](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)).

## 1. Concreteness and imageability (dual coding, Sadoski & Paivio, Brysbaert norms): what they predict for instruction comprehension

### Takeaway
Concrete, easy-to-picture wording is reliably easier to understand and remember than abstract or vague wording, and in Sadoski et al.'s studies ease of imagery was the strongest predictor of rated comprehensibility and recall. A line built from words a reader can't picture, or from vague amounts ("a little", "a few inches"), gives the image-based system nothing to work with. That fits the owner's "I read something but didn't" report.

### Cited Findings
- **[strong]** Sadoski, Goetz & Fritz (1993, *Journal of Educational Psychology*). In four experiments on concrete and abstract instructional texts, concreteness (ease of imagery) was "overwhelmingly" the variable most related to comprehensibility and recall. The other candidates were interest and familiarity. Experiments 3–4 extended this from sentences to paragraphs. — [Sadoski, Goetz & Fritz 1993 (record/summary)](https://www.bohrium.com/paper-details/concreteness-effects-in-text-recall-dual-coding-or-context-availability/812099592496611328-7455); [Sadoski & Paivio summary, core.ac.uk](https://core.ac.uk/download/357353432.pdf)
- **[strong]** Sadoski & Paivio summarize the literature: concrete words, phrases, sentences and texts are more imageable, comprehensible, memorable and interesting than abstract units, "even when other relevant contextual variables are carefully controlled." — [core.ac.uk (Sadoski/Paivio)](https://core.ac.uk/download/357353432.pdf); book-length treatment in [Sadoski & Paivio 2013, *Imagery and Text*, 2nd ed., Routledge](https://www.routledge.com/Imagery-and-Text-A-Dual-Coding-Theory-of-Reading-and-Writing/Sadoski-Paivio/p/book/9780415898485)
- **[moderate]** Sadoski, Goetz & Avila (1995, *Reading Research Quarterly*) tested dual coding against the rival "context availability" account, under which concrete text is easier only because it calls up prior context more readily. They found concreteness mattered for text recall and that familiarity had an independent, additive effect. They read this as supporting dual coding. — [Sadoski, Goetz & Avila 1995](https://www.bohrium.com/paper-details/concreteness-effects-in-text-recall-dual-coding-or-context-availability/812099592496611328-7455)
- **[caveat]** Earlier work sometimes confounded comprehensibility with concreteness. One 1976 technical report found the concreteness effect could not be attributed to comprehensibility. Dual coding is not universally accepted, and common-coding accounts compete with it. — [Illinois IDEALS tech report](https://www.ideals.illinois.edu/items/18112/bitstreams/64808/data.pdf); [Wikipedia: Dual-coding theory](https://Www.wikipedia.org/wiki/Dual_coding_theory)
- **[strong, tool]** Brysbaert, Warriner & Kuperman (2014, *Behavior Research Methods* 46:904–911) published concreteness ratings for 37,058 English words and 2,896 two-word expressions. Over 4,000 crowdsourced raters scored each item from 1 (abstract) to 5 (concrete), and only lemmas known by ≥85% of raters were kept. DOI 10.3758/s13428-013-0403-5. The norms can be used to score the words in a step. — [McMaster record](https://experts.mcmaster.ca/display/publication57343); [Corpora-List announcement](https://listserv.linguistlist.org/pipermail/corpora/2013-September/023021.html)
- **[moderate]** Vague quantifiers are interpreted inconsistently. Hammerton (1976, cited in a 2024 paper) found high between-person variability in mapping quantifiers to numbers, though people ranked them consistently. Moxey & Sanford (1986, *Journal of Semantics*; 1993 book *Communicating Quantities*) showed that "a few" and "few" direct attention to different sets. Thresholds stay fuzzy even within a fixed context (Solt 2011). — [Psychonomic Bull Rev 2024 citing Hammerton](https://link.springer.com/10.3758/s13423-024-02502-7); [Moxey & Sanford, J. Semantics](https://academic.oup.com/jos/article/5/3/189/1613295)
- **[strong, but from conversation research]** Vague quantity words cause "surprisingly little misunderstanding" in conversation (Jucker et al. 2003, cited in the VAQUUM paper). In conversation, though, the listener can see the scene or ask. — [VAQUUM 2025](https://arxiv.org/html/2502.11874v3)

### Inferences
- **[inference]** Two features of the flagged lines count against them under these findings. "A few inches", "a little to the side" and "lands closer" are vague magnitudes, and "the side the plug faces" is an unanchored relation (see §3). A reader can't turn either into one definite image. Dual coding predicts weak comprehensibility and recall even when every word is familiar.
- **[inference]** Concreteness here means words for things you could photograph or touch: the pan, the plug, the bumper, a rag, "a hand's width". Words for processes or abstractions ("stream lands", "as it slows", "flat sealing face" if the reader can't identify it) don't qualify. Brysbaert norms can be used as a rough lint. For example, "pan" and "bolt" score high, while "slows", "side" and "faces" (as a verb) score lower. These are expected directions; I didn't look up the individual scores.
- **[inference]** Vague quantifiers work in talk because the listener can look and ask. A reader on a phone under a car can do neither, so a vague amount leaves them without an answer.

### Gaps
- I found no study that applies concreteness norms directly to procedural or maintenance steps. The link from text-recall studies to stepwise physical instructions is my inference.
- I found no study of "a little" specifically.

## 2. Procedural comprehension: what lets a reader build an action plan (Dixon, Kieras & Bovair, Ganier, Glenberg & Robertson, Zwaan, embodiment)

### Takeaway
A reader of directions is not storing sentences. They are building a mental plan, a hierarchy of action schemas topped by the goal, and they do that fastest when the sentence leads with the action, the goal or outcome comes first, the steps follow the order of doing, and every noun can be tied to something the reader can see. A sentence that describes an event ("the oil shoots out…") instead of an action leaves the plan with nothing to hold. Pictures help most for identifying objects; text helps most for stating actions.

### Cited Findings
- **[strong]** Dixon (1987b, *JEP: Learning, Memory, and Cognition* 13:18–26). Participants read and carried out directions such as "Press button B while light X is on." Directions were read faster when they began with the action than when they began with its antecedent or consequence. The effect reversed when participants' prior knowledge of what they were supposed to do was changed (Exp 2). It did not occur when participants only recalled the sentences (Exp 3), so it is specific to reading in order to act. Dixon's model: a mental plan is a hierarchy of action schemas, built top-down starting from the top-level schema, concurrently with reading. — [APA PsycNet abstract](https://psycnet.apa.org/doiLanding?doi=10.1037%2F0278-7393.13.1.18)
- **[moderate]** Dixon (1987c, *Journal of Memory and Language* 26:24–35), as reviewed by Ganier 2004. Directions for drawing simple objects ("This will be a drawing of a house. Draw a rectangle with a triangle on top") were read faster when the outcome information came first. Smith & Goodman (1984, *Cognition and Instruction*) found that giving the goal or an explanatory schema improved accuracy on a transfer task. Ganier (2002) found a goal title ("meta-instruction") let users check their result during and after the task. — [Ganier 2004, InfoDesign](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)
- **[moderate]** Dixon (1982, *JVLVB* 21:70–84) and Smith & Spoehr (1985), as reviewed by Ganier 2004. Performance was better, with shorter reading times and fewer errors, when users carried out instructions one at a time instead of memorizing and then executing. In Dixon (1982), errors became frequent once three sentences had to be held before acting, but not when the three were executed separately. The same works support the use-order principle: present steps in the order they are done. — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693); [Dixon 1982 record](https://www.sciencedirect.com/science/article/abs/pii/S002253718290456X)
- **[moderate]** Wright (1996), as reviewed by Ganier 2004, gives a vending-machine example: "Select a product after inserting a coin" has to be recoded into FIRST insert coin, THEN select. Wright & Wilcox (1978) and Dixon (1987b) show the same surface-form recoding cost. — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)
- **[moderate]** Richard (1994), as reviewed by Ganier 2004. Instructions are usually written at a general level, and to understand one the reader must "imagine in detail how the described actions are carried out." In a recipe, "take three apples, a quarter of milk, 200 g of flour", "take" means three different motor acts. When the reader lacks knowledge of (a) how to do the action, (b) the objects, or (c) the context, general wording causes inference failure and errors. — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)
- **[moderate]** Mohammed & Swales (1984), as reviewed by Ganier 2004. On a digital alarm-clock task, non-native English readers with high science knowledge beat native readers with low science knowledge. Ganier concludes that the critical factor is not reading comprehension but the ability to infer the details needed for a correct action plan. — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)
- **[moderate]** Annett (1986, 1990, 1994), as reviewed by Ganier 2004. People asked to describe familiar non-verbal tasks such as tying shoelaces or a tie could do so only by first forming a mental image of their movements. This is the "action-language bridge": imagery mediates between words and action. Juaire & Pargman (1991) found graphic instructions improved motor recall over verbal ones. — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)
- **[moderate]** Kieras, Tibbits & Bovair (1984 tech report, cited in Bovair & Kieras 1991), as reviewed by Ganier 2004. Linear step-by-step instructions beat a hierarchical menu for an unfamiliar device. With the menu, users tried to infer the hidden sub-steps and made more errors. Ganier draws two lessons: users skip details they already know, but cannot infer missing important details without problem solving, so write for the low-knowledge user. — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693); [Bovair & Kieras 1991 PDF (scanned)](https://web.eecs.umich.edu/~kieras/docs/Procedural_knowledge/BovairKieras1991.pdf)
- **[strong]** Kieras & Bovair (1984, *Cognitive Science* 8:255–273), as reviewed by Ganier 2004. Adults who could build a mental model of how a device works operated it faster and more accurately than those given only the procedure, especially when they had to infer procedures. Participants read all steps before executing, which matters for §5. — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)
- **[strong]** Glenberg & Robertson (1999, *Discourse Processes* 28(1):1–26), the indexical hypothesis. A sentence becomes meaningful when its words are indexed to real objects or perceptual symbols, the affordances of those objects are derived, and the affordances are meshed into a coherent action. Learning to use a compass and map, participants who could index words to objects, compared with those prevented from indexing, read and followed new directions faster, referred back to background information less, and performed the task more accurately. — [Scilit record](https://scilit.com/publications/b2fd716a2da4f42558c4d4754b4456fd); [Kaschak & Glenberg 2000 (theory summary)](https://home.cs.colorado.edu/~martin/Csci6402/Papers/kaschak00.pdf)
- **[strong]** Zwaan & Radvansky (1998, *Psychological Bulletin* 123:162–185). Comprehension produces a situation model, an integrated representation of the described state of affairs, not of the text. Situation models are multidimensional; the commonly cited dimensions are space, time, causation, intentionality and protagonist, but I did not verify that list in the full text. — [Zwaan & Radvansky 1998 full text](https://cs.uky.edu/~sgware/reading/papers/zwaan1998situation.pdf)
- **[strong]** Mills, Diehl, Birkmire & Mou (1995, *Discourse Processes* 20:79–107), as reviewed by Ganier 2004. Readers reading procedural text in order to do the task built a more complete situation model and performed far better. Readers reading in order to recall built a better propositional (text-level) representation and recalled more. — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)
- **[strong]** Zwaan, Stanfield & Yaxley (2002, *Psychological Science* 13:168–171). After sentences implying an object's shape ("eagle in the sky" implies spread wings), picture verification was faster when the picture matched the implied shape. Comprehenders simulate perceptual detail the text only implies. The effect was replicated online by Zwaan & Pecher (2012) and with picture naming. — [APS record](https://www.psychologicalscience.org/journals/psychological-science/1467-9280.00430/); [PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC3530580)
- **[strong]** Text and pictures together, as reviewed by Ganier 2004. Mixed text+picture formats beat text-only and picture-only formats on time (Booher 1975) and errors (Booher 1975; Morrell & Park 1993; Stone & Glock 1981). Booher found pictures gave faster execution and text gave fewer errors. His interpretation: pictures suit objects, text suits actions. Kalyuga, Chandler & Sweller (1998) found text+picture best for novices and pictures alone best for experts. Numbered lists are read faster than the same content in a paragraph (Frase 1981; Shebilske & Rotondo 1981). — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)
- **[moderate]** Eiriksdottir & Catrambone (2011, *Human Factors* 53(6):749–770). Specific instructions that closely match the task aid initial performance. General instructions that require problem solving aid learning and transfer. — [PubMed 22235535](https://www.pubmed.gov/22235535/)

### Inferences
- **[inference, strongly grounded]** Seen through Dixon's plan model, "The oil shoots out a few inches at first and lands closer as it slows" contains no action schema, so it can't attach to the plan. The reader has to infer the action it implies (move the pan, or place it offset). Mohammed & Swales and Kieras et al. show a novice is bad at that kind of inference. The owner is a self-described maintenance beginner.
- **[inference]** "Where the first stream lands" asks the reader to simulate an event that hasn't happened, at a place they can't see yet. The indexical hypothesis needs a present, visible referent to index. A future liquid trajectory has none, so there is nothing to mesh affordances with.
- **[inference]** Booher's split maps onto the app's step layout. Let the photo carry *which part, where* and the text carry *what your hands do*. Where the photo already spotlights the part, the text can name it briefly and spend its words on the motion and the result to check.
- **[inference]** Dixon's Exp 2 reversal suggests that condition-first is fine when the reader already knows the action and the condition decides whether the step applies at all. An example is "Without Techstream, …".

### Gaps
- I did not obtain full text of Dixon 1987a/b/c, Glenberg & Robertson 1999, or Kieras & Bovair 1984. Effect sizes are not reported here.
- I found no direct study of spatial-placement instructions in maintenance texts.

## 3. Spatial language: frames of reference, unanchored relations and landmarks

### Takeaway
Every spatial phrase silently picks a frame of reference. In the intrinsic frame the object's own front or side sets the axes, in the relative frame the viewer's body does, and in the absolute frame a fixed environmental direction does. A phrase like "the side the plug faces" or "a little to the side" leaves the frame and the anchor unstated, so the reader can't place anything. Route-direction research shows that good directions are built from landmarks plus actions.

### Cited Findings
- **[strong]** Levinson's three frames: intrinsic (axes from the reference object), relative (axes from an observer's body, which makes the relation ternary because a viewpoint has to be supplied), and absolute (environmental anchor). English uses all three, so phrases like "left of" are ambiguous between frames. — [SULA6 handout, Univ. at Buffalo](https://www.acsu.buffalo.edu/~jb77/Handouts/SULA6_FoRs_v3.pdf); [Levelt 1996, Perspective Taking](https://pure.mpg.de/pubman/item/item_145898_4/component/file_521905/Levelt_Perspective_Taking_1996.pdf); [Levinson 2003 excerpt, CUP](https://assets.cambridge.org/97805216/71781/excerpt/9780521671781_excerpt.pdf)
- **[strong]** Levelt (1996): "I see a chair and a ball to its left" is valid under the intrinsic system, the chair's left, which may differ from the viewer's left. — [Levelt 1996](https://pure.mpg.de/pubman/item/item_145898_4/component/file_521905/Levelt_Perspective_Taking_1996.pdf)
- **[moderate]** Denis (1997, *Cahiers de Psychologie Cognitive* 16:409–458). From judges' quality ratings of a large corpus of route directions, Denis derived "skeletal descriptions" containing a minimal set of landmarks and actions as the core. A route is a succession of segments: start point, reorientation, action, end point. — [Lovelace, Hegarty & Montello 1999 (PDF, reviews Denis)](https://www.coli.uni-saarland.de/~masta/WS13/Lovelace_etal_goodDirections_99.pdf)
- **[moderate]** Lovelace, Hegarty & Montello (1999, COSIT). Directions that mention more segments, turns and landmarks were rated higher in quality. — [Lovelace et al. 1999](https://www.coli.uni-saarland.de/~masta/WS13/Lovelace_etal_goodDirections_99.pdf)

### Inferences
- **[inference]** "Place the pan a little to the side the plug faces" combines three problems. (1) It assumes an intrinsic frame from the plug, but the Camry text elsewhere says the plug points *down* ("the one silver bolt pointing down"), so the plug's facing direction is ambiguous to a beginner. (2) "A little" is an unanchored magnitude. (3) "Where the first stream lands" defines the target by an unseen future event. A reader has no frame, no anchor and no landmark, so they understand none of it.
- **[inference]** Under a car, the car's own axes are the most stable frame, because they don't change as the reader moves. Examples are "toward the front bumper" and "toward the driver's side". The relative frame ("to your left") changes with the reader's position. Visible landmarks, such as the plug itself, the filter or the jack point, work best. Denis's skeleton gives the pattern: landmark + action + end point.

### Gaps
- I found no study of frame-of-reference errors in under-vehicle or maintenance instructions specifically. The application is inference.

## 4. Skipping, the illusion of understanding, how people use instructions, and reading while doing

### Takeaway
Readers often believe they understood text they didn't ("illusion of knowing"), and confidence predicts comprehension poorly. The owner's "cold, empty" feeling is the opposite of that illusion: he notices that no situation model formed even though the sentence parsed. Text that reads fluently at the word level but produces no picture or action plan creates exactly this gap. People using instructions read in fragments, alternate between document and device, and break steps into smaller actions than written. Every line has to make sense on its own, after a glance.

### Cited Findings
- **[strong]** Glenberg, Wilkinson & Epstein (1982, *Memory & Cognition* 10:597–602). Readers who failed to notice an explicit contradiction in a text still rated their comprehension high. This is the "illusion of knowing", belief that comprehension succeeded when it failed. Glenberg & Epstein (1987) found confidence in comprehension does not predict performance. The expertise finding in the later work has been contested. — [ASU record](https://asu.elsevierpure.com/en/publications/the-illusion-of-knowing-failure-in-the-self-assessment-of-compreh); [Springer PDF](https://link.springer.com/content/pdf/10.3758/bf03202442.pdf)
- **[moderate]** Vermersch, as reviewed by Ganier 2004. Adults unfamiliar with cooking did not execute a recipe after reading it whole. They read in fragments and broke the described actions into elementary actions that "did not correspond at all to the size of the instructions." Ganier treats this "atomisation" as a sign of working-memory load. — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)
- **[moderate]** Ganier (2004, *IEEE Trans. Professional Communication* 47(1):15–26; and InfoDesign 2004). Using instructions means alternating between taking information from the document and from the device, in a situation that changes as the task progresses. Numbered lists help users find their place when switching. Working memory has to hold goals, meanings and plans (Smith & Spoehr 1985). The effect of instruction complexity is larger for low working-memory span (Engle, Carullo & Collins 1991). — [IEEE record](https://www.scilit.net/publications/0131101a7707048329bb3bb6ce5eb29f); [Ganier 2004, InfoDesign](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)
- **[moderate]** Wright (1981, *Applied Ergonomics* 12:131–141), "'The instructions clearly state…' Can't people read?": failures to follow instructions are often failures of the document, not the reader. Wright, Lickorish, Hull & Ummelen (1995, *Applied Cognitive Psychology* 9:41–59): readers appreciate graphics in written directions, and writers tend to undervalue them. These are cited in Ganier 2004; I did not read the full texts. — [Ganier 2004 reference list](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)

### Inferences
- **[inference]** The "read but didn't" feeling has a plausible mechanism. The sentence is grammatical and its words are familiar, so it gets a propositional (text-level) representation, in Mills et al.'s terms. A reading-to-do reader, though, is trying to build a situation model and an action plan. Vague magnitudes, unanchored relations and event descriptions give that process nothing to bind, and the reader notices the empty slot. This is a coherent reading of the cited work, not a tested claim about this owner.
- **[inference]** Writing that tries to sound natural or explanatory ("shoots out… lands closer as it slows") can raise surface fluency without adding plan content. Fluent but empty text is the worst combination: it reads smoothly and gives nothing to act on.
- **[inference]** Glance reading on a phone under a car is reading while doing under extra load. Dixon (1982) found errors once three sentences had to be held before acting. That supports one action per line and lines readable in isolation, with no "it" pointing to a previous line.

### Gaps
- I found no peer-reviewed study of glance reading of instructions on mobile during physical work. Dual-task and mobile-reading evidence was not located within this budget, so treat it as a gap.

## 5. Explanations and reasons versus pure actions (minimalism, Eiriksdottir & Catrambone, declarative information)

### Takeaway
During first-time performance, action information matters most, and specific task-matched steps help. Explanations help mainly when the reader must infer, transfer, or work without the document, and their effect while the document is in hand is inconclusive. A reason earns a line only when it changes what the reader does or checks. "As it slows" explains physics but tells the hands nothing.

### Cited Findings
- **[moderate]** Eiriksdottir & Catrambone (2011, *Human Factors*). Specific instructions help initial performance. General or principle-based instructions help learning and transfer because they force effortful processing. Recommendation: match the instruction type to the goal. — [PubMed](https://www.pubmed.gov/22235535/)
- **[moderate]** Karreman, Ummelen & Steehouder (2005, IEEE IPCC). Procedural information about actions is the most important information type during use. Results on declarative (explanatory) information are not conclusive. Ummelen (1996/1997): users use more declarative information than assumed, and it helped only after the manual was taken away. Karreman & Steehouder (2000): system information had no effect when procedural information remained available. — [IEEE record](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_ieee_primary_1494193); [Dutch review, DBNL](https://dbnl.org/tekst/_tij009200501_01/_tij009200501_01_0012.php); [U Twente record](https://research.utwente.nl/en/publications/the-selection-and-use-of-procedural-and-declarative-information-i/)
- **[strong]** Kieras & Bovair (1984): how-it-works information sped up and improved device operation, especially when procedures had to be inferred. Wright (1988) found novices are task-driven and want to know what to do, while the need for system knowledge grows with skill (both as reviewed by Ganier 2004). — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)
- **[moderate]** Minimalism (Carroll; van der Meij & Carroll 1995). The principles include "choose an action-oriented approach: provide an immediate opportunity to act" and "anchor the tool in the task domain." Carroll & van der Meij (1996) stress that brevity is derivative, not the core. — [Virtaluoto, Suojanen & Isohella 2021](https://osuva.uwasa.fi/bitstream/10024/12451/2/Osuva_Virtaluoto_Suojanen_Isohella_2021.pdf); [Ten misconceptions about minimalism](https://pure.psu.edu/en/publications/ten-misconceptions-about-minimalism/)
- **[moderate]** Dixon (1987c) and Smith & Goodman (1984): goal or outcome information given first speeds reading and improves accuracy (see §2). This is the one kind of "why" with direct support during the task. — [Ganier 2004](https://infodesign.emnuvens.com.br/infodesign/article/download/1/693)

### Inferences
- **[inference]** Keep a reason only if it (a) states the goal or end state the reader will check, as in "…until it only drips", or (b) prevents a specific error the reader would otherwise make. Drop reasons that narrate physics. The stream-behaviour sentence can become a positioning action plus an adjust action.
- **[inference]** Because the app pairs each step with video and photos, the "how it works" model can live in the video. The text can stay procedural, which fits Booher's division of labour.

### Gaps
- I found no study isolating short "because" clauses inside one-line steps.

---

### Evidence-based rules for one-line physical steps, with before and after examples from the app

Facts marked **[CHECK]** must be confirmed against the manufacturer data, the owner videos or the car. I have not supplied them.

1. **Lead with the action verb and its object** (Dixon 1987b; action-first was read faster when reading to do).
   Before: "Without Techstream, look for drips with the car fully off, then again after your first short drive."
   After: keep the condition first here, because it decides whether the line applies at all (Dixon Exp 2 reversal). Split it: "No Techstream: check the plug and filter for drips with the car off." / "Check again after your first short drive."

2. **Give the reader an action, not a description of an event** (Dixon's plan = action schemas; Glenberg & Robertson indexing).
   Before: "The oil shoots out a few inches at first and lands closer as it slows."
   After: "Slide the pan back under the plug as the stream weakens." **[CHECK against the video: whether the owner's videos show the pan moved during the drain.]**

3. **Anchor every location to something visible or to the car's own axes, never to an unstated side** (Levinson frames; Denis landmarks).
   Before: "Place the pan a little to the side the plug faces, where the first stream lands."
   After: "Put the drain pan under the drain plug, shifted about [CHECK: distance from video] toward the [CHECK: front bumper / rear / passenger side]."

4. **Replace vague amounts with a number or a body-scale unit the reader can picture** (Sadoski et al. on imageability; Hammerton and Moxey & Sanford on quantifier variability).
   Before: "Loosen the drain plug a few turns with a six-point socket."
   After: "Loosen the drain plug [CHECK: number] turns with a [CHECK: size] mm six-point socket." If no source gives a number, use an observable end state: "…until it turns easily by hand."

5. **State the end condition the reader can see, hear or feel** (Dixon 1987c and Ganier 2002, goal and outcome information supports self-checking).
   Before: "Let the engine run, staying out from under the car." (Camry)
   After: "Let the engine run for [CHECK: duration from Toyota procedure]." Put "Stay out from under the car." on its own line, as in the existing CR-V pattern ("for more than 3 minutes").

6. **Use verbs with one physical meaning; avoid general verbs that hide the motor act** (Richard 1994: "take" means three different acts).
   Before (heading): "Set the drain pan"
   After: "Put the drain pan under the plug". "Set" is ambiguous between place, adjust and configure. "Put … under" names the motion and the target.

7. **Name the object; don't make the reader resolve "it" or "the side" from an earlier line** (Ganier: users alternate between page and device and lose their place; repetition beats anaphora, Wright & Barnard 1975 and Hartley 1994 via Ganier).
   Before: "Remove the plug and let it drain"
   After: "Remove the drain plug and let the oil drain."

8. **One action per line; split stacked "leaving X, Y alone" clauses** (Dixon 1982: errors rise when several sentences must be held before acting; Vermersch atomisation).
   Before: "Shift to N and release the parking brake, leaving READY off and the shift-lock override alone."
   After: "Leave READY off." / "Shift to N." / "Release the parking brake." Keep the shift-lock line only if a real error path exists **[CHECK: whether N can be selected with READY off without the override on this car; facts unchanged from the current text]**.

9. **Write steps in the order the hands do them** (use-order principle: Dixon 1982; Smith & Spoehr 1985; Wright 1996 recoding).
   Before (CR-V): "Use a six-point socket, leaving the bolt threaded in until the pan is under it."
   After: "Loosen the drain bolt about one turn with a six-point socket [CHECK: whether 'about one turn' matches the video]." / "Put the drain pan under the drain bolt." / "Unscrew the bolt by hand…"

10. **Describe parts by what the eye will see: colour, shape, texture, position relative to a landmark** (indexical hypothesis; Zwaan et al. 2002 perceptual simulation). The current text already does this well; keep the pattern.
    Good as is: "Look up through the opening for the silver engine oil pan with ribs across its bottom." Apply the same pattern to "flat sealing face": "Wipe the round metal face where the old gasket sat with a clean rag."

11. **Put negatives and cautions as the positive action plus its target** (Wright & Barnard 1975 via Ganier: affirmative over negative; minimalism's action orientation).
    Before: "Wipe the flat sealing face clean without scratching it."
    After: "Wipe the sealing face with a clean, lint-free rag." Keep "without scratching it" only if a specific tool causes scratches **[CHECK: video/manual]**.

12. **Make amounts exact numbers, not "a little less than"** (vague quantifiers; the manufacturer defines numbers per project rules).
    Before: "Pour in a little less than 4.8 US qt (4.5 L) of 0W-16."
    After: "Pour in [CHECK: exact pre-check amount from Toyota, e.g. the manual's 'with filter' figure minus a margin the source states] of 0W-16, then check the dipstick." Do not invent the margin.

13. **Drop reasons that narrate; keep reasons that change an action or a check** (Eiriksdottir & Catrambone; Karreman et al. 2005; Dixon 1987c).
    Before: "Tilt the dipstick toward a light to see the fresh oil."
    After: keep it. The reason tells the reader what to look for, because fresh oil is hard to see. Contrast with rule 2, where the clause "as it slows" changes nothing the hands do.

14. **Let the photo carry "which part and where"; let the text carry "what the hands do and what to check"** (Booher 1975; Kalyuga et al. 1998; Ganier mixed formats).
    Before: "Find the drain plug, the one silver bolt pointing down near the edge of the pan."
    After: keep the visual identifiers short and pair the line with the spotlit photo: "Find the drain plug: the silver bolt pointing down at the edge of the pan."

15. **Each line must make sense after a single glance, without the previous line** (Dixon 1982 memory load; Ganier on page-device alternation; Vermersch fragment reading).
    Before: "Unscrew the last turns by hand, pulling your hand away quickly as the oil comes out."
    After: already strong because it is concrete and embodied. Tighten it to "Unscrew the drain plug the last turns by hand; pull your hand away fast when oil comes out."
