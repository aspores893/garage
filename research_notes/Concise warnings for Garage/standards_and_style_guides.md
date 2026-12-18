# Standards and style guides for warnings embedded in step-by-step instructions

Scope note: the primary texts of ANSI Z535.6-2023, IEC/IEEE 82079-1:2019, ISO 3864-2 and S1000D are paywalled or were not retrievable, so findings for them come from secondary summaries and are marked **[secondary]**. The rules quoted verbatim from MIL-DTL-87268, DOE-STD-1029-92, the Google developer style guide and the Microsoft Windows UX guidelines are primary text. ASD-STE100 rule wording comes from a term-checker vendor's rule list and from Wikipedia, both **[secondary]**. The official free PDF was not fetched.

## 1. ANSI Z535.6 (product safety information in manuals and instructions): types of safety messages, required content, signal words, placement

### Takeaway
Z535.6 (current edition 2023) separates grouped, section and embedded safety messages. An embedded message is the right type for a single checklist line: it belongs to one step or sentence and sits inside the procedure flow. Each message names the hazard, the consequence and the avoidance, with a signal word that matches the severity. The public sources state no length limit. They do stress simple, concise language.

### Cited Findings
- The current edition is ANSI Z535.6-2023, "Product Safety Information in Product Manuals, Instructions, and Other Collateral Materials." It made minor clarifications and added a definition of "risk". **[secondary]** — [ANSI Blog](https://blog.ansi.org/ansi/ansi-z535-6-2023-product-safety-information/) (search snippet; the page returned 403 when fetched)
- Message types, quoted from Clarion's summary: "Supplemental Directives: Messages that provide context or additional information about other safety messages." "Grouped Safety Messages: These are collected and presented in a dedicated safety information section of the document." "Section Safety Messages: Messages relevant to entire sections, subsections, or specific procedures within the manual." "Embedded Safety Messages: Messages that apply to a particular step or instruction within a section or procedure." **[secondary]** — [Clarion Safety Systems](https://clarionsafety.com/safety-resources/machinery/understanding-ansi-z535-6-a-guide-to-safety-information-in-product-manuals-and-materials)
- A search summary gives the standard's definition of embedded messages: "Safety messages that apply to a specific part of a section, a paragraph, a particular procedure or part of a procedure, a particular sentence, etc." In the format table, embedded messages are "integrated with the non-safety information to which they apply." **[secondary]** — [SlideShare Z535.6-2011 overview](https://de.slideshare.net/ericfshaver/ansi-z53562011-overview); [In Compliance Magazine](https://incompliancemag.com/ansi-z535-6-manuals-in-focus/) (search snippets; the full page did not render)
- Required content: the signal word "indicates the severity of the potential hazard". The hazard should be described "clearly … avoiding technical jargon". The message should "outline the potential consequences of failing to follow the safety instructions". Avoidance measures "should be specific, actionable, and easy to follow". **[secondary]** — [Clarion](https://clarionsafety.com/safety-resources/machinery/understanding-ansi-z535-6-a-guide-to-safety-information-in-product-manuals-and-materials)
- Signal words: "DANGER (indicates high risk of severe injury or death), WARNING (indicates risk of serious injury), CAUTION (indicates risk of minor or moderate injury), and NOTICE (indicates potential for property damage." **[secondary]** — [Clarion](https://clarionsafety.com/safety-resources/machinery/understanding-ansi-z535-6-a-guide-to-safety-information-in-product-manuals-and-materials)
- Conciseness: "Simple and concise language is crucial for user understanding." **[secondary]** — [Clarion](https://clarionsafety.com/safety-resources/machinery/understanding-ansi-z535-6-a-guide-to-safety-information-in-product-manuals-and-materials)
- Practical implementation in a manufacturer manual (SEW-Eurodrive), following the German/ISO-style SAFE pattern: "SIGNAL WORD! Type and source of danger. Possible consequence(s) if disregarded. Measure(s) to prevent danger." The embedded warning sits directly in the instructions, just before the dangerous step. — [SEW-Eurodrive "Structure of embedded warnings"](https://download.sew-eurodrive.com/download/html/33351589/en-US/2305174923.html)

### Inferences
- Each line warning in Garage is a Z535.6 "embedded safety message". Hazards that cover the whole job, such as hybrid power state for the entire job, map to "section" messages. That points to stating them once at job level, not on every line.
- In two sentences, the SEW one-liner order (hazard and source, then consequence, then avoidance) can compress to "[Hazard + source]: [consequence]. [Avoidance command]." or the reverse, command first (see the STE section).
- NOTICE (property damage) is a separate level from WARNING and CAUTION. Many car-maintenance warnings protect parts, such as cross-threading a drain plug or overtightening, not people. Under Z535 logic they are NOTICE-level and should not look like injury warnings.

### Gaps
- The exact Z535.6-2023 clause text on embedded message format was not retrieved: whether a signal word alone, without the safety alert symbol panel, is permitted inline, and any explicit "before the step" rule. The standard is sold through the ANSI webstore.
- No source gave a word or sentence limit from Z535.6.
- ISO 3864-2 (label content elements and ordering) was not reached. No source for its element order was found.

## 2. IEC/IEEE 82079-1:2019 (preparation of information for use)

### Takeaway
82079-1:2019 is the governing international standard for instructions for use and was adopted in Europe as EN IEC/IEEE 82079-1:2020. Only its structure could be confirmed. The 2012 edition had separate clauses for "safety notes" and "warning messages". The 2019 wording on embedded warnings was not retrievable.

### Cited Findings
- IEC/IEEE 82079-1:2019 "provides general principles and detailed requirements for the design and formulation of all types of instructions for use". It replaced the 2012 first edition as a technical revision. **[secondary, catalog]** — [iTeh Standards (IEC)](https://standards.iteh.ai/catalog/standards/iec/2bf2e080-f654-467d-8c4f-e3ed0764341d/iec-ieee-82079-1-2019)
- The 2012 edition's structure included 5.5 Safety-related information, with 5.5.1 General, 5.5.2 Safety notes and 5.5.3 Warning messages. **[secondary, catalog]** — [iTeh 82079-1:2012](https://standards.iteh.ai/catalog/standards/iso/912ff5e1-2db6-4c14-9faf-3975690e3a5c/iec-82079-1-2012)
- tekom publishes an implementation guide, *Safety Notes and Warning Messages* (Heuer/James), covering the 2019/2020 edition. Per the publisher, the new edition "specifies these rules in still more detail". **[secondary]** — [tekom](https://www.tekom.de/services-unsere-angebote/publikationen/fachbuecher/detail/safefy-notes-and-warning-messages); [Schweitzer listing](https://www.schweitzer-online.de/en/buch/Heuer-James/Safety-Notes-Warning-Messages/9783963931321/A71934311/)

### Inferences
- The SEW-Eurodrive format (section 1) is typical of European manuals written to 82079-1 and ISO 3864-2. It is the best publicly visible proxy for how 82079-1 practice structures an embedded warning: signal word, hazard type and source, consequence, avoidance, placed before the step.

### Gaps
- The exact 2019 clauses on embedded warnings, conciseness and placement were not obtained. The standard is paywalled, and the free preview was not fetched. Do not cite clause numbers for the 2019 edition from these notes.

## 3. ASD-STE100 Simplified Technical English (Issue 9, January 2025)

### Takeaway
STE gives the most concrete, quotable writing rules. A procedural sentence has at most 20 words and gives one instruction. Use the imperative and the active voice. Section 7 safety instructions use a word for the risk level (7.1), start with a clear and accurate command or condition (7.2), and explain the risk or possible result (7.3). Notes give information, not instructions (5.5).

### Cited Findings
- Issue 9 is dated January 2025 and is the first edition published as an international standard. ASD says it adds no new rules but revises the wording of 31 of the 53 rules. **[secondary]** — [ASD news](https://asd-europe.org/news-media/news-events/news/simplified-technical-english-asd-ste100-issue-9); [tcworld](https://www.tcworld.info/e-magazine/column/asd-ste100-issue-9-setting-a-standard-for-technical-documentation)
- Rule 7.1: "Use an applicable word to identify the level of risk." WARNING and CAUTION are examples, and other words are allowed. Rule 7.2: "Start a safety instruction with a clear and accurate command or condition." Rule 7.3: "Give an explanation to show the risk or possible result." **[secondary: term-checker vendor's Issue 9 rule list]** — [simplified-english.co.uk rules-ste9](https://simplified-english.co.uk/rules-ste9.html)
- Older wording (an earlier-issue presentation): "Start a warning or a caution with a simple and clear command." Issue 9 adds "accurate" and allows a "condition" as well as a command. **[secondary]** — [LTAC 2011 presentation](https://fr.slideshare.net/kvashee/ltac-2011-orlando-chiarello) (search snippet)
- Sentence length: "Write short sentences: no more than 20 words in instructions (procedures) and 25 words in descriptive texts." Also "Write one instruction per sentence." **[secondary]** — [Wikipedia: Simplified Technical English](https://en.wikipedia.org/wiki/Simplified_Technical_English)
- Rule 5.3: "Write instructions in the imperative (command) form." Rule 5.2: one instruction per sentence unless the actions occur at the same time. Rule 3.6: use the active voice. Rule 5.4: separate a descriptive statement from a command with a comma. Rule 5.5: notes give information, not instructions. Word counting: hyphenated words count as one word (8.7), and text in parentheses counts as one word (8.5). **[secondary]** — [simplified-english.co.uk rules-ste9](https://simplified-english.co.uk/rules-ste9.html)
- Pronouns: STE has a grammar entry "How to use pronouns" (GR-3) and a separate entry on "this" (GR-4). Rule 4.5 calls for an article or demonstrative adjective before a noun. The vendor rule list found no rule specific to "it". **[secondary]** — [simplified-english.co.uk rules-ste9](https://simplified-english.co.uk/rules-ste9.html)
- The STE FAQ says STE lets you write safety instructions (WARNINGS and CAUTIONS) without difficulty. In some companies, legal departments control their content. **[secondary snippet]** — [ASD-STE100 FAQ](https://www.asd-ste100.org/STE_faq.html)

### Inferences
- Under STE, a Garage line warning is one or two sentences. The first sentence is the command or condition ("Support the car on stands before you go under it."). The second gives the risk ("The jack can drop."). Each sentence stays under 20 words.
- Rule 4.5, applied to warnings, means "the jack", "the drain plug" or "the exhaust", never a bare "it" whose referent is in another line. The ban on "it" is an inference, not a quoted rule.

### Gaps
- The verbatim Issue 9 text of rules 7.1–7.3, the official examples, and GR-3 on pronouns were not read. The free PDF is available on registration from asd-ste100.org.

## 4. S1000D, ATA iSpec 2200 and military/DOE procedure standards: definitions, placement, no steps inside warnings, one hazard per warning

### Takeaway
Primary US military and DOE procedure standards agree on four rules. Put a warning or caution immediately before the step it applies to. Keep procedural steps out of it, except hazard-avoidance actions. Write it simply and without exaggeration. Keep it to one topic, and put warnings ahead of cautions. They disagree on whether the warning is a command (STE, MIL) or a statement (DOE). The S1000D text was not retrieved directly.

### Cited Findings
- MIL-DTL-87268 3.2.2.4(a): "Warnings and cautions shall be directly associated with and precede in logical sequence the text or procedural step to which they apply." 3.2.2.4(b): "in the case of a procedural step, a note shall not follow the procedural step to which it applies." — [MIL-DTL-87268 (emilspec)](https://technicalmanualspecsstandards.emilspec.com/MIL-DTL-87268/page6.html)
- MIL-DTL-87268 3.2.2.2: "Warnings and cautions shall not contain procedural steps other than those dealing with hazard avoidance or correction." "The textual information contained in warnings and cautions shall be presented in a simple, straightforward, and non-exaggerated manner." "The content shall contain all necessary information needed to reduce or alleviate the hazard without reference to additional information." — [MIL-DTL-87268](https://technicalmanualspecsstandards.emilspec.com/MIL-DTL-87268/page6.html)
- MIL-DTL-87268 3.2.2.2 content order: "a. The specific nature of the hazard. b. The steps to be taken to avoid or minimize the hazard. c. The location of the source of the hazard. d. The consequences of failing to heed the warning or caution, unless obvious." — [MIL-DTL-87268](https://technicalmanualspecsstandards.emilspec.com/MIL-DTL-87268/page6.html)
- MIL-DTL-87268 3.2.2.3: "Notes shall be used to supply needed information that is not a step in the procedure." "Required tolerances and clearances shall not be given as notes, but shall be included in the procedural steps." "Information presented in notes shall be limited to necessary specifics." — [MIL-DTL-87268](https://technicalmanualspecsstandards.emilspec.com/MIL-DTL-87268/page6.html)
- MIL-DTL-87268 3.2.3 on combining: "When it is possible for one type of danger to come from any of several sources or one type of danger to require more than one remedial action, the danger may be referred to once in a single combined warning." — [MIL-DTL-87268](https://technicalmanualspecsstandards.emilspec.com/MIL-DTL-87268/page6.html)
- MIL-DTL-23618H(AS): warnings, cautions and notes must not contain procedural steps or direct maintenance instructions. Notes may sometimes follow the text they apply to. **[secondary: search summary]** — [MIL-DTL-23618 (emilspec)](https://technicalmanualspecsstandards.emilspec.com/MIL-DTL-23618/page10.html)
- DOE-STD-1029-92 §4.10: "Warnings alert users to potential hazards to personnel." "Cautions alert users to potential hazards to products or equipment." "Notes call attention to important supplemental information." Warnings and cautions must "appear immediately before and on the same page as the action step(s) to which they apply." — [DOE-STD-1029 §4.10 (tpub mirror)](https://nuclearpowerradiation.tpub.com/s1029cn/Action-Steps-With-Warnings-Cautions-And-Notes-66.htm)
- DOE-STD-1029-92 rules: "Do not include action steps in warnings and cautions." "Write warnings and cautions as short, concise statements." "Write warnings and cautions as statements rather than as commands to distinguish them from action steps." "Include only one topic in each warning or caution." "Place warnings ahead of cautions whenever more than one type is used at the same point in a procedure." "Avoid overusing warnings and cautions." "Do not use all capital letters to distinguish warnings and cautions because they are hard for users to read." Hazards present throughout the whole procedure go in the precautions section and are repeated as separate warnings at specific steps. — [DOE-STD-1029 (tpub mirror)](https://nuclearpowerradiation.tpub.com/s1029cn/Numbered-Cautions-67.htm)
- S1000D: a vendor blog reports that warnings must be the first item within a step or paragraph. Revision 4.1.C (12 May 2020) restored the warning and caution CIR info codes. **[secondary]** — [Docuneering](https://www.docuneering.com/news/2025/s1000d-complexity-in-a-nutshell/); [Wikipedia S1000D](https://www.wikipedia.org/wiki/S1000D)
- **Conflict.** DOE-STD-1029 says to write warnings "as statements rather than as commands". STE rule 7.2 says to start with "a clear and accurate command or condition", and MIL-DTL-87268 allows avoidance steps inside warnings. — sources as above

### Inferences
- For Garage, putting the warning "before the step" means the warning text belongs to the checklist line and is shown with or above its action, never after it.
- "No procedural steps inside warnings" means a line warning must not carry a second task such as "…then torque to X". The avoidance action, such as "Keep hands clear", is allowed under MIL-DTL-87268. Required numbers, such as torque or clearances, belong in the step itself, not in a warning or note.
- "One topic per warning" plus the combined-warning clause means one hazard per line warning. Hazards that repeat across lines, such as hot exhaust or a car on stands, should be stated once at the point where they first apply.
- The command-versus-statement conflict is less of a problem in a UI. The warning is visually separate from the step, so the DOE concern that a warning gets confused with an action step largely goes away. STE's command-first form gives the beginner the action fastest.

### Gaps
- The exact S1000D and ATA iSpec 2200 definitions and rules were not retrieved. The S1000D spec is free from s1000d.org, but it was not fetched. No primary source was found stating that S1000D restricts a warning to one hazard.

## 5. Software and documentation style guides (Microsoft, Google, Apple): when to warn, overuse, length, naming things

### Takeaway
Software style guides add the restraint rules. Warn only about real, immediate, actionable, non-obvious risk. Don't stack or overuse notices. Be specific about the source, the problem and the action. Name objects in full, and don't write the words "warning" or "caution" in the text when the styling already shows it.

### Cited Findings
- Google: "Don't use too many notices." "When you use multiple notices on a page, they begin to lose their visual distinctiveness." "Where possible, avoid grouping two or more notices together." "Don't use *notes* to provide information that's necessary for the reader to succeed." For prerequisites, "Information like this should precede the step." To decide, "write it first in regular text and then decide if a notice is needed." A Caution "Tells the reader to proceed carefully". A Warning is "Stronger than a *caution* notice." — [Google developer documentation style guide: Notices](https://developers.google.com/style/notices)
- Microsoft Windows UX, warning messages: "Overwarning makes using a program feel like a hazardous activity, and it detracts from truly significant issues." Good warnings "Involve risk", "Have immediate relevance", "Lead to action", "Are not obvious" and "Occur infrequently". "Warnings without actions just make users feel paranoid." "Constant warnings quickly become ineffective and annoying." — [Microsoft Learn: Warning Messages](https://learn.microsoft.com/en-us/windows/win32/uxguide/mess-warn)
- Microsoft Windows UX, specificity: warnings are more compelling when these are specific and clear: "The source of the warning. The specific condition and potential problem. What the user should do about it. What happens if the user doesn't do anything." — [Microsoft Learn](https://learn.microsoft.com/en-us/windows/win32/uxguide/mess-warn)
- Microsoft Windows UX, text: "Be concise use only a single, complete sentence" (main instruction). "Be specific if there are objects involved, give their full names." "Don't use the terms 'warning' or 'caution' in the text." "Don't repeat the main instruction with slightly different wording." "Remove redundant text." "Use words like 'now' and 'immediately' if the user must act immediately. Don't use these words if there is no urgency." "Display only one warning message per condition." "Don't display a warning more than once per condition." — [Microsoft Learn](https://learn.microsoft.com/en-us/windows/win32/uxguide/mess-warn)
- The older Microsoft Manual of Style (4th ed.) advises limiting notes so they keep their effect. It says a topic crowded with notes probably needs reorganizing, and suggests at most one note per topic, merging same-type notes. **[secondary: search summary]** — [O'Reilly: Microsoft Manual of Style ch. 5](https://www.oreilly.com/library/view/microsoft-manual-of/9780735669833/ch05s08.html)

### Inferences
- "Be specific … give their full names" plus STE rule 4.5 points to naming the part, such as "the drain plug" or "the jack stand", in each line warning, because line warnings are often read alone.
- Microsoft's five characteristics work as an acceptance filter for each Garage line warning. Delete any warning that is obvious, not actionable or not immediately relevant. This matches the owner's "no common-sense reminders" rule.
- Taken together: one sentence of action and one of consequence, each under 20 words, gives an upper bound of about 2 × 20 words. Microsoft's "single, complete sentence" main instruction suggests the first sentence alone should be enough.

### Gaps
- The current Microsoft Writing Style Guide's own page on notes and warnings was not found. The URL tried returned 404, so the Windows UX guidance and the Manual of Style are proxies.
- No guidance from the Apple Style Guide on notes, cautions or warnings was retrieved.

## 6. Pronouns and ambiguous referents ("it") in instructions and warnings

### Takeaway
No retrieved source has an explicit rule against "it" in warnings. Several rules point the same way: STE's determiner rule (4.5) and its pronoun and "this" grammar entries, Microsoft's "give their full names" when objects are involved, and MIL-DTL-87268's requirement that a warning be complete "without reference to additional information". Together they support naming the part instead of using a pronoun.

### Cited Findings
- STE has grammar entries GR-3 (How to use pronouns) and GR-4 (The pronoun "this"), and rule 4.5 (use an article or demonstrative adjective before a noun). The vendor list notes that no rule addresses "it" specifically. **[secondary]** — [simplified-english.co.uk rules-ste9](https://simplified-english.co.uk/rules-ste9.html)
- "Be specific if there are objects involved, give their full names." — [Microsoft Learn: Warning Messages](https://learn.microsoft.com/en-us/windows/win32/uxguide/mess-warn)
- "The content shall contain all necessary information needed to reduce or alleviate the hazard without reference to additional information." — [MIL-DTL-87268 3.2.2.2](https://technicalmanualspecsstandards.emilspec.com/MIL-DTL-87268/page6.html)

### Inferences
- A line warning should be self-contained. If "it" would refer to a part named only in the step text or in an earlier line, repeat the noun. This is a synthesis of the rules above, not a quoted rule.

### Gaps
- The verbatim text of STE GR-3 was not obtained. No usability study on pronoun ambiguity in warnings was searched for or found within the call budget.
