# Cognitive load and decision effort in user interfaces: evidence and design rules

Scope: underlying principles and evidence for a mobile-first maintenance app (planning/history plus illustrated step-by-step DIY walkthroughs) used by a beginner. Layout recommendations (one primary action, grouped due items, focus mode, single bottom sheet) are taken as given; this file supplies the "why" and the thresholds. Items marked "(not re-fetched this session)" are well-known primary citations given from background knowledge with DOI links. They were not opened during this research pass, so check them before quoting exact wording.

---

## 1. Cognitive load theory and Mayer's multimedia principles: which apply to step-by-step instructions with photos?

### Takeaway
Extraneous load comes from presentation, not from the task. The strongest, most replicated levers in multimedia instruction all remove that presentation overhead: delete extraneous material, signal essentials sparingly, put words next to the part of the picture they describe, and segment into learner-paced steps. Most of the large effects were found with low-knowledge learners and complex material, and they shrink or reverse as expertise grows (expertise reversal). This fits a beginner using guided steps that later need an "unguided" path.

### Cited Findings
**Theory framing**
- Mayer's cognitive theory of multimedia learning rests on three assumptions: separate visual and verbal channels, limited capacity in each channel, and active processing (select, organize, integrate). It distinguishes extraneous processing ("drains limited cognitive processing capacity without contributing to learning and is caused by poor instructional design"), essential processing (caused by the material's complexity) and generative processing (sense-making). Its stated goals are to reduce extraneous processing, manage essential processing and foster generative processing. The chapter calls this "similar to that proposed in cognitive load theory." — [Mayer 2023, Research-Based Principles for Designing Multimedia Instruction (APA Div. 2 e-book chapter)](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf)
- Cognitive load theory: first full description in Sweller's 1988 problem-solving article. It became a dominant instructional-design framework after the 1998 Sweller/van Merriënboer/Paas paper, which the 2019 review "20 years later" updates. — [Sweller, van Merriënboer & Paas 2019, Educ Psychol Rev 31:261–292](https://link.springer.com/article/10.1007/s10648-019-09465-5)
- NN/g's applied definition: cognitive load is "the mental effort required to operate a user interface." Intrinsic load (absorbing new information, tracking one's goals) is expected. Extraneous load ("processing that takes up mental resources but doesn't actually help users understand the content", e.g. decorative fonts) should be minimized. Three rules: reduce visual clutter (redundant links, irrelevant images, meaningless typography), build on existing mental models (familiar labels and layouts), and offload tasks (show a picture instead of text, re-display previously entered information, set smart defaults). — [Whitenton, NN/g, "Minimize Cognitive Load to Maximize Usability," 2013](https://www.nngroup.com/articles/minimize-cognitive-load/)
- Germane load has been reconceptualized. Later CLT work treats it as working-memory resources devoted to intrinsic load, not a separate additive load type. (not re-fetched this session) — [Kalyuga 2011, "Cognitive load theory: How many types of load does it really need?" Educ Psychol Rev 23:1–19](https://doi.org/10.1007/s10648-010-9150-7)

**Mayer's principles, with median effect sizes (Mayer 2021 meta-analysis of his lab's experiments, d; d > 0.40 treated as educationally important)** — all from [Mayer 2023 chapter](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf)

| Principle | Rule | Tests positive | Median d | Boundary conditions reported |
|---|---|---|---|---|
| Multimedia | Words + graphics beat words alone | 13 experiments | 1.35 | — |
| Coherence | Delete extraneous material (seductive details, decorative clips) | 18 of 19 | 0.86 | Strongest for low working-memory learners, system-paced lessons, and when the extraneous material is *interesting* rather than neutral |
| Signaling | Highlight essential material (headings, pointer words "first, second"; arrows, spotlighting, pointing) | 26 of 28 (verbal 15/16, d=0.69; visual 11/12, d=0.71) | 0.70 | Strongest for low-knowledge learners and complex material, and "when visual and verbal signals are used sparingly" |
| Redundancy | Don't add on-screen text that duplicates narration | 8 of 12 | 0.10 | Diminished or reversed when learner-paced, text is short or reworded, second language, or no graphics |
| Spatial contiguity | Place printed words near the corresponding part of the graphic | 9 of 9 | 0.82 | Possibly strongest for low prior knowledge, non-redundant text and pictures, complex lessons, interactive formats |
| Temporal contiguity | Present words at the same time as the corresponding graphic | 8 of 8 | 1.31 | Strongest for long, system-paced lessons |
| Segmenting | Break into learner-paced parts | 7 of 7 | 0.67 | Stronger when material is complex and otherwise fast-paced |
| Pre-training | Teach names and characteristics of key parts first | 10 of 10 | 0.78 | May not apply to high-knowledge learners, simple material, or slow/learner-controlled lessons |
| Modality | Spoken rather than printed words with graphics | 18 of 19 | 1.00 | Printed words may be better for technical terms, unfamiliar or second-language material, and learner-paced lessons |

- Concrete experimental examples: removing interesting-but-irrelevant sentences ("seductive details") from a virus lesson improved transfer. Printed words placed next to the part of a lightning diagram beat the same words as a bottom caption (Moreno & Mayer 1999). Learning the names of brake components before the lesson improved transfer (Mayer, Mathias & Wetzell 2002). — [Mayer 2023 chapter](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf)
- **Caveat on magnitudes:** Mayer's medians come from his own lab and are larger than independent meta-analyses report. A broader meta-analysis of the multimedia corpus found an overall Hedges' g = 0.37, with a small decline in effect size per year. Its largest effects were for removing seductive details, modality, personalization, multimedia and sentence-level coherence. — [Meta-analysis via PMC7940870](https://pmc.ncbi.nlm.nih.gov/articles/PMC7940870). Older handbook figures also differ from the 2021 ones (e.g. redundancy median 0.69 in an earlier edition vs 0.10 in 2021). — [Cambridge Handbook of Multimedia Learning chapter](https://www.cambridge.org/core/product/identifier/CBO9780511816819A020/type/BOOK_PART)
- Independent replication of spatial contiguity / split attention: random-effects meta-analysis of 58 comparisons (n = 2,426), overall g = 0.63. — [Schroeder & Cenkci 2018 (record)](https://katalog.lib.cas.cz/KNAV/EdsRecord/edsair,edsair.doi...........04cb527aa23bcab8284e6ebdd56359d5). Ginns (2006) meta-analysed 50 studies of spatial and temporal contiguity: "for complex learning materials in particular, increasing either the spatial or temporal contiguity of related elements of information can lead to substantial learning gains." — [Ginns 2006, Learning and Instruction 16(6):511–525](https://data.zhenzhi.com/details/1/906356739)
- **Expertise reversal effect:** "Instructional techniques that are highly effective with inexperienced learners can lose their effectiveness and even have negative consequences when used with more experienced learners." Experts have to cross-reference redundant guidance with what they already know, which consumes resources. "A minimal instructional guidance would allow these learners to take advantage of their knowledge base in the most efficient way." The design implication is to adjust instructional methods as learners gain expertise. — [Kalyuga, Ayres, Chandler & Sweller 2003, Educational Psychologist 38:23–31 (via Kalyuga 2007 review)](https://link.springer.com/article/10.1007/s10648-007-9054-3); [Wikipedia summary](https://en.wikipedia.org/wiki/Expertise_reversal_effect)

### Inferences
- **Most applicable to photo-based step instructions** (silent, self-paced phone reading in a garage):
  1. *Spatial contiguity (strongest fit):* numbered marks on the photo matched to numbered text, with labels on or beside the part. Avoid a legend below the image or text on another screen. The bottom-caption condition is exactly what lost in Moreno & Mayer.
  2. *Coherence:* cut "interesting" background, provenance, confidence and decorative imagery from the step view. The coherence penalty is largest when the extra material is *interesting*, so "fun facts" and source trivia are worse than neutral filler.
  3. *Signaling, used sparingly:* one ring or highlight on the part acted on, plus ordinal pointer words. Mayer explicitly bounds signaling to sparing use. Many simultaneous highlights stop functioning as signals.
  4. *Segmenting:* one physical action per learner-paced step, advanced by the user (the "focus mode" recommendation).
  5. *Pre-training:* a short "parts you'll touch" view with named, photographed components before the first step. It helps beginners and can be skipped by experienced users, which fits the reported boundary condition.
- **Less applicable or conditional:** modality (narration) is impractical in a noisy garage and the self-paced, technical-term boundary conditions favor print. Redundancy concerns spoken plus printed duplication; the analogous UI risk is repeating the same information as a heading, a chip and body text.
- Expertise reversal supports keeping an unguided, compact path, such as a checklist with specs only. The full guidance that helps on the first oil check becomes extraneous load by the fifth.

### Gaps
- Per-principle effect sizes for the generative principles (personalization, voice, embodiment, image, generative activity) were not extracted from Table 4 of the Mayer chapter.
- Ginns 2006 per-condition d values were not retrieved (full text paywalled).
- No studies were found specifically on *mobile, hands-busy, physical-task* instructions (e.g., car maintenance). The transfer from screen-based lessons to procedural physical tasks is an inference.

---

## 2. Working memory, recognition over recall, Hick–Hyman, choice overload, decision fatigue, defaults

### Takeaway
Two findings are robust: working memory holds about 3 to 5 chunks, and defaults strongly steer choices (d ≈ 0.6–0.7). Hick–Hyman (log growth of decision time with the number of equiprobable alternatives) is solid for simple choice reactions but is narrower than UX folklore suggests. Choice overload averages roughly zero across studies and appears only under specific moderators (complex sets, hard tasks, uncertain preferences, desire to minimize effort). Several of those moderators describe a beginner making maintenance decisions. "Decision fatigue" built on ego depletion has largely failed replication, and its best-known field study (hungry judges) is contested.

### Cited Findings
**Working memory**
- Cowan: "a single, central capacity limit averaging about four chunks," substantially fewer than Miller's 7±2. Miller's number was more a rough estimate and rhetorical device than a real capacity limit. Others place the limit at 3 to 5 chunks. The proposed mechanism is a limit on the focus of attention. — [Cowan 2001, Behav Brain Sci 24(1):87–114 (PubMed)](https://pubmed.ncbi.nlm.nih.gov/11515286/); [full text PDF](https://memory.psych.missouri.edu/assets/doc/articles/2001/cowan-bbs-2001.pdf)
- The limit is still debated. Some researchers argue short-term memory is limited by elapsed time (decay), not item count. — [Cowan follow-up, PMC2864034](https://pmc.ncbi.nlm.nih.gov/articles/PMC2864034)
- Recognition is easier than recall because recognition offers more retrieval cues. NN/g advises making options, actions and needed information visible instead of requiring users to remember them across screens. (not re-fetched this session) — [Budiu, NN/g, "Memory Recognition and Recall in User Interfaces," 2014](https://www.nngroup.com/articles/recognition-and-recall/)

**Hick–Hyman law**
- Decision time increases with the number and complexity of choices (Hick 1952; Hyman 1953). Laws of UX derives these takeaways: minimize choices when response time is critical, break complex tasks into smaller steps, highlight recommended options, use progressive onboarding, and "avoid oversimplifying to the point of abstraction." — [Laws of UX, Hick's Law](https://lawsofux.com/hicks-law/)
- Primary sources: Hick 1952, "On the rate of gain of information," QJEP 4:11–26; Hyman 1953, "Stimulus information as a determinant of reaction time," JEP 45:188–196. Reaction time grows with log2 of the number of equally likely alternatives, i.e. with stimulus information. (not re-fetched this session) — [Hick 1952](https://doi.org/10.1080/17470215208416600); [Hyman 1953](https://doi.org/10.1037/h0056940)
- Applicability caveat: the law models choice reaction with practiced, known stimulus–response mappings. It predicts menu selection poorly when users must visually search or read unfamiliar options, where time grows roughly linearly with items scanned. (not re-fetched this session) — [Seow 2005, "Information theoretic models of HCI: a comparison of the Hick–Hyman law and Fitts' law," Human–Computer Interaction 20(3)](https://doi.org/10.1207/s15327051hci2003_3)

**Choice overload (contested)**
- Original jam study: 24 vs 6 jams on display. The larger display attracted more stoppers but far fewer purchases. (not re-fetched this session) — [Iyengar & Lepper 2000, JPSP 79(6):995–1006](https://doi.org/10.1037/0022-3514.79.6.995)
- Scheibehenne, Greifeneder & Todd meta-analysis: 63 conditions from 50 experiments (N = 5,036), "a mean effect size of virtually zero but considerable variance between studies." Several potential preconditions were found but "no sufficient conditions." — [Scheibehenne et al. 2010, J Consumer Research 37(3):409–425](https://abcwest.cogs.indiana.edu/pmwiki/pdf/scheibehenne.options.2010.pdf); [Unibas record](https://edoc.unibas.ch/48789). A secondary source reports the mean as D = 0.02, not verified against the paper text. — [Psychology Today](https://www.psychologytoday.com/us/blog/pop-psych/201602/is-choice-overload-real-thing)
- Chernev, Böckenholt & Goodman: 99 observations (N = 7,202). Four moderators: choice-set complexity, decision-task difficulty, preference uncertainty, and an effort-minimizing decision goal. Higher levels of each increase choice overload, and with moderators accounted for the overall effect is significant. — [Chernev et al. 2015, J Consumer Psychology (Kellogg)](https://www.kellogg.northwestern.edu/faculty/research/detail/2015/when-product-assortment-leads-to-choice-overload-a-conceptual); [Kellogg Insight summary](https://insight.kellogg.northwestern.edu/article/what-predicts-consumer-choice-overload)
- Scheibehenne et al. reply: subset effects stay small, e.g. D = 0.04 for participants with prior preferences or expertise choosing without time pressure. — [Scheibehenne et al. 2011 reply](https://abcwest.cogs.indiana.edu/pmwiki/pdf/scheibehenne.reply.2011.pdf)

**Decision fatigue / ego depletion (weak evidence)**
- A multilab preregistered replication (23 labs, N = 2,141) found ego depletion d = 0.04, 95% CI [−0.07, 0.15], near zero. The earlier meta-analytic estimate was d = 0.62 across 198 tests, and Carter et al. argued small-study bias inflated it. — [Hagger et al. 2016, Perspect Psychol Sci (Tilburg record)](https://research.tilburguniversity.edu/en/publications/a-multi-lab-pre-registered-replication-of-the-ego-depletion-effec/); [Hagger & Chatzisarantis commentary, PMC4987495](https://pmc.ncbi.nlm.nih.gov/articles/PMC4987495)
- Hungry judges: favorable parole rulings fell from about 65% to nearly 0% within a session (Danziger et al. 2011). Critics attribute this to case ordering, since unrepresented prisoners went last (Weinshall-Margel & Shapard 2011). Simulations show a rational judge who avoids starting long cases before a break would produce a similar effect, so the magnitude is "overestimated." — [Glöckner 2016, JDM 11(6)](https://dlab.sauder.ubc.ca/sjdm/journal/16/16823/jdm16823.html); [Weinshall-Margel & Shapard 2011, PNAS letter (PMC3198355)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3198355); [Danziger et al. reply (PMC3198336)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3198336)

**Defaults (robust)**
- Meta-analysis of 58 default studies (pooled n = 73,675): d = 0.68, 95% CI 0.53–0.83. Effects are larger in consumer domains, smaller in environmental ones, and some studies show none. The publication-bias check suggests larger effects are if anything *under*reported. — [Jachimowicz, Duncan, Weber & Johnson 2019, Behavioural Public Policy 3(2):159–186](https://www.cambridge.org/core/product/E2B1E2A9CDFAD5C79C0D4B3C0B05F027/core-reader); the [Columbia press release](https://business.columbia.edu/press-release/cbs-press-releases/defaults-are-not-same-default) gives "0.63 to 0.68 SD" (minor discrepancy).
- Reviews (Hummel & Maedche 2019; Beshears & Kosowsky 2020) find defaults have larger effects than any other nudge type. — [cited via search summary of the Jachimowicz record](https://ideas.repec.org/a/cup/bpubpo/v3y2019i02p159-186_00.html)
- Classic illustration: organ-donor consent in opt-out countries far exceeds opt-in. (not re-fetched this session) — [Johnson & Goldstein 2003, Science 302:1338](https://doi.org/10.1126/science.1091721)

### Inferences
- **Design rule, about 4 chunks:** don't make the user hold more than about 3 to 5 independent items across a screen change, for example a torque spec, a part number and a step sequence. Keep the spec visible in the step that uses it (recognition) and never only on a prior screen (recall). Matching photo marks to text helps here, because the mapping stays on screen.
- **Hick–Hyman, used correctly:** fewer, clearly differentiated, familiar options reduce decision time. For unfamiliar options a beginner must read, the cost is roughly linear reading time, so concise labels and a highlighted recommended option matter more than raw count.
- **Choice overload:** don't cite it as a universal law. Chernev's moderators (complex options, a hard decision, uncertain preferences, an effort-minimizing goal) describe a beginner choosing maintenance operations, so here the risk is real. A recommended "do now" set with the rest one tap away is justified by the moderators, not by the jam study.
- **Decision fatigue:** avoid claiming the user "runs out of willpower." The defensible claim is simpler: each decision costs time and attention, and errors rise with load. Remove decisions because they cost effort *now*, not because of a depletable resource.
- **Defaults** are the best-supported lever here: preselect the recommended operations, prefill odometer from the last reading, use the saved vehicle configuration. Because defaults are powerful, they must be *correct*; a wrong default is followed too. This supports the project's "defaults instead of questions" rule and also the rule against inventing values (never default a missing reading).

### Gaps
- No quantitative threshold for "too many options" exists. Neither meta-analysis yields a cutoff count.
- No direct evidence was found on decision fatigue in *software* use specifically. The judicial and ego-depletion evidence is the closest, and it is weak.

---

## 3. NN/g guidance, progressive disclosure, Krug, Tesler's law, aesthetic-usability effect, visual complexity

### Takeaway
Progressive disclosure is well established practitioner guidance: show what most users need often, put the rest behind one clearly labeled control, and keep it to at most two levels. Tesler's law says irreducible complexity has to sit somewhere, so the system should absorb it. Perceived visual complexity is judged within 17–50 ms and is the dominant predictor of first-impression appeal; low complexity plus high prototypicality (familiar layout) scores best. The aesthetic-usability effect is real for perceived usability but does not make an interface more usable.

### Cited Findings
**Progressive disclosure**
- Definition: show users "only a few of the most important options," revealing specialized options on request. It improves learnability, efficiency and error rate. Rules: put everything users frequently need on the initial display; keep the primary list short; make the path to secondary features obvious, with a label that sets accurate expectations; decide the split by task analysis and usage data and validate by testing. **More than two disclosure levels typically hurts usability** because users get lost. Avoid offering several routes to the same secondary options. — [Nielsen, NN/g, "Progressive Disclosure," 2006](https://www.nngroup.com/articles/progressive-disclosure/)
- Staged disclosure (wizard-like linear steps) "works well when the steps are distinct and loosely connected" and "is problematic when steps are interdependent and users must go back and forth." — [Nielsen 2006](https://www.nngroup.com/articles/progressive-disclosure/)

**Tesler's law / "Don't make me think"**
- Tesler's law (conservation of complexity): every system has a floor of complexity that cannot be reduced, only moved between the system and the user. — [Laws of UX](https://lawsofux.com/teslers-law/)
- Krug's central principle in *Don't Make Me Think* (2000; 3rd ed. 2014): a page should be self-evident, so users see what it is and how to use it without expending effort on thinking. Users scan rather than read and "satisfice" (take the first reasonable option). (not re-fetched this session; book) — [Steve Krug, sensible.com](https://sensible.com/dont-make-me-think/)

**Visual complexity and first impressions**
- 548 volunteers rated 450 websites. Computational models of perceived visual complexity and colorfulness, combined with demographics, explain about half the variance in appeal ratings after **500 ms** of viewing. "Colorfulness plays a role, but is not nearly as important as the overall visual complexity." Age, gender and education influence preferences. — [Reinecke et al. 2013, CHI '13, pp. 2049–2058](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf); [project page](https://www.eecs.harvard.edu/~kgajos/papers/2013/reinecke13predicting.shtml)
- Visual complexity and prototypicality affect aesthetic judgments within **50 ms**, with complexity effects detectable at 17 ms. Sites with low visual complexity and high prototypicality were rated most appealing. — [Tuch et al. 2012, IJHCS 70(11):794–811 (Google Research PDF)](https://research.google.com/pubs/archive/38315.pdf); [Google Research blog summary: "Users love simple and familiar designs"](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/)

**Aesthetic-usability effect**
- First studied by Kurosu & Kashimura (Hitachi, 1995) across 26 ATM layouts: perceived beauty correlated strongly with *perceived* ease of use. Tractinsky et al. (2000) replicated this and found it persisted after use. NN/g notes the effect can mask usability problems in testing. (not re-fetched this session) — [Kurosu & Kashimura 1995, CHI '95 companion](https://doi.org/10.1145/223355.223680); [Tractinsky, Katz & Ikar 2000, Interacting with Computers 13(2)](https://doi.org/10.1016/S0953-5438(00)00031-X); [Moran, NN/g, "The Aesthetic-Usability Effect," 2017](https://www.nngroup.com/articles/aesthetic-usability-effect/)

### Inferences
- **Two-level rule:** primary screen, then *one* bottom sheet of details. Avoid a sheet that opens a sheet. This matches the prior layout recommendation and has NN/g's explicit "more than two levels hurts" support.
- **One route to secondary content:** if details live in the bottom sheet, don't also expose them in an expandable card and a separate tab.
- **Low complexity, high prototypicality:** standard MUI/Material patterns (app bar, list, bottom sheet, FAB/primary button) score better on first impression than novel layouts. Familiarity counts as load reduction (NN/g "build on existing mental models").
- **Tesler's law** says who carries the complexity of maintenance logic (intervals, Minder codes, unknown history). The app should, through computed due status and defaults, not the beginner through questions.
- **Aesthetic-usability:** polish raises perceived ease and tolerance but can hide real problems in owner review. Measure task success and time, not only "do you like it."

### Gaps
- Tesler's original statement and source (Larry Tesler, Xerox PARC/Apple, ~1980s) were not verified to a primary document; Laws of UX gives no formal citation.
- No current-through-2026 NN/g article was retrieved that changes the progressive-disclosure guidance; the 2006 article remains the canonical reference.

---

## 4. Split attention, mode switching and hidden state

### Takeaway
When information that must be mentally integrated is separated in space (a legend apart from a figure, text on another screen) or in time (a spec shown before the step that needs it), the user spends working memory holding and matching. This split-attention effect is among the most replicated in instructional design (independent meta-analytic g ≈ 0.63). Hidden modes cause "mode slips": users act on a mode they don't know is active.

### Cited Findings
- Spatial contiguity: printed words near the corresponding part of the graphic, 9 of 9 tests, median d = 0.82. Temporal contiguity: d = 1.31. Rationale: contiguity "helps learners build connections between corresponding words and graphics." — [Mayer 2023 chapter](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf)
- Independent split-attention meta-analysis: 58 comparisons, g = 0.63. — [Schroeder & Cenkci 2018](https://katalog.lib.cas.cz/KNAV/EdsRecord/edsair,edsair.doi...........04cb527aa23bcab8284e6ebdd56359d5)
- Ginns: contiguity gains are especially large for complex materials. — [Ginns 2006](https://data.zhenzhi.com/details/1/906356739)
- Origin of the split-attention construct: integrated diagram-plus-text instructions beat separated formats, especially when neither source is intelligible alone. (not re-fetched this session) — [Chandler & Sweller 1991, Cognition and Instruction 8(4):293–332](https://doi.org/10.1207/s1532690xci0804_2)
- Modes: "different interpretations of the user input by the system, depending on the state which is active." Mode slips happen "when the user is not aware of the currently active mode," and poorly signaled modes can cause errors "with disastrous consequences." Mitigations: clear mode naming, visible text labels, avoiding modes where a slip loses work, and quasimodes (active only while held), which prevent slips but reduce discoverability. — [NN/g, "Modes in User Interfaces"](https://nngroup.com/articles/modes/); [NN/g video, UI Modes and Modals](https://www.nngroup.com/videos/ui-modes-modals/)
- Mode errors arise when a state change goes unnoticed or the user forgets the current mode over time. — [Wikipedia, Mode (user interface)](https://en.wikipedia.org/wiki/Mode_(user_interface))

### Inferences
- **Photo marks:** number marks on the photo and use the *same* number next to the matching instruction line, with both visible together without scrolling on a phone. Ring the part acted on in this step. Don't put the legend below the fold or in the zoom view only.
- **Specs in the step:** show torque, quantity or limit in the step where the action happens, not in an up-front "prep" screen alone (temporal contiguity). The consolidated preparation list is for gathering; repeat the spec at the point of use.
- **Hidden state:** guided vs unguided, the selected vehicle, and "recording for which corner/tire" are modes. Show the active vehicle and position persistently and visibly. Prefer explicit, visible state over toggles whose state lives off screen. Leaving focus mode should never lose entered readings or photos (avoid slips that lose work).
- Tap-to-zoom photos should keep the marks and their numbers in the zoomed view, or they create a new split.

### Gaps
- No HCI study was found that quantifies split-attention cost on *small mobile screens* specifically, where "near" may require stacking image above text. The inference is that a stacked image-then-matching-list layout within one viewport keeps contiguity.

---

## 5. Interface noise: status chips, badges, counters, redundant labels; banner blindness, alert fatigue, over-signaling

### Takeaway
People learn to ignore anything that looks like an ad or a routine alert. Each additional repeated alert lowers the chance of acting on any of them (about 30% lower acceptance per extra reminder per encounter in one clinical study). Neural attention to repeated warnings drops sharply within days. Signaling helps only when used sparingly. A screen full of chips and badges therefore teaches users to ignore all of them, including the one that matters.

### Cited Findings
- Banner blindness: "users almost never look at anything that looks like an advertisement, whether or not it's actually an ad." It is a learned behavior triggered by placement, ad-like styling and proximity to ads, and it spreads to adjacent legitimate content. One user dismissed a whole right rail of helpful content because part of it was sponsored. — [NN/g, "Banner Blindness: Old and New Findings"](https://www.nngroup.com/articles/banner-blindness-old-and-new-findings/); [NN/g original eyetracking](https://www.nngroup.com/articles/banner-blindness-original-eyetracking/)
- Original banner-blindness study: Benway & Lane 1998. (not re-fetched this session) — [NN/g Alertbox 2007 (archived)](https://www.nngroup.com/alertbox/banner-blindness.html)
- Alert fatigue: in 112 primary-care clinicians, 2010–2013, the likelihood of accepting a reminder **dropped by 30% for each additional reminder per encounter**, particularly with repeated alerts. There was no simple decline over calendar time, and workload alone was not associated. The authors identify reducing within-patient repeats as the promising target. — [Ancker et al. 2017, BMC Med Inform Decis Mak 17:36](https://pmc.ncbi.nlm.nih.gov/articles/PMC5387195); [AHRQ PSNet summary](https://psnet.ahrq.gov/issue/effects-workload-work-complexity-and-repeated-alerts-alert-fatigue-clinical-decision-support)
- Habituation to warnings: fMRI showed attention-related neural response dropping with repetition of identical warnings. Polymorphic warnings (changing appearance) resisted habituation. Across a five-day workweek, attention dropped sharply with partial overnight recovery, and in a three-week field test adherence to standard warnings fell faster than to polymorphic ones. — [Anderson, Vance, Kirwan et al. 2016, JMIS "From Warning to Wallpaper" (BYU record)](https://scholarsarchive.byu.edu/facpub/1955); [Vance et al. 2018, MIS Quarterly 42(2)](https://misq.umn.edu/pub/skin/frontend/default/misq/pdf/V42I2/14124_RA_VanceJenkins.pdf); [Schneier summary](https://www.schneier.com/?p=6844)
- Signaling helps (d ≈ 0.70) but is bounded to cases where "visual and verbal signals are used sparingly." — [Mayer 2023](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf)
- Coherence: deleting extraneous material, d = 0.86; the penalty is biggest when the extraneous material is interesting. — [Mayer 2023](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf)
- NN/g: remove "redundant links, irrelevant images, and meaningless font styles"; visual clutter consumes capacity. — [Whitenton 2013](https://www.nngroup.com/articles/minimize-cognitive-load/)

### Inferences
- **Rule: one salient signal per item.** A due item gets one status treatment, either color or a word, not color plus chip plus counter plus icon. Every additional chip lowers the signal value of the rest (sparing-signal boundary, alert-fatigue mechanism).
- **No repeats within a context:** Ancker's effect was tied to *repeats within an encounter*. Don't show the same "due" or safety message on the list, the card, the sheet header and the step. Show it once, where it is acted on. This also supports the project rule that safety content lives inside the relevant step, not in banners.
- **Avoid ad-like styling** for important information: colored boxed banners at the top or edge of the screen are the shape users have learned to skip. Integrate critical step content (for example "chock the rear wheels") into the step's instruction text and photo.
- **Counters and badges** on navigation create persistent low-value alerts that habituate. Use them only for states that require action and clear when acted on.
- Redundant labels (vehicle name repeated in every card, "Step 3 of 8: Step 3") are coherence violations. Let layout carry context.

### Gaps
- No controlled study was found that directly measures the effect of the *number of status chips or badges* on task performance in consumer apps. The rules above are extrapolated from signaling, coherence, alert-fatigue and habituation research.

---

## 6. Measuring mental effort cheaply

### Takeaway
For a single-owner app, the cheapest valid instruments are the Single Ease Question after each task (7-point; average about 5.5; above about 6.3 is top 10%), time-on-task and error or assist counts, plus Raw TLX for a fuller workload profile on key journeys. SUS (average 68) or UMUX-Lite / UX-Lite (2 items, running about 3 points higher than SUS) work as an occasional whole-app check.

### Cited Findings
- **SEQ:** one 7-point question after each task ("Overall, how difficult or easy was the task to complete?"). MeasuringU's average is about **5.5** across 200+ tasks (updated May 2022 from 4.8), with a typical range of about 5.3–5.6 across ~400 tasks and 10,000 users. A score around 5.5 sits at roughly the 50th percentile, and **above about 6.3 is the top 10%**. — [MeasuringU, "The Evolution of the SEQ"](https://measuringu.com/evolution-of-seq); [MeasuringU SEQ article](https://measuringu.com/?p=140). Interpretation bands (4.5–5.2 below average; 5.6–6.4 above average) come from a secondary summary and are not verified on MeasuringU pages. — [Koji SEQ guide](https://www.koji.so/docs/single-ease-question-seq-guide)
- **SUS:** the average across 500 datasets is **68** (50th percentile). — [MeasuringU](https://measuringu.com/?p=495); [Bentley UX Center](https://www.bentley.edu/centers/user-experience-center/what-every-client-should-know-about-sus-scores)
- **UMUX-Lite / UX-Lite:** two items. Scores run about 3 points above concurrent SUS, and the 2025 reference median was 78.8. 2025 grade bands: 68–71.9 C, 72–74.9 C+, 75–77.9 B−, 78–81.9 B; 50–64.9 D; <50 F. — [MeasuringU, "Grading Scales for the UX-Lite"](https://measuringu.com/grading-scales-for-the-ux-lite)
- **NASA-TLX:** six subscales (mental, physical and temporal demand, performance, effort, frustration). Hart's 20-year retrospective calls it reasonably easy to use and reliably sensitive to experimental manipulations. — [Hart 2006, HFES "NASA-TLX: 20 Years Later"](https://humansystems.arc.nasa.gov/publications/HFES_2006_Paper.pdf). **Raw TLX** drops the 15 pairwise weighting comparisons and averages the subscales. Raw and weighted scores are often highly correlated, so many researchers use raw. One e-government study found "no major advantages" for weighting. Weighted and raw can diverge in specific cases. — [Wikipedia NASA-TLX](https://en.wikipedia.org/wiki/NASA-TLX); [Bezzina et al. 2017, U. Malta](https://um.edu.mt/library/oar/bitstream/123456789/105093/1/From%20aircraft%20to%20e%20government%20using%20NASA%20TLX%20to%20study%20the%20digital%20native%20s%20enrolment%20experience%20for%20a%20compulsory%20e%20service%202017.pdf); [arXiv 2509.24643, task load in visualization studies](https://arxiv.org/html/2509.24643v1)
- Original NASA-TLX: Hart & Staveland 1988, in *Human Mental Workload* (Advances in Psychology 52). (not re-fetched this session) — [doi 10.1016/S0166-4115(08)62386-9](https://doi.org/10.1016/S0166-4115(08)62386-9)
- MeasuringU recommends a small core set of UX metrics: task completion, time, ease (SEQ) and a perceived-usability questionnaire. — [MeasuringU, "Get Comfortable with Four UX Metrics"](https://measuringu.com/get-comfortable-with-four-ux-metrics/)
- Choice-overload measures (satisfaction/confidence, regret, deferral, switching) are reported as interchangeable outcome measures. Deferral ("I'll do it later" or abandoning) is a usable behavioral proxy for decision overload. — [Chernev et al. 2015 via Kellogg](https://www.kellogg.northwestern.edu/faculty/research/detail/2015/when-product-assortment-leads-to-choice-overload-a-conceptual)

### Inferences
- **Practical protocol for this app (n = 1 owner):** after each core journey (e.g., "record an oil change from the dashboard," "do a tire inspection guided"), ask the SEQ and log time-on-task, number of taps or backtracks, and any "where is X?" moments. Target an SEQ of 6 or more (above average), ideally 6.3 or more. Use Raw TLX (6 sliders, 0–100) only on the longest guided walkthroughs, to separate *physical* demand (the task) from *mental* demand and *frustration* (often the UI).
- The owner's "no harder than googling it" criterion can be operationalized as time-on-task and SEQ for the same question answered in the app vs a web search, for example "what oil and how much for the Camry?"
- With one user, scores are directional, not statistically comparable to benchmarks. Use them for before/after comparisons on the same task.

### Gaps
- No validated threshold was found for Raw TLX "acceptable" workload in consumer apps. TLX scores are relative, best for comparing designs, not absolute pass/fail.
- MeasuringU's SEQ percentile table was not opened directly. The 6.3 top-10% figure comes from search summaries of MeasuringU content.

---

## Consolidated design rules (derived, with evidence strength)

| Rule | Basis | Strength |
|---|---|---|
| Put labels and numbers on or next to the photo part; same number in the text; both in one viewport | Spatial contiguity d=0.82 (Mayer); g=0.63 (Schroeder & Cenkci); Ginns 2006 | Robust |
| Show specs at the point of use, not only in prep | Temporal contiguity d=1.31; recognition over recall | Robust (direction); magnitude lab-specific |
| Delete interesting-but-irrelevant content from steps (provenance, trivia, confidence) | Coherence d=0.86, largest for interesting extras | Robust |
| One highlight or ring per step; sparing chips and badges | Signaling d=0.70, bounded to sparing use | Robust, with boundary |
| One physical action per user-advanced step | Segmenting d=0.67 | Robust (small k) |
| Short "parts you'll touch" pre-view for first-timers, skippable | Pre-training d=0.78; no effect for high-knowledge learners | Moderate |
| Offer a compact unguided path once learned | Expertise reversal | Robust |
| Keep at most about 4 things to hold in mind across a screen change | Cowan ~4 chunks (3–5) | Robust (exact number debated) |
| At most two disclosure levels; one route to details | NN/g progressive disclosure | Practitioner consensus |
| Preselect recommended items and prefill known values; never default unknowns | Defaults d=0.68 | Robust |
| Recommended "do now" set; rest one tap away | Choice-overload moderators (Chernev) | Contested in general, plausible for complex, uncertain decisions |
| Don't repeat the same status or warning across surfaces | Alert fatigue (−30% per extra reminder per encounter); habituation | Moderate (clinical/security domains) |
| Avoid banner-shaped boxes for critical info; integrate into step text | Banner blindness | Robust (eyetracking) |
| Standard, familiar, low-complexity layouts | Tuch 2012 (50 ms); Reinecke 2013 | Robust for appeal; indirect for usability |
| Persistently show active vehicle, position and mode; never lose entries on mode exit | NN/g modes / mode slips | Practitioner consensus |
| Don't justify simplification with "decision fatigue" | Ego-depletion RRR d=0.04; hungry-judge critiques | Evidence weak, avoid the claim |
| Measure with SEQ (target 6 or more), time-on-task, errors; Raw TLX for long guides | MeasuringU benchmarks; Hart 2006 | Established instruments |
