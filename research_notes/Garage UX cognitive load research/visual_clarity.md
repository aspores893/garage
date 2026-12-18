# Visual clarity, information design and readability for a calm mobile UI

Scope: concrete, cited rules for hierarchy, density, typography, color, icons, copy, forms and annotated photos, applied to a phone-first maintenance app read at arm's length in a garage (MUI, light/dark). Notes on verification: items marked "(not fetched this session)" come from well-known standards the researcher could not load (JS-rendered pages). Treat them as needing a check before they are quoted as fact.

## 1. Visual hierarchy and scanning on mobile; Gestalt grouping vs cards

### Takeaway
People scan rather than read. The most efficient scanning pattern is the "layer-cake": the eye jumps between distinct headings, then reads only the section it needs. Cards help with mixed, browsable items that act as entry points. They hurt when people need to find, compare or rank items, which is what a due list, history and spec tables are for. Use plain vertical lists grouped by spacing and headings instead.

### Cited Findings
- NN/g eyetracking identifies four text-scanning patterns. The **F-pattern** is the least effective. It happens when there are no subheadings or bullets, so users fixate on line beginnings and the top of the page. The pattern was first reported in 2006 and still holds; one heatmap aggregated 47 people. — [NN/g, Text Scanning Patterns](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- **Spotted pattern:** users fixate on scattered words or chunks that stand out visually or match their goal. It is slightly more effective than F when keywords are made visually distinct and bulleted. — [NN/g](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- **Layer-cake pattern:** users read headings and subheadings, then the body under the one they need. NN/g calls it "by far the most effective way in which users can scan pages." Recommendation: use meaningful subheadings styled distinctly from body text. — [NN/g](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- **Commitment pattern:** full reading. It gives the best comprehension but takes the most time. Even motivated readers benefit from chunking, and "motivation does not justify walls of text." — [NN/g](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- NN/g's overall advice: chunk content into sections, use bulleted lists, write meaningful subheadings, put key information at the start of lines and near the top, and visually style keywords. — [NN/g](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- **Cards help** with heterogeneous items (dashboards, aggregation), browsing rather than searching, grouping related details into one chunk, and summaries that serve as a whole-card clickable entry point. — [NN/g, Cards: UI-Component Definition](https://www.nngroup.com/articles/cards-component/)
- **Cards hurt** in four cases. For specific searches, variable card sizes make scanning harder. For comparison, inconsistent layouts make looking back and forth harder. For ranking, card layouts downplay order. On space, they take more room, so fewer items fit and users rely more on short-term memory. Homogeneous content does not need card borders, shadows or backgrounds. — [NN/g, Cards](https://www.nngroup.com/articles/cards-component/)
- **Alternatives:** vertical lists put the same elements in predictable positions, which supports scanning, searching and comparison. Regular grids suit image-heavy content in one category. Rule: cards for varied, browsable content that needs summaries; lists when users search, scan, compare or need ranking. — [NN/g, Cards](https://www.nngroup.com/articles/cards-component/)
- Proximity grouping in forms: "Labels should be close to the fields they describe." Avoid ambiguous spacing where a label is equidistant from two fields. Split a form covering two topics into separate, headed groups. This shows spacing and headings doing grouping work without boxes. — [NN/g, Web Form Design Guidelines](https://www.nngroup.com/articles/web-form-design/)

### Inferences
- The due-maintenance overview, history and planner are lists of homogeneous items that users scan, compare and rank by urgency, which NN/g names as poor fits for cards. Render them as a single vertical list with a consistent row anatomy (name left, one status or date right) and section headings ("Due now", "Coming up"). Grouping then comes from spacing and headings, not borders.
- Reserve a contained surface for the single primary next action, or for a genuinely different object such as the vehicle header or an active walkthrough step. If everything is a card, nothing stands out.
- Put the distinguishing word first in each row: "Oil and filter", not "Change engine oil and filter". This serves the spotted and F patterns, where people read only the first words.
- Use a strong, distinct heading style and fewer headings. Remove headings that repeat the page title or vehicle name, because redundant headings dilute the layer-cake cue.

### Gaps
- I did not find a free, primary NN/g article quantifying Gestalt proximity or common region against cards for mobile. The common-region and proximity principles are textbook Gestalt but are not cited here from a fetched source.
- NN/g's mobile-specific eyetracking ("layer-cake on mobile", the "zigzag" pattern on image grids) was mentioned only in passing in the fetched article.

## 2. Density vs whitespace; visual clutter and content-to-chrome

### Takeaway
Visual complexity is judged within about 50 ms and lowers perceived appeal even when a design is familiar. Low complexity combined with a conventional layout gives the best first impression. Reduce chrome (borders, chips, counters, extra headings) before you reduce content.

### Cited Findings
- Tuch et al. (2012, *International Journal of Human-Computer Studies* 70:794-811) showed 119 website screenshots at 50/500/1000 ms, and in a second study at 17/33/50 ms. Visual complexity and prototypicality both affected aesthetic ratings within the first 50 ms. Low complexity combined with high prototypicality was rated most appealing. — [Google Research, publication page](https://research.google/pubs/the-role-of-visual-complexity-and-prototypicality-regarding-first-impression-of-websites-working-towards-understanding-aesthetic-judgments/); [PDF](https://research.google.com/pubs/archive/38315.pdf)
- The study team's summary: "if the visual complexity of a website is high, users perceive it as less beautiful, even if the design is familiar." — [Google Research Blog, "Users love simple and familiar designs" (2012)](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/)
- Reinecke et al. (2013) found colorfulness plays a role but is "not nearly as important as the overall visual complexity." — [Reinecke et al., CHI 2013 (PDF)](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf) (from search summary, not read in full)
- Cards take more space, so fewer items fit on screen and users lean more on short-term memory. Density therefore trades against chrome, not just against whitespace. — [NN/g, Cards](https://www.nngroup.com/articles/cards-component/)
- Forms that followed usability guidelines, including fewer fields, single column and clear grouping, had about 78% error-free first submissions against about 42% for forms that broke them, and took less time (Seckler et al., CHI 2014). — [NN/g, Web Form Design](https://www.nngroup.com/articles/web-form-design/)

### Inferences
- Count elements per screen as a clutter budget. Each chip, counter, divider, icon and heading costs attention. Aim for one status signal per row and one primary button per screen.
- Prototypicality matters: use standard MUI or Material patterns (top app bar, list, bottom navigation or tabs, one FAB or primary button) rather than inventing layouts. Familiar layouts read faster.
- Whitespace from consistent vertical rhythm (for example 8-pt multiples) replaces dividers. Spacing between groups should be visibly larger than spacing within a group.

### Gaps
- Material 3 and Apple HIG spacing pages are JS-rendered and could not be fetched. Known values (not fetched this session): Material uses an 8dp grid (4dp for small elements) and a 48dp minimum touch target; Apple uses a 44x44pt minimum hit target.
- NN/g's article on "visual clutter" and its content-to-chrome ratio was not retrieved, so no direct quote is available.
- I found no rigorous study that sets an optimal mobile information density in items per screen.

## 3. Typography for glanceability (arm's length, numbers, zoom)

### Takeaway
Use a 16-17 px minimum for body text and larger for anything read at arm's length. Make the step instruction and key numbers large and heavy. Keep lines at 45-90 characters. Never use light weights for small text. The layout must survive 200% text zoom and 320 px reflow.

### Cited Findings
- Line length: an average of 45-90 characters including spaces, or "between two and three alphabets" per line. "Shorter lines are more comfortable to read than longer lines" because the eye travels less from line end to the next line start. — [Butterick's Practical Typography, Line length](https://practicaltypography.com/line-length.html)
- WCAG 2.2 SC 1.4.4 Resize Text (AA): text must resize to 200 percent "without loss of content or functionality." — [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- WCAG 2.2 SC 1.4.10 Reflow (AA): no two-dimensional scrolling at a width equivalent to 320 CSS pixels, except content that needs a two-dimensional layout for meaning. — [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- WCAG 2.2 SC 1.4.12 Text Spacing (AA): content must survive line-height 1.5x, paragraph spacing 2x, letter spacing 0.12x and word spacing 0.16x the font size. — [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- WCAG "large-scale" text is at least 18 pt, or 14 pt bold (about 24 px, or 18.66 px bold), and qualifies for the lower 3:1 contrast threshold. — [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- (Not fetched this session; the page is JS-rendered.) Apple HIG: the iOS default Body text style is 17 pt and the smallest style (Caption 2) is 11 pt. Apple advises Dynamic Type text styles rather than fixed sizes, and avoiding Ultralight, Thin and Light weights at small sizes. — [Apple HIG, Typography](https://developer.apple.com/design/human-interface-guidelines/typography)
- (Not fetched this session.) Material 3 type scale: Body Large 16/24, Body Medium 14/20, Title Large 22/28, Headline Small 24/32, Label Large 14/20 weight 500. — [Material 3 type scale tokens](https://m3.material.io/styles/typography/type-scale-tokens)

### Inferences
- For the garage, read at arm's length: use about 17-18 px for body and step text, and 20-24 px semibold for the current step instruction. Show key numbers (torque, quantity, measurement) at 24 px or more in a heavier weight, with units in a lighter or smaller style next to them. Large numbers also meet the "large-scale" contrast threshold.
- Use tabular (monospaced) figures (`font-variant-numeric: tabular-nums`) in lists of readings, odometer values, dates and tread depths, so digits align in columns and changes stand out. Roboto supports this OpenType feature.
- Limit the type system to three or four sizes and two weights. Weight and size contrast between the heading, the primary value and secondary text should be obvious, not subtle (for example 600 against 400, not 500 against 400).
- Size text with rem units so browser zoom and OS text-size settings scale it, and test at 200%.

### Gaps
- I found no research-backed minimum font size for a given viewing distance (arm's length, about 50-70 cm) on phones within the tool budget. The sizes above are inferences.
- I did not retrieve a primary source on tabular figures; the recommendation is standard typographic practice.

## 4. Color: semantic restraint, not relying on color, contrast, dark mode

### Takeaway
Color may support meaning but must never carry it alone (WCAG 1.4.1, Level A). Meet WCAG 2.x contrast: 4.5:1 for text, 3:1 for large text and UI components. APCA is not a standard and is not in WCAG 3 as of April 2026. Use one accent color plus a small set of status colors, applied sparingly so they keep their signal.

### Cited Findings
- SC 1.4.1 Use of Color (Level A): information conveyed by color must also be available in another visual form. Color coding is fine when paired with another cue. Sufficient techniques: G14 (also state the information in text), G182 (extra visual cues when text color differences carry meaning) and G111 (color plus pattern). Failures: F13 (color-only charts, or instructions that only name colors) and F81 (required or error fields marked only by color). — [W3C, Understanding SC 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
- SC 1.4.3 Contrast (Minimum) (AA): 4.5:1 for text and 3:1 for large-scale text. SC 1.4.6 (AAA): 7:1 and 4.5:1. SC 1.4.11 Non-text Contrast (AA): 3:1 for UI components and graphical objects against adjacent colors. — [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- NN/g form errors should be "signaled through a variety of cues, not solely through color." — [NN/g, Web Form Design](https://www.nngroup.com/articles/web-form-design/)
- APCA status: the April 2026 WCAG 3 Editor's Draft says "the contrast algorithm used in WCAG 3 is yet to be determined." APCA was marked for removal in early 2023 and dropped from the July 2023 draft. Its creator says "no one should be calling it 'WCAG 3'" and that nobody should drop WCAG 2 conformance on the strength of a draft. Advice: keep meeting WCAG 2.x, and if you use APCA, choose colors that also pass WCAG 2. — [Adrian Roselli, "WCAG3 Contrast as of April 2026"](https://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html); [W3C WCAG 3 draft](https://w3.org/tr/wcag3)
- Reinecke et al. (2013): colorfulness affects perceived appeal, but less than overall visual complexity does. — [Reinecke et al. 2013 (PDF)](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf)

### Inferences
- Status color budget: neutral by default. Use one warning or error hue only for "Due now" or "Overdue" and for measured values out of limit. Do not color items that are fine, because the absence of color already means "OK". If every row has a colored chip, color stops carrying information.
- Always pair status color with a word ("Due", "Overdue") or a position (a "Due now" section). A colored dot alone fails 1.4.1.
- Dark mode: check contrast for every token in both themes, including status colors on dark surfaces. Saturated reds and greens that pass on white often fail or vibrate on near-black. Prefer desaturated, lighter tints of status colors in dark mode (Material's tonal palettes do this), and avoid pure #000 against pure #FFF body text.
- Photo marks (rings, numbers) need 3:1 non-text contrast against the photo. Use a light ring with a dark outline, or the reverse, so the mark reads on both light and dark parts of the image.

### Gaps
- I retrieved no primary research on dark-mode legibility; the dark-mode advice is drawn from platform conventions and is not verified this session.
- I found no study on how many status colors users can reliably tell apart in UI.

## 5. Icons: labeled vs unlabeled; hamburger and kebab discoverability

### Takeaway
Only a few icons (home, search, print) are universally understood. Pair every icon with a visible text label. Hidden navigation measurably reduces discoverability and slows tasks. On mobile, show four or fewer top-level destinations as visible links or tabs.

### Cited Findings
- "Due to the absence of a standard usage for most icons, text labels are necessary to communicate the meaning and reduce ambiguity." "Icon labels should be visible at all times." Hover-only labels fail on touch. — [NN/g, Icon Usability](https://www.nngroup.com/articles/icon-usability/)
- Universal icons are few: home, print and search. Hearts and stars mean different things on different sites. An obscure clock icon for history drew no clicks: "Obscure icon = wasted feature." — [NN/g, Icon Usability](https://www.nngroup.com/articles/icon-usability/)
- Five-second rule: if choosing an icon for a concept takes more than five seconds, "it is unlikely that an icon can effectively communicate that meaning." Quoting Tognazzini: "a word is worth a thousand pictures." — [NN/g, Icon Usability](https://www.nngroup.com/articles/icon-usability/)
- Hidden navigation study (179 participants, 6 live sites). Hidden navigation reduced content discoverability by more than 20% on both mobile and desktop. On mobile it was used in 57% of cases against 86% for combo navigation, and was 15% slower than combo. Rated difficulty was 2.6 for hidden, 2.3 for combo and 2.1 for visible (21% harder than visible). — [NN/g, Hamburger Menus and Hidden Navigation](https://www.nngroup.com/articles/hamburger-menus/)
- Recommendation: on mobile, show four or fewer top-level links visibly. With more than four, hiding some is an acceptable tradeoff, supported by in-page links to important content. — [NN/g, Hamburger Menus](https://www.nngroup.com/articles/hamburger-menus/)

### Inferences
- Bottom navigation or tabs with icon plus label for at most four destinations (for example Today/Plan, History, Inventory, Library). No hamburger.
- Kebab (⋮) menus hide actions. Use them only for rare, secondary actions (edit, delete, export), never for the next step or for photo and notes actions, which the product treats as core payoff.
- Status icons, such as wrench or warning glyphs, need a word next to them. Do not invent icons for "Minder code", "conditional" or "provenance"; use words.

### Gaps
- No free source located on kebab or overflow menu discoverability specifically. The inference extends the hidden-navigation findings.

## 6. UX writing to cut decoding (plain language, front-loading, labels, procedures)

### Takeaway
Write for a reading age of about 9. Keep sentences short (GOV.UK caps them at 25 words; ASD-STE100 caps procedural sentences at 20). Front-load the key word. Label buttons with verb plus object. In procedures, use one imperative instruction per sentence and per step, and chunk long procedures.

### Cited Findings
- GOV.UK guidance targets a 9-year-old reading age. — [GOV.UK, Clear language](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-language/) (from search summary; page not read in full)
- GOV.UK's 25-word sentence limit comes from a 2014 Inside GOV.UK post, now flagged as possibly out of date. Long sentences were counted as errors in spot checks. — [Inside GOV.UK, "Sentence length: why 25 words is our limit" (2014)](https://insidegovuk.blog.gov.uk/2014/08/04/sentence-length-why-25-words-is-our-limit/). Other UK public-sector guides set lower averages: 15-20 words (Somerset) and 20 or fewer (Wales). — [Somerset playbook](https://playbook.somerset.gov.uk/digital-inclusion-and-accessibility/creating-accessible-documents/document-language-and-reading-age); [GOV.WALES](https://www.gov.wales/introduction-writing-govwales)
- Front-load each call to action with a verb. — [ONS Service Manual, Plain language](https://service-manual.ons.gov.uk/content/writing-for-users/plain-language) (from search summary)
- Put key information at the start of lines and use meaningful subheadings, because users fixate on line beginnings (F and spotted patterns). — [NN/g, Text Scanning Patterns](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- ASD-STE100 Simplified Technical English (Issue 9, January 2025, now an international standard) separates procedural writing from descriptive writing. Procedural text uses the imperative ("Install the pump."). Secondary summaries give a 20-word maximum for procedural sentences, 25 for descriptive, one instruction per sentence and active voice. — [Wikipedia, Simplified Technical English](https://en.wikipedia.org/wiki/Simplified_Technical_English); [ASD-STE100 FAQ](https://asd-ste100.org/STE_faq.html) (exact limits not verified against the official text this session)
- State format requirements up front, such as units and formats, before validation fails. — [NN/g, Web Form Design](https://www.nngroup.com/articles/web-form-design/)
- Explicit instructions matter more than presentation mode. An older study comparing text-only, picture-only and mixed procedural instructions found that "the explicitness of the instruction seemed the most important key to differences." — reported in a search summary of procedural-instruction literature; primary paper not identified ([search context: DTIC report](https://apps.dtic.mil/sti/pdfs/ADA139746.pdf)). Treat as weak.

### Inferences
- Step anatomy: one imperative sentence that leads with the verb and names the part ("Remove the drain plug with a 14 mm socket."), followed by the key value and the photo. Put cautions inside the step as one short sentence, before the action they apply to.
- Button labels: verb plus object ("Record oil change", "Start walkthrough", "Add photo"). Avoid "Continue", "Submit" and "OK" where a specific verb fits.
- Numbers: use numerals always, with units attached and consistent ("45 N·m (33 lbf·ft)", "4.4 qt"). Show dates and mileage in one consistent format and drop redundant precision.
- Remove words the layout already says: vehicle names in headings under a vehicle header, "Step 3 of 8" plus a progress bar plus "Next step" text. Choose one of each.

### Gaps
- Could not fetch the GOV.UK clear-language page body, the Microsoft or Google style guides, or Mailchimp's guide within budget. Their specific button-label and microcopy rules are not quoted here.
- No primary evidence retrieved on optimal microcopy length.

## 7. Forms: single column, labels, few fields, defaults, segmented controls vs dropdowns

### Takeaway
Use a single column with labels above or adjacent, as few fields as possible (one or two optional at most), no placeholder-as-label, and inputs sized to the expected value. Use radio buttons or segmented controls instead of dropdowns for two or three options. Guideline-compliant forms nearly halve first-try errors.

### Cited Findings
- Keep forms short. Remove fields that can be derived elsewhere or collected later. "Limit the form to only 1 or 2 optional fields, and clearly label them as optional." — [NN/g, Web Form Design Guidelines](https://www.nngroup.com/articles/web-form-design/)
- Single column: "Multiple columns interrupt the vertical momentum of moving down the form." Short related fields may share a row. — [NN/g](https://www.nngroup.com/articles/web-form-design/)
- "Placeholder text causes many usability problems, and is best avoided." — [NN/g](https://www.nngroup.com/articles/web-form-design/)
- Use radio buttons instead of dropdowns for 2-3 options. "Text fields should be about the same size as the expected input." List the most common values first. — [NN/g](https://www.nngroup.com/articles/web-form-design/)
- Avoid Reset and Clear buttons. Cancel should have "significantly less visual prominence than the Submit button." Preserve input when showing errors. — [NN/g](https://www.nngroup.com/articles/web-form-design/)
- Evidence: about 78% error-free first submissions with guideline-compliant forms against about 42% without (Seckler et al., CHI 2014), plus shorter completion time. — [NN/g](https://www.nngroup.com/articles/web-form-design/)
- Dropdowns: avoid them where typing is faster or the data is highly familiar. Avoid interdependent menus ("Users get very confused when options come and go"). Very long dropdowns "make it impossible for users to see all their choices in one glance." Keep the label visible while the menu is open. — [NN/g, Drop-Down Menus](https://www.nngroup.com/articles/drop-down-menus/)

### Inferences
- Replace dense dropdown grids (for example per-corner tire condition selects) with visible segmented controls or tappable chips for 2-5 options. For per-position entry, tap a spatial diagram (the wheel map) and then pick, rather than using a grid of selects.
- Default to known values (today's date, last odometer plus nothing invented, the saved configuration). Collapse optional fields such as notes, cost and shop name behind one "Add details" control.
- Use `inputmode="decimal"` for measurements and `inputmode="numeric"` for odometer, and show the unit as a fixed suffix in the field rather than as a separate select.
- Make touch targets at least 48 px (Material) or 44 pt (Apple); WCAG 2.2 SC 2.5.8 sets a 24x24 CSS px AA floor (not fetched this session; [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)). Gloved or dirty hands in a garage argue for the larger value.

### Gaps
- Baymard's free form articles (inline validation, field counts) were not retrieved within the tool budget.
- No NN/g source was fetched on segmented controls specifically. The recommendation extends the radio-instead-of-dropdown guideline.

## 8. Image-centric instructions: annotations, highlight rings, numbered callouts, cropping

### Takeaway
Signaling (cues that direct attention to the relevant part of a picture or link text to picture) has a consistent small-to-moderate positive effect on learning, strongest for novices. Rings, numbered marks matched to text, and tight crops are signaling devices. Explicit wording still matters as much as the picture.

### Cited Findings
- Richter, Scheiter and Eitel (2016) meta-analysis of text-picture signaling: a small-to-medium positive effect (r = 0.17, 95% CI [.11, .22]) favoring signaled material, especially for learners with low prior knowledge. — [PsychArchives, data and code for the meta-analysis](https://psycharchives.org/handle/20.500.12034/2019) (effect size from search summary)
- Alpizar, Adesope and Wong (2020) meta-analysis: signaling associated with higher learning outcomes (d = .38). — [WSU repository record](https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/A-meta-analysis-of-signaling-principle-in/99900601052901842) (from search summary)
- Schneider et al. (2018, *Educational Research Review* 23) meta-analysis: reported g ≈ 0.53 for retention and 0.33 for transfer across about 103 studies. These figures come from a secondary summary and need verification. — [ACU Inspire summary](https://inspire.acu.edu.au/articles/signalling)
- A 2020-2021 eye-tracking study found that signaling reliably shifted attention to the picture even when comprehension did not change. Signaling guides attention more consistently than it raises comprehension scores. — [Frontiers in Psychology (2020)](https://www.frontiersin.org/articles/10.3389/fpsyg.2020.592509) (from search summary)
- Mayer's signaling principle: people learn better when cues highlight the organization of essential material. It is one of the principles for reducing extraneous processing. — [Cambridge Handbook of Multimedia Learning, chapter](https://cambridge.org/core/books/cambridge-handbook-of-multimedia-learning/principles-for-reducing-extraneous-processing-in-multimedia-learning/F29A19FCD34C542806F736E0661C05F5)

### Inferences
- Each step's photo should be cropped to the working area, ring the one part the instruction names, and use numbered marks only when the text refers to those numbers in the same step, in the same order. This is spatial and semantic contiguity: the label sits on the image, and the number matches the sentence.
- Signaling helps novices most, which fits a beginner owner. Keep marks few (one to three) so the cue itself does not become clutter.
- Put the photo above the instruction and the key spec directly under it, so one glance gets picture, action and value. Tap-to-zoom handles detail without a second screen.
- Explicit instruction text remains necessary. A ringed photo does not replace naming the part, the tool and the check.

### Gaps
- I found no direct experimental study of numbered callouts or highlight rings on photographs (as opposed to diagrams or animations) for hands-on mechanical procedures. Evidence is extrapolated from multimedia-learning signaling meta-analyses.
- The primary Schneider et al. (2018) and Richter et al. (2016) papers were not read; the effect sizes come from secondary summaries and should be verified before they are quoted.
