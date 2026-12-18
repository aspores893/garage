# What a tap on Next records

17 December 2026, synthetic CR-V visits

**Historical baseline.** The screenshots and results below predate the explicit job decisions in [the current service UX plan](SERVICE-UX-PLAN.md#current-direction). They describe the earlier build. The live app now requires a decision for each job before Finish. The new footer identifies the specific work it records. The earlier screenshots below remain for comparison.

## What happened on the phone layout

| Torque screen | Review | Finished record |
|---|---|---|
| ![Zero of four wheels, with Next visible](service-ux-evidence/rot5.png) | ![Review shows one done job](service-ux-evidence/rot7.png) | ![Finished synthetic record asserts torque](service-ux-evidence/finished.png) |

**Reproduction.** Chromium at 390 × 844 CSS pixels, light mode. A synthetic CR-V had a saved tire direction and different axle targets. Open a plan 2 guided rotation at Prepare. Start and use the existing forward button on each of the seven screens. Leave the checklists, wheel controls and pressure inputs untouched. At Review inspect the draft. Enter the synthetic odometer and finish. Check the saved record. Repeat the forward-only test on a separate oil and fluid visit and a tire inspection, stopping at Review.

| Visit | Stored at Review | What the owner sees |
|---|---|---|
| Rotation | All four stages at 4, grounded and TPMS true, task done | Finished record lists wheel movements and says the wheel nuts were torqued to the specified value. Only the odometer was typed. |
| Oil change plus fluids | Oil and filter done, fluids skipped | One Done, one Not inspected |
| Tire inspection | Tires skipped, four gray observations | [Four Not inspected](service-ux-evidence/tire4.png) |

The shortcut is intentional in the [rotation test](../tests/rotation.spec.ts#L50). The [save logic](../src/ui/rotation.tsx#L155) advances the whole set, and the [footer](../src/ui/session.tsx#L379) describes the destination. This is evidence about software behavior. It establishes nothing about past work on either real car.

## Four evidence checks and their limits

1. **Maintenance errors.** The UK [Health and Safety Executive](https://www.hse.gov.uk/humanfactors/topics/error.htm) identifies reassembly errors, omissions and incorrect replacement specifications among common maintenance failures. [Drury's aircraft work card case study](https://pubmed.ncbi.nlm.nih.gov/9676338/) traced paperwork errors to instructions that fell short of design guidelines. The latter measured documentation errors. We should check both the physical sequence presented and the claims entering history. Test a deliberate pause between removal and refitting.
2. **Attention and visual search.** [Rensink's change perception research](https://pubmed.ncbi.nlm.nih.gov/10788653/) explains why changes during visual disruption can escape notice. [Hodgetts and Jones](https://pubmed.ncbi.nlm.nih.gov/16938050/) found that changing contextual cues interfered with resumption in a laboratory task. Keep the part, image and row stable when the phone returns from the camera. A brief animation cannot be the only evidence that the selected corner changed. Stable row tints remain an experiment.
3. **Hands and lighting.** [Parhi, Karlson and Bederson](https://www.microsoft.com/en-us/research/publication/target-size-study-for-one-handed-thumb-use-on-small-touchscreen-devices/) reported suitable sizes around 9–10 mm for one-handed thumb tasks on their handhelds. That is a physical measurement, with no fixed conversion to CSS pixels on every phone. [WCAG 2.2 enhanced target size](https://www.w3.org/TR/WCAG22/#target-size-enhanced) provides a separate 44 × 44 CSS pixel AAA benchmark with exceptions. [Mobile display research](https://library.imaging.org/ei/articles/38/10/HVEI-223) treats screen illumination, background and surrounding light as distinct conditions. Test in shade and glare with the actual phone and gloves. No evidence here establishes an ideal gloved target size.
4. **Learning and experience.** [Tetzlaff et al.](https://www.sciencedirect.com/science/article/pii/S0959475225000660) synthesized 60 experimental studies with 5,924 participants. Learners with less prior knowledge benefited from greater guidance. [A review of procedural instruction](https://pubmed.ncbi.nlm.nih.gov/22235535/) distinguishes immediate task performance from later transfer. Keep the essential method visible, especially when the part changes. Let an experienced person skip an optional demonstration. A past service record does not establish expertise. Never hide a stop condition or change a procedure based on visit count.

## Screen-by-screen decisions

These are design proposals based on rendered screens and source inspection. The visits were seeded independently at Prepare. Home and Plan were inspected separately. The walkthrough did not benchmark user performance.

| Screen | Observed friction or useful behavior | Proposed change or behavior to protect |
|---|---|---|
| Home and Plan | The synthetic car had a missing Minder reading. Plan selected 11 tasks and offered one-job shortcuts. | Keep the quick path. Test whether the scope of the planned visit is recognizable before Prepare, especially with incomplete inputs. |
| Prepare | Rotation lists a missing kit. Oil shows part candidates with confirmation and quantity repeated on some lines. | Keep unresolved fitment visible before work. Show each quantity once. Do not introduce a setup questionnaire. |
| Rotation 1 | Both pattern alternatives and the arrow choice appeared even with the direction saved. | Lead with the applicable movement map. Keep tire setup in Settings. Never select an unknown pattern by assumption. |
| Rotation 2 | Video precedes the action. A tool count competes with an important stop condition. | Preserve the stop text. Test a specific tool at the action in place of the count. |
| Rotation 3–4 | Next is visible before the per-wheel controls for removal and installation. | Keep the map. Explicitly identify what the primary tap records, including whether it covers the whole set. |
| Rotation 5 | “Lower it slowly” and “Do the same at the other end” require reconstructing the subject and method. | Recheck against the source, name the end and object, and keep the method available on return. |
| Rotation 6 | At zero of four, Confirm torque begins at y = 994. Next begins at y = 776. The screen is 844 pixels tall. | Prioritize the outstanding corner and confirmation beside the existing spec. Keep the order diagram. Test footer wording below. |
| [Rotation 7](service-ux-evidence/rot6.png) | An example placard dominates the view despite saved pressures. Review records TPMS completion. | Lead with the destination and saved target. Keep the placard as reference. Treat calibration as a distinct claim. |
| [Under the hood](service-ux-evidence/oil0.png) | Numbered photo and rows support matching. A shortcut covers multiple unanswered checks. | Preserve matching numbers. Check whether users understand which unobserved areas a bulk action includes. |
| Oil 1–2 | The lift video opens on a wheel. A later location description extends behind the footer. | Match the opening view to the action. Keep the distinguishing feature visible beside the image. |
| Oil 3 | Three adjacent checkbox hit areas measure 42 × 50 CSS pixels. The neighboring text opens detail. | Try widening the hit area using existing padding. Measure unintended expansions and checks separately. |
| Oil 4 | The drain bolt row falls under the fixed footer on first view. | Remove redundant metadata before shrinking text. Preserve the specific fastener, washer and specification together. |
| [Oil 5](service-ux-evidence/oil5.png) | The guide includes the cover refit as the final row, below the initial viewport. The footer already invites lowering. | Make refitting apparent before leaving the raised work. Preserve the verified physical order. Do not infer refitting from a scroll. |
| Oil 6–7 | Lowering and the shared level check are distinct. The level check includes two jobs and a reset message. | Preserve one shared observation where applicable. Keep the decision about reset at its relevant action. |
| Tires 1–4 | Skipping each corner leaves it visibly uninspected. The current corner is repeated in the strip and heading. | Protect the missing-data behavior. Test reducing duplicate labels only if the corner remains unmistakable after interruption. |
| Review and History | One collapsed Done row can hide assumptions about multiple physical actions. | Fix the original action. Preserve honest unfinished work in Review and historical snapshots unchanged. Use the existing job and final reviews. |

## Implementation retest on 17 December

The disposable Camry visit started with no wheel record. The API rejected a completion request without one. After confirming removal, installation and lowering, the stored stages were all 3. Three individual torque confirmations left the right rear unresolved. Back, Next and a jump past torque left the original right front tire at stage 3 in its new right rear position. Review withheld Complete. Resume returned to torque. Undo made two corners outstanding. The last confirmation named the right rear, and initialization required its own action.

At 390 × 844, the CR-V oil filter screen showed the media, warning, combined kit and four checklist rows with specifications above the shared footer. Enlarged text wrapped without horizontal overflow. In the 340 px coolant test a photo and reload preserved the expanded line and tick. These are browser checks. They cannot establish comprehension or how a phone feels in a gloved hand.

| Work in the synthetic visit | What changed |
|---|---|
| Open the tools and parts for an oil filter | One row opens both lists. Both torque readings remain on the corresponding action. |
| Save an unassigned photo | No destination choice at capture. Two photos were assigned together, then one was reassigned after Finish. |
| Record a problem in a merged hood check | Review shows the saved observation before Next, with no extra Save finding tap or required note. |
| Leave a rotation partially torqued | Moving to review records zero additional wheels. Finishing the remaining wheel takes one named confirmation. |

## Physical phone trial


Reuse the footer. When nothing is checked, test **Confirm all four torqued**. When one is outstanding, test **Confirm right rear torqued** using the actual corner. When all four are explicitly confirmed, use **Next**. For two or three outstanding, show their identities on the existing map and spell out the remaining count on the action. Keep the existing steps list available to move on without making a claim. Check that navigating this way leaves the result unresolved. No dialog, additional checklist or mandatory per-wheel taps.

Run a matched simulated visit interrupted before the last corner. Ask the participant what a tap will record before they tap. Compare the answer, intended action and stored result. Repeat for zero, partial, complete, Undo, camera return and merged screens. Test removal, mounting, calibration and the oil refit independently. Do not assume the torque wording solves the other transitions.

Keep the selected tinted rows and matching circles fixed during the interruption test. Use equivalent tasks in different orders. Record wrong part, wrong corner, duplicate or skipped action, unintended taps, time to resume and need for a second look. Include green unfinished and red completed rows, a stop condition, large text, grayscale, light and dark. Test bare and gloved hands on a stationary phone task away from real work. A faster run with a mistaken confirmation fails.

## Retest the current review flow

Use a fresh disposable visit. Capture the draft before Review, after each job decision and after Finish. Keep these results separate from the original screenshots.

1. Advance without checking a substep. Inspect the wheel stages and evidence. Confirm that opening final review leaves the job unresolved.
2. Switch jobs without choosing an outcome. Return from the other job and verify the first job’s return point, checks and note. Dismiss the popup by × and by tapping outside.
3. Test Complete, Skipped, Deferred and Incomplete. Try blank notes and different job notes. Only Complete earns credit. A skipped job and a paused job must behave differently when finding the next job.
4. Try the final review shortcut with open work. Resolve the remaining job there. Confirm the finished record, PDF and history agree with the decisions and actual observations.

## Scope of the original walkthrough

The browser used intercepted API calls against disposable databases and temporary media. No live records were written. The later recheck waited for Prepare to finish loading. One rotation was finished in the disposable database. Oil and tire visits stopped at Review. This pass did not include a Camry walkthrough, physical handling, participant testing, vehicle-specific mechanical verification or an application change.

## Verification notes

The [oil filter step](https://garage.home.arpa/design-preview/live-oil.png) and [coolant checklist](https://garage.home.arpa/design-preview/live-coolant.png) are screenshots of the working guide with disposable data. The interactive study remains a design reference.

The CR-V test used synthetic targets of 34 psi at the front and 32 at the rear. All four post-rotation observations required a tap on the applicable target, with zero typed targets, setup prompts or filing choices during the job. Save and quit returned to the selected right rear corner. The record still showed no TPMS confirmation. A separate tire inspection retained the different initial and adjusted readings. The capture test assigned two photos together and changed one assignment on the finished visit.

A merged Camry oil and fluid check used one dipstick screen. Closing review by × and tapping the backdrop both left the jobs unresolved. Complete and Incomplete applied independently. A CR-V visit with two filter jobs retained separate notes in the generated PDF and CSV. Correcting one note after Finish preserved the other.

The regression checks live in `tests/finish-cancel.integration.ts`, `tests/photo-capture.integration.ts`, `tests/rotation-screens.test.ts` and `tests/visit-plan.test.ts`. They use intercepted browser API requests or in-memory fixtures. The guarded database scripts use disposable media stores.
