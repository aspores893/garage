# When a simple interface can hide a maintenance error

The first question for each change is what mistake a person could make while using the screen exactly as designed. Check whether Garage makes the mistake easier to notice and recover from. A reduction in taps matters only after that test.

## 1. A familiar tap can record an unintended claim

**Evidence.** The [Australian Transport Safety Bureau maintenance survey](https://www.atsb.gov.au/publications/research-and-analysis-report/2022/aviation/atsb-survey-licenced-aircraft-maintenance) collected 610 occurrence reports. Respondents frequently described memory lapses and shortcuts. Incomplete installation was the second most common type of event. These self-reports identify plausible failure modes. They cannot estimate the chance of an error in a home garage.

**Garage.** [The rotation save function](../../src/ui/rotation.tsx#L155) treats saving the torque step as confirmation of every installed wheel. The [existing browser test](../../tests/rotation.spec.ts#L48) deliberately leaves one wheel untapped. [Next](../../src/ui/session.tsx#L372) describes navigation. After an interruption, the saved record can appear more certain than the owner intended. This is a reporting risk. It says nothing about the actual condition of a vehicle.

**Trial.** Keep one primary action. With all four individually confirmed, keep Next. With one left, use the existing primary action to explicitly confirm that corner and advance. With no individual entries, test an explicit all-four confirmation in the same space. If two or three remain, identify the outstanding corners on the existing map and make the scope of the action clear. Preserve navigation through the step list without asserting completion. Keep the shortcut reversible. Check the accessible name too. Test partial progress, returning after a photo, Undo, a merged visit and reopening a draft. Never infer the physical work from navigation, elapsed time or playback.

## 2. People can forget the last action after achieving the main goal

**Evidence.** [Byrne and Davis](https://pubmed.ncbi.nlm.nih.gov/17240711/) changed when participants received goal-completion feedback in a laboratory procedure. This reduced postcompletion errors without an overall speed penalty. It does not establish which vehicle checks to perform.

**Garage.** Trace the oil change from replacing the filter through the existing final checks. Identify the first point the page could look finished, including a full progress bar, a completed heading or a jump to administration. Compare that with the last required action in the verified guide. Keep the next physical action in the existing footer until the work is resolved. Keep deferred work distinguishable from completed work. Do not reorder the mechanical procedure to suit the interface.

**Trial.** Pause immediately after the obvious result. Can the reader name the remaining physical check without reopening the guide? Test both a single job and a combined visit.

## 3. An interruption can erase the intention to return

**Evidence.** [FAA research on maintenance work cards, §8.3.2.1](https://www.faa.gov/sites/faa.gov/files/data_research/research/med_humanfacs/oamtechreports/AM96-02.pdf#page=149) describes how an interrupted task can be abandoned despite familiarity. In [Hodgetts and Jones](https://pubmed.ncbi.nlm.nih.gov/16938050/), changing visual cues disrupted the benefit of preparing to resume a laboratory task. [Altmann and colleagues](https://pubmed.ncbi.nlm.nih.gov/28150961/) distinguished losing one's place from incorrectly performing the right step.

**Garage.** Keep the same row, wording, image, corner and scroll anchor after camera use or a pause. Video playback should not replace the physical work position. A stable tint is one candidate cue. The studies do not establish that rainbow colors work. Where a removed part still needs refitting, carry that unresolved action forward from the verified guide even if the visit switches jobs. Only claim that a part was removed if the record supports it.

**Trial.** Interrupt once between actions and once in the middle of a multi-action row. Test restoration after reload and return from another job. Score finding the right row separately from identifying the right next movement within it.

## 4. A run of ordinary results can make an exception easy to miss

**Evidence.** In [four visual search experiments](https://pubmed.ncbi.nlm.nih.gov/25915073/), people missed rare targets disproportionately often even when researchers controlled for repeated absent responses. This was visual search, not vehicle inspection. It does not establish that a bulk action causes missed defects.

**Garage.** The [under-hood](../../src/ui/hood-stop.tsx#L123) and [wheel](../../src/ui/wheel-corner.tsx#L88) shortcuts mark unset results acceptable. A blank result could mean checked and normal, out of view, or interrupted. Test whether users understand which rows the shortcut covers, especially after scrolling. Preserve explicit exceptions and uninspected states. Never preselect normal. Use existing reference space to show a distinguishing feature where that helps more than a generic condition label.

**Trial.** Use verified photos with known conditions and an intentionally unobservable area. Include ordinary examples. Score missed abnormalities, false alarms and unobserved areas recorded as acceptable. Compare bulk and individual recording before deciding whether to narrow the shortcut.

## 5. Helpful automation can make verification harder

**Evidence.** A [systematic review by Lyell and Coiera](https://pubmed.ncbi.nlm.nih.gov/27516495/) links automation bias to cognitive load and the complexity of checking advice. Much of the evidence concerns decision support outside automotive work.

**Garage.** Automate the lookup and comparison. Keep the thing a person needs to verify beside the actual action. A target, an earlier measurement and a newly confirmed reading have different meanings. Preserve those distinctions when a tire moves or a guide combines tasks. Do not let a green landmark imply that an inspection passed.

**Trial.** In a disposable simulation, give front and rear different targets, move the tire and show an off-target reading. Check whether the user can identify the applicable target and save the actual reading. Compare neutral and tinted rows with an unfinished green row and a completed red row.

## Decision rule

Run the trials with static photos or a disposable simulated visit. Never seed errors, distractions or incorrect specifications into real maintenance. Compare equivalent scenarios in alternating order. Record the intended action, observed action, saved state and any recovery. Investigate any mistaken completion, lost exception, wrong part or missed critical action before comparing speed, taps or preference. A small usability trial can uncover a defect. It cannot establish accident prevention or prove a design safe.
