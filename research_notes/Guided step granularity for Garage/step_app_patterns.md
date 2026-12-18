# Step granularity conventions in guidance apps and instruction systems outside car maintenance

Scope: how iFixit/Dozuki, connected-worker platforms, recipe structured data and cook modes, assembly instructions, wizards and GOV.UK/NN/g decide how much goes on one step or screen. Researched 2026-12-07 in two passes; the second pass closed the earlier gaps where it could. Numbers are quoted exactly where a source gives one. Where a source gives no number, that is stated, so absences are findings too.

## 1. iFixit guide editor and Dozuki (iFixit's work-instruction platform): step rules, bullets, images, markers

### Takeaway
iFixit's step is a fixed template: a title, **up to three images**, and **up to eight bullets** (current iFixit EDU standard). Each bullet represents "one idea or action". A bullet whose color matches a colored marker on the photo ties that sentence to the spot on the image. A step therefore holds several small actions that share one view; a step is not a single action. Dozuki/iFixit work-instruction guidance asks for many small steps, a photo for every step, and overview plus close-up images for complex steps. It does not state a numeric "actions per step" rule.

### Cited Findings
- Current iFixit EDU standard: "You can use up to eight bullets per step if needed." "Each bullet should represent one idea or action." "By default, each step starts off with a single black bullet." Indented sub-bullets are shown, with no stated cap on levels. — [iFixit EDU: Include Visual Elements](http://edu.ifixit.com/standard-project/include-visual-elements)
- Current help page:
  - "Each step may have up to three images."
  - "Choose a title that helps users understand what will be explained to them in this step."
  - Bullets can be indented or outdented with arrows or Tab/Shift+Tab, which allows sub-bullets.
  - The help page itself states no bullet maximum.
  - "You cannot delete the only line of a guide step."

  — [iFixit Help: Guide Steps](https://www.ifixit.com/Help/Guide_Steps)
- Bullet-to-image linking: "If you have added markers to an image, and a particular bullet corresponds to a marker on the image, change the bullet color to match that marker." — [iFixit Help: Guide Steps](https://www.ifixit.com/Help/Guide_Steps)
- Special bullets: **Caution** is for when the procedure may injure the person or damage equipment. **Note** is for "Useful bits of information that complement the instructions." **Reminder** is for information needed after the procedure, such as reassembly tips. — [iFixit Help: Guide Steps](https://www.ifixit.com/Help/Guide_Steps)
- The Dozuki/iFixit bullet guide lists four bullet kinds:
  - Colors are "colored bullets that correspond with the markers in the Media Manager" and point to the focus of the instruction in the picture.
  - Caution is used "when something is particularly important or dangerous."
  - Reminder "reminds workers of something in the process that they might otherwise forget."
  - Note is "additional (supplemental) noteworthy information beyond the step instruction(s)."

  — [iFixit/Dozuki: How to Format and Use Bullets](https://about.ifixit.com/Guide/How+to+Format+and+Use+Bullets/6434)
- Historical hard limits (Kyle Wiens, iFixit CEO, iFixit Meta, Jun 3 2010): "Up to three images", "Up to ten text bullets", "Each bullet must be less than 600 characters." Images "must be at least 800x600" and 4:3 landscape. His reasoning: "The constraints we put on guides make creating a new guide very fast", and uniform step heights help users trust the guide. The limit was ten in 2010; the current EDU standard says eight. — [iFixit Meta: Why are Guide image requirements so strict](https://meta.ifixit.com/Answers/View/238/Why+are+Guide+image+requirements+so+strict)
- iFixit EDU editing rules:
  - Use markup colors in "ROYGBIV order", and "For each new step, start over with red."
  - Use markup sparingly, only when the photo can't convey the information alone.
  - Use special bullets only when needed, because overuse makes them ineffective. Don't label them with words like "Note"/"Reminder"; Caution may say "Caution"/"WARNING".
  - Match bullet colors to markup.
  - Keep text short but sufficient, and begin instructions with a verb.

  — [iFixit EDU: Edit, Edit, Edit](http://edu.ifixit.com/editing-project/edit-edit-edit)
- Dozuki/iFixit work-instruction tips:
  - Breaking a process "into multiple smaller steps" is the recommended approach.
  - "Break any section of a process that is often repeated into its own guide" and link it as a prerequisite.
  - "Provide clear titles for each step so people know what each step demonstrates."
  - "Take a photo for every step of the process."
  - "For more complex steps, include a 'zoomed out' picture" (overview) plus a zoomed-in one.
  - "Be sure to match the bullet points on the steps to the markers."
  - No numeric limit for bullets, images or steps per guide.

  — [iFixit/Dozuki Wiki: Work Instruction Creation Tips](https://about.ifixit.com/Wiki/Work_Instruction_Creation_Tips)

### Inferences
- In practice the iFixit unit of a step is one camera view: up to three photos of the same area hold a few related actions, at most eight bullets. Each action is a bullet, color-linked to a marker on the photo. This matches the owner's "~3–6 screens of 2–4 actions" preference.
- The overview plus close-up pair for complex steps lines up with Garage's interactive crops: one wide frame and one zoomed crop with spotlit parts.
- Trivial actions are absorbed as extra bullets where they happen, not given their own steps. Repeated sub-procedures become separate linked prerequisite guides.
- Special bullets (Caution, Note, Reminder) are meant to be rare and inline. That matches Garage's rule that safety content goes inside steps with no banners.

### Gaps
- `help.dozuki.com/Tech_Writing` (Dozuki's tech-writing handbook) returned 404, so any Dozuki manufacturing-specific step-size rule there is unseen.
- The Markers help page (marker shapes) was not fetched.

## 2. Digital work-instruction and connected-worker platforms (Tulip, SwipeGuide, Microsoft Dynamics 365 Guides, Dozuki, Poka, Augmentir, Parsable, SafetyCulture)

### Takeaway
Vendor guidance leans toward short, discrete steps: one task per step, one or two sentences, one type of media. Microsoft Dynamics 365 Guides gives a hard cap of **280 characters** of instruction per step. Several sources allow grouping: Tulip has a "Multiple Tasks in a Single Step" template, and the Microsoft Style Guide says "It's OK to combine short steps that occur in the same place." The only experimental evidence found (a small 2025 study) shows that merging low-complexity steps sped up trained operators without raising errors, while slightly more detailed steps helped at first.

### Cited Findings
- Tulip's app-based work-instruction templates:
  - "One Task per Step" is "the simplest app based work instructions template"; "Each task is detailed with text and images in a Single Step."
  - "One Task per Step for Multiple Process Routings" builds each routing as a step group.
  - "Multiple Tasks in a Single Step" lets the author "design all tasks for each routing as in a single step (Landscape mode)."
  - "Identify the activity for One Role. Don't combine two roles in the same step."
  - Per-step content: a title, purpose and instructions, visuals ("static images, GIFs, or short videos"), inputs and outputs, tools, triggers and exceptions, and safety precautions.

  — [Tulip Knowledge Base: App-Based Work Instructions](https://support.tulip.co/docs/app-based-work-instructions.md)
- Tulip (search snippet; page not fetched): each step should have the same content, namely one headline, one set of details and one image. Each completed job records the duration of each step. — [Tulip: How To Build A Digital Work Instructions App](https://support.tulip.co/docs/how-to-build-a-digital-work-instructions-app), via search result
- Microsoft Dynamics 365 Guides (mixed-reality work instructions; the product reaches end of support 31 Dec 2026):
  - "A step is a short, discrete work item that an operator does to complete a task. Tasks are made up of steps."
  - "Don't be afraid to add lots of steps, but keep the text short. Instruction text is limited to 280 characters per step."
  - "Sub-steps inside a step can be helpful, but don't be afraid to create separate steps for easier reading."
  - "Try to limit yourself to one type of content per step. Too much media or 3D content can overwhelm the operator and can be too time-consuming to absorb."
  - NOTE steps are for quality checks; WARNING steps are for things that could be dangerous or cause a quality issue.

  — [Microsoft Learn: Overview of the Step Editor in the Dynamics 365 Guides PC app](https://learn.microsoft.com/en-us/dynamics365/mixed-reality/guides/pc-app-step-editor-overview)
- SwipeGuide minimalist principles:
  - "each discrete step should bring a process from its initial state to its desired state."
  - "Make sure that each step starts with a fresh initial state, and ends with a complete desired state."
  - "Provide only the necessary information for a user to complete their work and move successfully to the next step."

  — [SwipeGuide (via Leading2Lean support): Minimalist Instruction Principles](https://support.leading2lean.com/articles/4855137573-swipeguide-minimalist-instruction-principles)
- SwipeGuide writing guidance (search summary; pages not fetched):
  - One action and one verb per instruction or step.
  - A hierarchy of guide, topic, instruction and step.
  - Warnings go inside the step they apply to.
  - "Step Notes" hold extra detail.

  — [SwipeGuide: Writing Effective Instructions](https://support.leading2lean.com/articles/4303692748-swipeguide-writing-effective-instructions); [SwipeGuide SOP best practices](https://www.swipeguide.com/insights/sop-best-practices-guidelines), via search result
- SymphonyAI (industrial vendor blog, search snippet): "Every step should have only one action and you should be able to explain every step in maximum two sentences." — [SymphonyAI: 5 tips to write effective digital work instructions](https://www.symphonyai.com/resources/blog/industrial/5-tips-to-write-effective-digital-work-instructions/), via search result (vendor marketing)
- Microsoft Writing Style Guide:
  - "Use a separate step for each instruction. It's OK to combine short steps that occur in the same place in the UI."
  - "Don't overwhelm customers with too many steps in a single procedure. Try to fit all the steps on the same screen."
  - "A single step might not require list formatting."

  — [Microsoft Style Guide: Writing step-by-step instructions](https://learn.microsoft.com/en-us/style-guide/procedures-instructions/writing-step-by-step-instructions)
- Gugolya, Varga, Medvegy & Ruppert (APMS 2025, University of Pannonia), "The impact of work instruction simplification on operator performance and learning curve efficiency":
  - Premise: instructions "are overly complicated and contain excessive information, which can overwhelm operators"; "overly detailed instructions can overwhelm novices."
  - Method: a battery-control-unit disassembly task. The semi-detailed version had 13 instructions; the short version had 5. "The merged, short instructions were created from two, three, or four semi-detailed instructions." In the short version, "multiple steps were performed on the same image". Instructions were grouped by cable: each cable had at least one nut to unscrew and one connector to remove.
  - Design: 8 participants. Group A started with the short version and Group B with the semi-detailed one; two weeks later all used the short version.
  - Result: "simplified instructions, introduced after an initial learning phase, led to shorter task completion times without increasing error rates." Conclusion: "once the task structure was understood, simplified instructions supported faster and more consistent task execution without increasing errors", while "starting with more detailed guidance can better support others in building a robust mental model of the task."
  - This is an exploratory study with a very small sample.

  — [Gugolya et al., APMS 2025 (PDF)](https://real.mtak.hu/225252/1/APMS2025___Workinstruction_Learning_curve%20%282%29.pdf)
- Augmentir, Parsable, Poka, SafetyCulture: searches returned only product marketing or generic "how to write work instructions" articles (for example [SafetyCulture: The Ultimate Guide to Work Instructions](https://safetyculture.com/topics/work-instruction)), with no published step-size rule specific to their tools. Dozuki's blog is likewise visual-first marketing ([Dozuki blog](https://www.dozuki.com/blog/how-to-use-dozuki-for-work-instructions)).

### Inferences
- There are two vendor models. One task per step suits shop-floor stations that need per-step timing and sign-off. Grouped tasks suit actions done at one place, and users who already know the task.
- Microsoft's "same place" exception and the APMS study (grouped by cable, several actions on one image) both support "one step per location/view". For Garage: combine the actions done at one wheel or one under-hood view, and split when the body, tool or location changes.
- The APMS learning-curve result maps onto Garage's two audiences, a first-time owner and a returning owner. A slightly more detailed first pass can help, but the steady state should be merged steps. This supports collapsible detail within grouped steps over many micro-screens.
- The 280-character cap and "one type of content per step" give a concrete upper bound for text density on a screen whose main content is an image.

### Gaps
- No vendor-published step-size rule was found for Augmentir, Parsable, Poka or SafetyCulture. Their docs may sit behind customer logins.
- Tulip's "App Design Best Practices" page was not fetched.

## 3. Recipes: schema.org/Google structured data, recipe style guides and cook modes

### Takeaway
The structured-data model is three levels: `HowTo`/`Recipe` > optional `HowToSection` > `HowToStep`. A step can hold `HowToDirection` and `HowToTip` items, so one step can contain several directions plus tips. Google recommends a flat list of `HowToStep` ("one or more sentences") and says "Most recipes don't have sections." Google deprecated HowTo rich results in 2023, though Recipe rich results still use HowToStep. Recipe style guides split a step when it gets long and merge trivial tasks. Cook modes in the apps found show one step per screen, often with only that step's ingredients.

### Cited Findings
- schema.org `HowTo.step`: "A single step item (as HowToStep, text, document, video, etc.) or a HowToSection." It "Supersedes steps." Expected types are CreativeWork, HowToSection, HowToStep and Text. In the schema.org examples, sections group steps via nested `itemListElement`, and steps contain `itemListElement` lists of HowToDirection and HowToTip items, ordered by `position`. One example section is named "Raise the car". — [schema.org: HowTo](https://schema.org/HowTo)
- Google Recipe `recipeInstructions`:
  - "We recommend using `HowToStep`."
  - A step's `text` is "The full instruction text of this step", used "to group one or more sentences that explain how to do part of the recipe."
  - `HowToSection` is "to group steps into multiple sections". "Most recipes don't have sections." "Start by splitting the recipe instructions into `HowToStep` properties."
  - Don't include text such as "Directions", "Watch the video" or "Step 1". "Don't use non-descriptive text (for example, 'Step 1: [text]')."
  - No per-step length limit is given.

  — [Google Search Central: Recipe structured data](https://developers.google.com/search/docs/appearance/structured-data/recipe)
- HowTo rich results:
  - In August 2023 Google limited HowTo rich results to desktop.
  - From about September 13, 2023, they no longer appear in Search at all, and the HowTo documentation was removed.
  - The structured data can stay on pages; Google just ignores it.

  — [Google Search Central blog: Changes to HowTo and FAQ rich results](https://developers.google.com/search/blog/2023/08/howto-faq-changes); [Search Engine Land: Google stops showing How-to rich results on desktop](https://searchengineland.com/google-search-stops-showing-how-to-rich-results-desktop-431947), via search result
- MU Extension recipe style guide (search snippet): numbered steps in simple language; separate a step into another step "if it becomes too lengthy." — [MU Extension recipe style guide (PDF)](https://extension.missouri.edu/media/wysiwyg/Extensiondata/ExtensionWay/Docs/recipe-style-guide-hhs.pdf), via search result
- Virginia Tech Extension (search snippet): a bullet for each step, one procedure per step, and state ingredient amounts per step when an ingredient is split. — [Virginia Tech FST-155](https://www.pubs.ext.vt.edu/content/pubs_ext_vt_edu/en/FST/FST-155/FST-155.html), via search result
- Recipe-writing guidance (search summary): starting a new task is the cue for a new step; too many steps make a recipe look intimidating, so simple tasks can be merged. — [Food & Nutrition: From Kitchen to Keyboard](https://foodandnutrition.org/November-December-2013/From-Kitchen-to-Keyboard/); [The Cook's Cook](https://www.thecookscook.com/guides/ultimate-guide-to-recipe-writing/), via search result
- olive magazine:
  - "Break the method into easy-to-follow chunks - number them, if you like."
  - "If it will make the recipe easier, split it into sections and sub head the ingredients."
  - "State exact or approximate cooking times, with descriptive hints for when something is ready."

  — [olive magazine: 23 top tips](https://www.olivemagazine.com/guides/how-to/how-to-write-a-good-recipe-23-top-tips)
- Cook-mode behavior (search summaries of vendor help pages):
  - Stashcook's cook mode shows one step at a time with only the ingredients that step needs, and locks the screen ([Stashcook: Cook mode](https://help.stashcook.com/en/articles/12132049-cook-mode)).
  - Cooklang's Android full-screen mode shows one step at a time ([Cooklang: Using the app](https://platform.cooklang.org/help/android/using-the-app)).
  - Mizen offers both a one-step Focus view and a scrollable List view ([Mizen: Cook mode](https://www.mintlify.com/parse-n-plate/mizen/features/cook-mode)).
  - Flavorish lets you check off steps as you go ([Flavorish: Cooking mode](https://www.flavorish.ai/blog/cooking-mode-on-flavorish)).
  - Mealime's hands-free mode advances instructions without touch ([Mealime help](https://support.mealime.com/article/73-viewing-and-cooking-recipes)).

  All via search results; the pages were not individually fetched.

### Inferences
- The recipe convention is a "chunk": a short paragraph of one to a few sentences around one sub-goal ("make the sauce"). Cook modes display each authored chunk as one screen, so screen density is set by how authors chunk steps, not by the app.
- The schema.org model of Section > Step > Direction/Tip, with "Raise the car" as an example section, maps directly onto Garage's needs. Session operations are sections. A step is one view or sub-goal with 2–4 directions. Optional detail lives as tips.
- Showing only the current step's ingredients (Stashcook) parallels showing only the current step's tools, spec and torque value.
- "Done when" sensory cues sit inside the step, which parallels Garage's "result to check" in each step.

### Gaps
- No documentation was found on how NYT Cooking, Paprika, Mela, Crouton, Samsung Food/Whisk, Kitchen Stories or Tasty split steps; searches for them returned other apps. Their step text comes from source recipes, so step length likely follows the publisher (inference, unverified).

## 4. Assembly instructions (LEGO, IKEA, BILT) and research on step density

### Takeaway
The strongest evidence is the Stanford/Columbia cognitive-design work by Agrawala, Heiser, Tversky and colleagues (2003–2004). People prefer that "each diagram show how to attach only one significant part at a time", while "each diagram will usually show multiple non-significant part attachments" such as fasteners. Symmetric parts are added in the same step, and the new parts must be visible. Instructions built on these principles cut assembly time by 35% and errors by 50% versus factory and top-rated hand-made instructions. LEGO and IKEA confirm that pieces per step is a designed decision tested by building, but publish no numbers.

### Cited Findings
- Agrawala et al., "Designing Effective Step-By-Step Assembly Instructions" (SIGGRAPH 2003), text extracted from the PDF:
  - "Hierarchy and grouping of parts: People think of assemblies as a hierarchy of parts... Typically, the disjoint parts are also grouped by different functions (e.g. the legs of a chair or the drawers of a desk)... When possible, people prefer that parts within a group are added to the assembly at the same time, or in sequence one after another."
  - "Hierarchy of operations: ... we have found that a two-level hierarchy (significant parts and less important parts + fasteners) is common for many build-at-home objects, including most furniture."
  - "Step-by-step instructions: Our experiments confirmed the results of Novick et al. [2000] showing that people prefer instructions that present the assembly operations across a sequence of diagrams rather than a single diagram showing all the operations. Moreover, if the assembly contains significant parts as well as less important parts, people generally prefer that each diagram show how to attach only one significant part at a time. However, each diagram will usually show multiple non-significant part attachments."
  - "Visibility: Perhaps the strongest design principle is that all the new parts added in each step of the assembly must be visible." For a symmetric group, "it is usually enough that at least one part in the group is visible, since the others will attach in a similar way." Earlier parts "should also be visible to provide context for the new attachments."
  - "Symmetric parts are added together in the same step." The system's grouping labels are "fasteners, significant parts, symmetry, and similar-action."

  — [Agrawala et al. 2003 PDF (Columbia)](https://www.tc.columbia.edu/faculty/bt2158/faculty-profile/files/signingeffectivestepbystepassemblyinstructions.pdf); [Stanford project page](https://graphics.stanford.edu/papers/assembly_instructions)
- Companion cognitive-science paper (eScholarship; title inferred from the matching Columbia file "Cognitive design principles for visualizations: Revealing and instantiating"):
  - "people think about assembly as hierarchically organized sequences, where objects or significant object parts separate steps at the higher level and differentiated actions on the same object at the finer level (Zacks, Tversky, & Iyer, 2001)."
  - Origami "instructions that show each step were more effective than instructions that only showed start and end states (Novick & Morse, 2000)."
  - In the TV-stand experiment, low-spatial participants took 12.7 minutes without instructions and 9.4 with them. High-spatial participants took about 7 minutes either way and "consulted instructions only 3.3 times, whereas low spatial participants consulted them 9.1 times." "The only step that was significantly longer for low spatial/experience was the first step" (2.29 vs 1.04 minutes), spent "orienting themselves to the parts".

  — [eScholarship PDF](https://escholarship.org/content/qt3kv073gd/qt3kv073gd.pdf?t=os5kys)
- Heiser, Phan, Agrawala, Tversky & Hanrahan (2004): "computer-generated instructions informed by our cognitive design principles significantly reduce assembly time an average of 35% and error by 50%", compared with "factory-provided and highly rated hand-designed instructions." — [Stanford: Identification and Validation of Cognitive Design Principles](https://graphics.stanford.edu/papers/assembly_instructions_study/)
- LEGO's team decides "the individual steps, how many pieces to add in each step, and the angle shown in the booklet among other things", and builds each model many times. No numbers are published. — [LEGO: How we design our building instructions](https://www.lego.com/en-us/service/help-topics/article/how-we-design-our-building-instructions)
- IKEA:
  - Instructions are made from "construction drawings, digital snapshots, 3D models, and videos of test assemblies"; designer Jan Fredlund says "the test assembly phase is key." — [Mental Floss: Experts explain how IKEA instruction manuals are designed](https://www.mentalfloss.com/article/70679/experts-explain-how-ikea-instruction-manuals-are-designed)
  - Fredlund names "two guiding principles behind every page: clarity and continuity", and the wordless style followed a 1999 IKEA study on customer confusion. — [Fast Company: How IKEA designs its infamous instruction manuals](https://www.fastcompany.com/3052604/how-ikea-designs-its-infamous-instruction-manuals), via search snippet (page returned 403)
  - IKEA states that photo-like diagrams make instructions "accessible to all". — [IKEA customer service: Why are there only photos in IKEA assembly instructions?](https://www.ikea.com/us/en/customer-service/knowledge/articles/f050cged-d77f-477b-8d60-ge5d56b88d2e.html), via search snippet
- A 2007 GRAPP paper argues that one step at a time minimizes cognitive load, framed as intuition. — [SciTePress GRAPP 2007](https://www.scitepress.org/Papers/2007/20843/20843.pdf), via search summary
- Anecdotal: a hobbyist calls one to four pieces per step "too simplified" outside young-child sets. — [BrickNerd](https://bricknerd.com/home/how-lego-instructions-have-changed-over-time-a-forest-of-discovery-10-17-22), via search summary

### Inferences
- These principles translate directly into Garage step rules:
  - One significant operation per step, such as removing the wheel or draining the oil.
  - The small, trivial actions that serve it (loosening nuts, placing the pan, hand-threading) go inside that step as bullets, not separate screens.
  - Identical actions on symmetric parts (four lug nuts, four corners) go in one step, shown once with the others implied.
  - The image must show the part being acted on, plus enough surroundings for context.
- The "first step is slowest for novices" finding argues for a clear orientation image in step 1 (where the part is), not extra steps.
- The 35%/50% result is evidence that well-grouped steps beat both overly dense instructions (a single diagram) and the factory baseline. It is not evidence for maximal splitting.

### Gaps
- No numeric pieces-per-step figures from LEGO or IKEA, and no BILT app guidance or research, were found.
- The Fast Company IKEA article returned 403, so its full details are unseen.

## 5. Wizards, step-count reduction, "one thing per page" vs grouping (GOV.UK, NN/g, case studies)

### Takeaway
GOV.UK says to *start* with one thing per page (one piece of information, one decision or one question) and merge pages when user research shows it helps, for example for users who repeat tasks. NN/g says wizards suit novices and infrequent tasks but become "annoying and overly controlling" when used repeatedly. Evidence on step count is mixed:
- Baymard finds checkout field count matters "far more" than step count, though usability "seems to suffer after 8+ checkout steps".
- A controlled onboarding test cutting 28 to 19 steps raised completion from 78.1% to 86.7%.
- Removing a GOV.UK progress indicator left completion unchanged.

### Cited Findings
- GOV.UK Service Manual:
  - "Start by splitting the form across multiple pages with each page containing just one thing", meaning one piece of information, one decision or one question.
  - This helps people "understand what they're being asked to do", "focus on the specific question", "find their way through an unfamiliar process", "use the service on a mobile device" and "recover easily from form errors".
  - "User research will tell you when you can merge pages together", for example for internal users who "need to repeat and switch between tasks quickly."
  - "Use 'branching' questions so people only have to answer questions that are relevant to them."

  — [GOV.UK Service Manual: Structuring forms](https://www.gov.uk/service-manual/design/form-structure)
- GOV.UK Design System question pages:
  - "Asking just one question per question page helps users understand what you're asking them to do." "Sometimes it makes sense to group a number of related questions on the same page"; when grouping, "use a statement as the heading".
  - On progress: "Start by testing your form without a progress indicator to see if it's simple enough that users do not need one." "Try improving the order, type or number of questions before adding a progress indicator." "Only include the total number of questions if you can do so reliably."

  — [GOV.UK Design System: Question pages](https://design-system.service.gov.uk/patterns/question-pages/)
- Carer's Allowance (GOV.UK Design Notes, 2014):
  - Research found "the progress indicator we had designed wasn't being seen by most users", and some who saw it were confused or intimidated.
  - After removal on the live service, completion rates "stayed exactly the same", and time to complete was unaffected.
  - Not an A/B test; over 5,000 claims were made in the following two weeks.
  - The Design System calls it a "12-step progress indicator".

  — [GOV.UK Design Notes: Do less, problems as shared spaces](https://designnotes.blog.gov.uk/2014/07/07/do-less-problems-as-shared-spaces/)
- NN/g on wizards:
  - Wizard pages "contain fewer fields and overall less information."
  - Use them "for novice users or infrequent processes (e.g., configuration or setup)."
  - They can be "annoying and overly controlling if they have to be used over and over again"; consider "another faster alternative" for frequent users.
  - "people will only see the steps and the information relevant for their situation"; "Generic labels such as Next and Previous have weak information scent"; "a clear indicator of the current step can help keep users oriented."
  - No numeric step limit is given.

  — [NN/g: Wizards](https://www.nngroup.com/articles/wizards/)
- Baymard Institute (search summary of its checkout research):
  - The average checkout is 5.1 steps (2024), largely unchanged since 2012.
  - "the number of form fields in a checkout impacts overall usability far more than the number of steps."
  - Usability "does seem to suffer after 8+ checkout steps."
  - The average is 11.3 fields versus 8 needed.
  - Optional fields should be hidden behind a link, such as "Address Line 2".

  — [Baymard: Checkout flow average form fields](https://baymard.com/blog/checkout-flow-average-form-fields), via search result
- RevenueCat / Everlove controlled onboarding experiment:
  - Design: 28-step versus 19-step onboarding, about 24,000 users.
  - Completion: 78.10% versus 86.70% (+8.6 points, significant), and paywall reach rose from 74.26% to 83.92%.
  - Downstream: trial starts per paywall viewer fell from 3.83% to 3.13%, and other conversion differences were not significant.
  - The authors warn "onboarding length isn't the first thing to decide": shorten where users are getting lost.

  — [RevenueCat: Everlove onboarding experiment](https://www.revenuecat.com/blog/growth/everlove-onboarding-experiment)
- Other onboarding redesign claims, such as Customer.io's "41% higher rate and in 58% less time" and a Hackernoon commentary that "it is not about the number of screens / steps, but about the friction in every one of those", are self-reported or vendor blogs without methodology. — [Customer.io blog](https://customer.io/blog/oh-the-other-features-youll-ship-if-you-focus-on-your-products-onboarding/); [Hackernoon](https://hackernoon.com/we-simplified-onboarding-and-conversions-jumped-25percent), via search summary

### Inferences
- GOV.UK's "one thing per page" concerns *questions and decisions* in unfamiliar, one-off government transactions. Its own guidance permits merging for repeat users. Garage's owner repeats the same jobs, so the logic leans toward grouping physical actions done at one place on one screen. Decisions and recordings (measurements, pass or fail) stay distinct and obvious.
- Baymard's finding that field count beats step count, together with Everlove's 28→19 completion gain, suggests three things. Each screen's demands matter more than raw screen count. Cutting many near-empty screens helps. And the first thing is to find where users stall.
- The Carer's Allowance result suggests a heavy progress indicator adds little. A light "3 of 5" label or none is enough for short guided jobs.
- Across all five domains the common rule is: **a step equals one place/view plus one significant operation**, holding a few verb-first actions. Same-type and symmetric repetitions are grouped, trivial actions are folded in as bullets, and supplementary notes and tips sit one tap away. Safety notes sit inline in the step they apply to.

### Gaps
- No primary case study with completion data was found for TurboTax, Apple Setup Assistant or workout/form apps. Searches returned only general onboarding blogs.
- No NN/g article specifically on accordions or progressive disclosure was fetched in this session.
