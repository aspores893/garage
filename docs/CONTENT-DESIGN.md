# Content design review

A person holding a wheel needs to know where it goes and how to record the move. In Checkpoint 01 the phone named the vehicle three times, described the selected route in several places and placed the confirmation below the map. Checkpoint 02 puts the selected route beside **Mark as moved**. The map identifies all four tires, shows their states and stays in place when a different tire is selected. The factory torque is visible once.

## Walkthrough and editing passes

I used two running releases, each backed by a separate disposable PostgreSQL database. I stepped through each screen in the context of the work that led to it. For example, entering the second tire followed an actual measurement and explicit acceptance of the first. Comparing boot photos required two dated records at the same position. The test photographs are plain color samples. The automotive reference photographs shown in the guide have separate provenance.

The baseline covered 36 screen states. I examined the heading, active vehicle, labels, diagram, status, instructions and primary action together. A first edited build covered 29 states. That pass exposed a clipped pressure label, duplicate inspection shortcuts, repeated introductions in figures, and field guidance repeated for each reading. A second edit addressed those issues, the remaining purchasing and resolution forms, validation, the print preview and the generated report. The final walkthrough revisited all 36 states. Two of the states are desktop views of mobile tasks. A separate production test exercised both themes and additional widths.

| Where | What got in the way | What the user sees now |
|---|---|---|
| Garage and vehicle switch | An eyebrow, model heading, full configuration and a next-action label competed with the actual action. The inspection shortcut repeated the first-use action. | Both cars are visible on the home screen. The selected car has one next action, such as **Start inspection** or **Resume session**. An incomplete service history and unconfirmed mileage stay visible when they matter. The other vehicle’s summary distinguishes items with missing history from confirmed due service. |
| Oil change and rotation planning | A person who had already chosen a job was asked to consider unrelated scheduling controls. | The chosen job opens with mileage, work and preparation. On a first oil-service step, access and the relevant instructions take precedence over session metadata. |
| Honda and Toyota scheduling | B167 produced a long series of entries with a repeated reason and manual citation. Changing a Toyota interval required another command. | Each Minder character has one meaning in a short list. The work below is grouped by physical phase. Correcting an invalid code removes the obsolete selection. Choosing the Toyota interval updates its plan immediately. |
| Parts and specifications | Sources and procedure cards repeated the same fluid or oil specification. Shopping feedback was easy to miss. | Specifications sit together under the procedure name, with their source. Service instructions expand into numbered actions. Preparation shows quantities, stock and the amounts to buy. Adding the shortage gives feedback at the control. |
| Vehicle setup and rotation | Internal tire identity, movement, wheel position and support explanations crowded the next control. | The setup form asks for facts needed to establish fitment. The map carries wheel position and movement state. **Confirm safe support**, **Mark as removed**, **Mark as moved**, **Confirm torque** and **Finish rotation** describe distinct commitments. A door-placard prompt appears when cold pressures are unknown. |
| Repeated tire and brake inspection | The first and later wheels repeated the same instructions. Several tread fields interpreted the same group of readings. The user had to work out which wheel was active. | The wheel layout identifies the position. The first wheel includes visual and mechanical guidance. Later wheels retain the measurements and can reopen the guide. The three tread readings share one interpretation. The owner decides the condition for each wheel. |
| Boot condition and photographs | The controls explained that photos were optional and showed empty image slots. Credits competed with signs of damage. | The boot diagram, normal appearance and signs of trouble sit beside the condition choice. A concerning result opens notes and a finding action. Dated photos can be compared and enlarged. The source and license remain available with each educational photo. |
| History, findings and stock | Resolving an issue exposed a general-purpose record editor. An empty list, an add prompt and an open editor could all appear at once. | A resolution asks for its date, the related repair and an optional repair note. The original observation survives. **Log past work**, **Receive purchase**, **Confirm receipt** and **Add expense** lead to the corresponding forms. |
| Session review and recovery | Multiple progress indicators and form labels concealed the difference between completing a task and saving it. Validation could surface a database or schema term. | Review describes outstanding work separately from save status. A finished session shows its facts as text. Errors identify the field or correction when known. Draft recovery gives the owner actions for the saved and local copies. |
| Printable summary and frozen PDF | A service without inspection results resembled a multipoint inspection. A short report could leave the identity of unchecked parts ambiguous. | Service-only work has a service summary. Inspection reports name the component, position, condition and next action. A wheel table names units and missing readings. Long lists of identical unchecked positions can identify the single exception. |

## Research-to-design decisions

| Professional guidance | Decision in the product | Check in the running application |
|---|---|---|
| A heading can also establish a form question, avoiding a separate label that poses it again. [GOV.UK labels, legends and headings](https://design-system.service.gov.uk/get-started/labels-legends-headings/) | Use the current task as the workspace heading. Keep the selected vehicle in the switcher and the selected wheel in its spatial control. Preserve programmatic names for inputs and buttons. | Compare the movement screens and inspect the selected wheel and action in the accessibility tree. |
| Task-list hints should earn their place. Excessive hint text also increases the amount a screen reader announces. [GOV.UK task lists](https://design-system.service.gov.uk/components/task-list/) | Remove repeated scheduled reasons, source citations and zero-count categories from plan rows. Retain the code explanation, work phases, source access and pending items. | Enter B167, then change its last character to an invalid one. Inspect the explanation and the selected work in both states. |
| Buttons should describe the next action with a brief active verb, adding an object where it improves clarity. [Microsoft Fluent 2 buttons](https://fluent2.microsoft.design/components/web/react/core/button/usage) | Name the commitment on the wheel button. Give the route its own adjacent line, also associated programmatically with the action. Distinguish **Confirm torque** from **Finish rotation**. | Select another wheel and reload an in-progress rotation. Both the map and the button follow the saved tire. |
| Product terminology gains value through consistent words for the same thing. [IBM Carbon content foundations](https://www.carbondesignsystem.com/building-blocks/foundations/content) | Use wheel names and human-readable outcomes across working screens and reports. Use “finding” and “repair” for their separate records. Show “In progress”, “To do” or a recorded result where appropriate. | Follow a damaged boot from an inspection to its resolution and a report. |
| An error needs to explain the correction in the vocabulary of the task. [GOV.UK error messages](https://design-system.service.gov.uk/components/error-message/) | Handle invalid Minder codes at the field. Use measurement names and bounds for out-of-range values. Keep the user’s observations available during recovery. | Try B16X and an out-of-range tire reading. Reload a saved draft and inspect its values. |
| A complex image needs a text equivalent for important relationships. [W3C WAI complex images](https://www.w3.org/WAI/tutorials/images/complex/) | Use arrows and a vehicle outline for scanability. Pair them with named wheel buttons, status and a selected route. Distinguish original diagrams from educational photographs taken on other vehicles. | Inspect the visible route and the accessible description for the action. Review the tread figure, captions and credits beside measurements. |

The earlier decision register covers one-handed target acquisition, interruptions, redundant entry and the automotive product comparisons. [Design decisions](DESIGN-DECISIONS.md) and [garage UX research](GARAGE-UX.md)

## Observed differences on a phone

| Screen state | Words in Checkpoint 01 | Words in Checkpoint 02 | Main height before / after, CSS px |
|---|---:|---:|---:|
| Chosen oil service, planning | 67 | 22 | 1,232 / 772 |
| B167 plan | 270 | 128 | 2,716 / 1,749 |
| Tire removed and ready to move | 106 | 47 | 1,174 / 791 |
| Second tire | 131 | 62 | 1,518 / 1,071 |
| Search for the Camry oil specification | 146 | 71 | 1,218 / 772 |
| Open the full oil service instructions | 517 | 479 | 3,021 / 2,467 |
| Compare two boot photographs | 219 | 133 | 2,207 / 1,666 |
| Resolve a finding | 60 | 20 | 1,318 / 772 |
| Session review with the printable service summary open | 84 | 99 | 1,692 / 1,647 |

The print preview grew by 15 words. It now identifies the route and state of each tire in the interrupted rotation. The full oil instructions still contain the mechanical sequence, tools, applicability, and final checks. Shorter labels were only one part of the edit.

The word counts cover rendered text in the full main region at each state, including content below the fold. They exclude navigation outside main, hidden or collapsed nodes, MUI outline legends, clipped accessibility-only text and lettering inside external image files. Counts include punctuation-attached words and numbers. Height is the main region in CSS pixels. An open disclosure was measured after its transition finished. Different content, such as the owner’s notes or the current save state, can change the counts. The screenshots show the viewport at the top of each state. No participant timing, physical maintenance, phone keyboard or assistive-technology user study was conducted.

The complete measurements and named screenshot pairs are in [the evidence directory](../evidence/content-review). The separate action benchmark measures eleven full or partial task paths and defines their starting states. [Workflow measurements](USABILITY.md)

## Reproduce the review

Use a disposable, empty instance of each release. The script creates synthetic sessions, settings, purchases, findings and photos. Set the test URL explicitly.

```bash
GARAGE_TEST_URL=http://127.0.0.1:3207 node scripts/review-content.mjs after
```

Run the same script with `before` against Checkpoint 01. `GARAGE_CHROMIUM` can point to a Chromium executable. `GARAGE_REVIEW_DIR` changes the output directory. Each run saves a JSON file of actual screen text and metrics, plus viewport screenshots. The source package contains selected screenshot pairs and a compact CSV of all states. [Walkthrough script](../scripts/review-content.mjs)
