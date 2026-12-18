# Garage service UX plan

**At the car, I can glance at the phone, do the work, and look back without losing my place.**

A clean screen only counts if Garage has taken work off the owner. Hiding the spec in a drawer adds a search. Moving six questions to Prepare adds a form. Saving every photo for mandatory filing adds homework. Avoid all three.

## Current direction

Updated 17 December 2026. Use the [working screen](https://garage.home.arpa/design-preview/oil.html), [job review](https://garage.home.arpa/design-preview/oil.html#review) and [service review](https://garage.home.arpa/design-preview/oil.html#service) as the design reference. The preview uses two sample CR-V jobs. Reloading clears its changes and photos.

| Area | Live today | Remaining work |
|---|---|---|
| Leaving a job | Save and quit returns to Garage. Cancel job is on Garage. Pending uploads and save failures keep the job open. | Verify the exact return point after an interruption on a physical phone. |
| Working screen | The live guide uses the Soft design, a single footer with centered camera, a combined kit row and stable colored checklist rows. | Check the controls with gloves and the screen in daylight. |
| Job review | The last relevant screen opens job review. Shared actions can end several jobs. Checks stay optional and job notes survive outcome changes and record corrections. | Verify the wording with a first-time reader. |
| Final review | Review and finish opens the unresolved jobs first. Every job requires a decision. Concerns appear immediately and can be tracked from review. | Check resumption during a real interruption. |
| Physical confirmations | Named actions record removal, installation, lowering, torque and the monitoring system step. Back, Next and the step list cannot supply those confirmations. | Run the [interruption trial](SERVICE-UX-WALKTHROUGH.md) on a stationary phone. |

### Working screen

- Use Soft corners, neutral light and dark surfaces, blue controls and amber warnings. Preserve the colored checklist. Keep the check circle and its row tint paired through checking, playback and return.
- Keep the progress bar, numeric step position, video timestamps and photo count. Let the step title wrap naturally across the available width. Keep Skip inline and name the job it affects.
- Use one tools and parts row. Put critical values next to the physical action with room before the timestamp. Display torque in ft-lbs only and retain the original units in the underlying data.
- Use one blue footer with equal Back and Next areas, a fixed centered camera and short dividers. Keep the same background across all three controls. An action that records a physical confirmation must say what it confirms.
- Expand and collapse substeps smoothly. Keep the tapped row visible and the footer clear of the last line. Respect reduced motion. Preserve the working position through capture and switching jobs.
- Use Settings for stable vehicle facts, including front and rear pressure targets. Never turn a target into an observation. Keep routine setup, trends, photo filing and explanations of obvious controls out of the working view.

### Job review and final review

**Every job needs one decision. Individual checkmarks and notes are optional.** Keep the working checklist and the review checklist independent. Visiting a screen, checking every box or leaving a job cannot by itself settle the job.

1. At the end of a job, show its major steps in order. Let the owner check any, all or none. Offer one compact Note field for every job. Keep the service-wide note separate. Omit captions such as “Optional checks”.
2. Use the destination as the switch action, such as **Go to engine air filter** or **Resume oil change**. Preserve the current job and its return point. An × or a tap outside dismisses Review without choosing an outcome.
3. Offer Skip on the working step and in job review. After a decision, find the next unresolved job, including an earlier paused job. Avoid sending the owner back through jobs already settled.
4. Keep a direct route to **Review service** in the existing job menu. List unresolved jobs first. Let the owner resume or decide any job there. Allow corrections before Finish. Changing an outcome preserves the job note.
5. Show Finish only after every job has an explicit outcome. Retain the existing odometer, upload, physical evidence and stale-save checks. Keep observations, photos and notes even when work stays due.

| Outcome | Meaning | Service credit |
|---|---|---|
| Complete | The owner confirms the job was performed. Required measurements or position records still apply. | Yes |
| Skipped | The owner intentionally left this job out of the visit. | No |
| Deferred | The owner intentionally postponed the job. | No |
| Incomplete | Work remains unfinished. A note can describe what remains. | No |

Paused and unstarted jobs remain unresolved. Never silently convert them to a final outcome. Keep missing observations uninspected. Do not infer individual wheel torque, calibration or inspection results from the job outcome.

## Walk through one visit

Imagine checking a tire, noticing a leak somewhere else, taking a photo and returning to the tire.

1. Garage already has the car, tire set, position and applicable pressure. The current corner, relevant measurement and necessary reference belong together. No setup questions.
2. If the gauge matches the target, confirm it once. If it differs, enter the actual reading. After adjustment, the saved target is available to confirm. Blank readings stay blank.
3. Garage compares tread readings as they arrive. An ordinary result needs no commentary. A reading requiring action gets the applicable instruction beside it. No running minimum, trend or second verdict about the same measurement.
4. Take the photo with the existing camera. Return to the same corner, line and scroll position. The photo belongs to the visit. The open tire step is insufficient evidence that the leak belongs to that tire.
5. Continue to the next physical location. If interrupted, resume at the last working position. Review already has the observations and photo. Filing remains optional, including after finishing.

## Decide where work belongs

| Moment | Garage handles | Owner handles |
|---|---|---|
| Vehicle settings | Remember stable facts per car and installed set. Reuse them across visits. | Record or change a fact when known. |
| Plan and Prepare | Combine overlapping jobs, order work by location and vehicle state, subtract supplies on hand and identify relevant unknowns. | Choose work and address actual exceptions. No routine reconfirmation. |
| At the car | Select the matching image, instruction, tool and spec. Compare readings, save progress and preserve the return point. | Do the physical action, observe the result and record information only the person there can know. |
| Review and History | Assemble the record from saved work, distinguish incomplete checks and retain unassigned photos. | Choose a job outcome, correct exceptions and add detail when useful. |

**Test each visible item.** Would removing it make the next action harder to perform, identify, verify, record or resume safely? If no, remove it from the working view. If yes, put it where the eye already goes. Preserve direct access to help and corrections. Keep review decisions off the working screen. Use existing controls wherever possible.

## Reading while working

**Can someone return to this line, point to the right part and tell what happens next without rereading the line above?** Apply this test to every trial below, including the short label visible when a row is folded. Use the same part name on the instruction, image and specification.

### What the evidence supports

- [Creemers and Meyer (2022)](https://escholarship.org/uc/item/39k99073) found an ambiguity cost in reading time when people had to resolve the pronoun. The cost was not significant in the shallower reading condition. [An eye-tracking study of single-referent stories](https://pubmed.ncbi.nlm.nih.gov/29350582/) found that repeating a name could itself slow early processing. Both studies concern language comprehension. Neither establishes a universal rule for car parts.
- [Altmann, Trafton and Hambrick (2017)](https://pubmed.ncbi.nlm.nih.gov/28150961/) found that interruption length affected losing one's place in a sequence. Their experiment did not test numbered lists. [Microsoft's procedure guidance](https://learn.microsoft.com/style-guide/procedures-instructions/writing-step-by-step-instructions) recommends numbering multi-step procedures and leaving a single instruction unnumbered. That is an editorial convention. Its effect on missed actions in Garage needs testing.

### What to try

- Name the part at the start of an independently readable action, after a change of object, and wherever two objects could fit. In a warning, name the affected part directly. For one continuous movement with a clear object, a pronoun can be natural. “Pull the dipstick and wipe it clean” stands on its own.
- Look for missing methods too. In the [combined CVT guide](../src/content/visit-rules.ts), “tighten it the same way as before” demanded recall even if we replace “it” with “the check bolt.” Reuse the verified method and applicable conditions at the repeat action. Check the exact hardware, source and sequence before editing.
- Number actions when order matters and there are meaningful places to pause. Keep a single motion and its result together. Leave alternatives, independent condition checks, specs and warnings unnumbered. Keep warnings before the affected action. Use the existing numbered list, with no extra taps or checkboxes.
- Review the rendered visit as well as the source. A line can lose its subject when a combined visit splits actions or a heading scrolls away. Both original rotation guides contained “lower it slowly” followed by “Do the same at the other end.” Numbering already exists here. Verify the intended object, end and method against the procedure before rewriting either line.

### Example for a phone trial

The [Camry cabin filter guide](../src/content/guided-research.json) switches from the inner panel to the filter cover in one paragraph. “Behind it is the filter cover. Unclip it” changes the meaning of “it” between sentences. Try two numbered lines in the existing space.

1. Unclip the right side of the inner panel. Slide the panel out of the two guides on the left.
2. Unclip the filter cover behind the panel. Slide the cover sideways off its two guides and pull it out.

The live Camry guide now separates the panel and cover actions. Check comprehension on a phone against the original wording.

### How to tell whether the wording works

Use a safe photo-based task with people learning maintenance. Give each person different, comparable tasks in alternating order. First compare original and revised wording with the layout unchanged. Then compare identical wording in a paragraph and numbered lines. Include both ordered actions and independent checks. Avoid teaching the answer by repeating the same task.

Pause after the first action for an unrelated photo. On return, ask the reader to point to the next part and describe the next movement. Record wrong parts, skipped or repeated actions, looks back and time to resume. Check whether the instructions or warnings fall below the visible area. A quicker wrong answer fails. Keep numbering only where it helps people follow the sequence without hiding needed context. A small trial can reveal problems, but cannot establish a universal effect.

### Color as a visual landmark

[iFixit EDU](https://edu.ifixit.com/editing-project/edit-edit-edit) restarts the rainbow sequence for each step. Its [visual guidance](https://edu.ifixit.com/standard-project/include-visual-elements) pairs the bullet with the corresponding photo mark and allows a different color for visibility. [Özçelik and colleagues (2009)](https://eric.ed.gov/?id=EJ842989) found that matching colors helped readers locate corresponding text and illustration details. Whether distinct colors alone help someone return to a checklist after an interruption remains an open question for Garage.

The [tinted checklist](service-row-preview.html) is the selected direction. The goal is to recognize a whole row before reading it. Give the existing circle and a light wash behind the row the same hue. A hollow circle means unchecked. A filled circle with a contrasting check means checked. Keep the hue and wash unchanged in both states. The same green row can be unfinished and a red row can be complete. Never require remembering the palette to operate the checklist.

Check two separate tasks with the selected design. Keep text, spacing, order and touch targets fixed.

1. **Find the part.** Use a verified photo showing two distinct targets. Compare matching plain numbers on the photo and instructions with the same numbers in matching colors. Measure time to point to the correct part and count wrong selections. Check the mark against the real image at phone size. Never assume the photo's numbering matches the action order.
2. **Find the line.** On a checklist without a photo, use the matching circles and row tints. Keep numbered substeps neutral within each row. Interrupt the reader with a photo, then measure time to resume, skipped lines and repetitions.

Keep numbers for order and words for identity. Use existing marks. Keep body text neutral. No legend, extra dots or new controls. Check whether similar warm hues are easy to confuse and whether red or green is mistaken for a finding. Test a more distinct palette if needed. Keep each match stable through scrolling, playback and reopening. Repeated actions on one part can share a single photo reference. Avoid confusing the colors with warnings, findings or completion. Check light and dark modes, grayscale and color vision simulations. Follow [WCAG use of color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color) so the task remains clear without hue.

## Implementation and acceptance scenarios

### 1. Finish the tire and rotation flow first

Start with the [maintenance error review and test scenarios](../research_notes/Garage%20UX%20cognitive%20load%20research/maintenance_errors.md). The baseline torque step could turn a navigation tap into confirmation of all four wheels. Recheck the draft before and after the new explicit job decision. Test a replacement label on the same action that names exactly what the owner confirms. Preserve the shortcut and the ability to navigate without confirming. Compare the intended work with what the record actually says before optimizing for speed or testing color.

Pressure setup is already in Settings. The guided rotation uses the saved direction and a movement map. Practice and configuration are outside the guided steps.

- Read the saved tire direction. If unknown and needed, flag the specific missing fact in existing preparation content. Keep configuration in Settings. Never guess a movement pattern. If still unknown, explain the limitation where the move depends on it and leave independent work available.
- Keep practice in the learning or planning flow. Use the working map for the move and progress. Omit unrelated numbers. Keep a warning that actually changes the move.
- Check the destination corner for pressure after rotation. Keep the tire’s earlier observations attached to its original position. A pre-move measurement cannot establish the final pressure.
- Test four corners with different front and rear targets, an unknown setup, a pause, a correction and an unrelated photo. On the ordinary path, expect zero setup prompts, zero typed target values and zero photo filing decisions.

### 2. Make the oil change guide usable with one glance

- Trace one real guide from preparation through refill and the final check. List every place the owner must look up a part, choose a tool, remember a number or repeat an observation.
- Keep one combined tools and parts row. Name a specific tool in the instruction when the action depends on it. Pair the action with the matching view. Keep stop conditions visible before the action. Keep the full kit in Prepare.
- Reuse a verified part identifier where relevant. A saved preference cannot establish what was installed. Keep the actual fill and final level check distinct.
- Test with a phone at 390 px and enlarged text. The owner should find the action and its critical detail without opening a tool list or scrolling back and forth. Check the footer does not cover either.

### 3. Keep the checklist stable through interruptions

- The baseline player opened checklist lines as the video advanced. Let playback advance in the player while the work position stays put. Preserve deliberate previews, optional ticks and position through camera use, pause and return. Never require ticking every line to get this benefit.
- Keep one timestamp per available chapter. Remove repeated instructions. Use the shared footer from the Soft preview. Do not advance the job from playback or a photo.
- Test on the coolant guide. Look away while the video advances, take a picture, then return. The same physical action should be easy to locate without replaying the clip.

### 4. Remove duplicate recording and follow-up work

- Trace a combined oil and under-hood visit. Reuse a check only for the same component, position, time and meaning. Keep a later recheck distinct. Leave unobserved items uninspected.
- Selecting a concerning condition should preserve the observation immediately. Keep urgent guidance visible. Use the saved observation to prepare follow-up in Review without requiring a second save, a diagnosis or typed prose at the car. Check for duplicate findings on edits.
- Keep the camera available. Keep optional direct attachment where useful. Remove repeated filing controls from the ordinary capture path. Do not require sorting at Finish.
- Verify Review resumes the relevant unfinished work, corrections survive reopening and an untouched record retains its original readings and media.

### 5. Connect job reviews to the full visit

- Test a two-job visit in both orders. Pause one job mid-step, finish the other and return. Repeat with each outcome. Enter different notes, change one outcome and verify both notes survive Save and quit, finishing, reopening, PDF and history export.
- For a merged visit, identify the last relevant action for each job. A shared observation can support two jobs. Each still needs its own outcome. Preserve the physical sequence when work is shared.
- From the first step, jump to final review. A missing decision must block Finish even when all guide screens have been visited. A blank note and zero checklist ticks must allow an otherwise valid job decision.
- Assign an unfiled photo to a step or photo spot after the visit. Reopen the saved record, correct the assignment and verify the original media and observation context survive. Use disposable records throughout.

## How to judge each change

Use the same disposable visit before and after. Count keyboard openings, lookups, repeated answers, decisions, taps and scrolls between an action and its reference. Include preparation and review so moving a burden cannot masquerade as removing it. Record what disappeared and what Garage now does instead.

Reject changes that add routine controls, hide safety information, imply an unobserved result, lose place or make corrections harder. Start with the tire flow and review it on a phone before applying the pattern elsewhere.

[Walkthrough observations and research](../research_notes/Garage%20UX%20cognitive%20load%20research/garage_walkthrough_review.md)

## Design references

The [original visual studies](service-visual-studies.html), [grouping comparison](https://garage.home.arpa/design-preview/grouping.html) and [corner comparison](https://garage.home.arpa/design-preview/corners.html) document earlier alternatives. Use the current direction above when they differ. The selected design still needs a physical phone trial.

[Palmer’s common region research](https://pubmed.ncbi.nlm.nih.gov/1516361/) supports using boundaries to convey grouping. [Apple’s toolbar guidance](https://developer.apple.com/design/human-interface-guidelines/toolbars) addresses grouping related actions. [GOV.UK’s heading examples](https://design-system.service.gov.uk/styles/headings/) pair contextual captions with headings. These sources informed the grouping trials. The selected layout still needs testing during interruptions.

The [iFixit mobile guide](https://assets.cdn.ifixit.com/static/images/app-landing/app-ios-en/ios-app-guide-3.jpg?0) pairs the step number with the action. Its [Civic oil change guide](https://documents.cdn.ifixit.com/pdf/ifixit/guide_6510_en.pdf#page=2) collects supplies up front and keeps page 7 focused on the filter. The [FAA maintenance work cards](https://www.faa.gov/sites/faa.gov/files/data_research/research/med_humanfacs/oamtechreports/AM96-02.pdf#page=153) emphasize the action and its object. These examples inform the hierarchy. The shared bar remains a design hypothesis to try on a phone.
