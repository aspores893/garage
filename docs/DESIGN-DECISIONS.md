# Design decisions for independent review

Checkpoint 02 adds six research-to-design decisions about headings, hints, labels, terminology, error recovery and text equivalents for diagrams. Each has a place to inspect the implementation. [Content design register](CONTENT-DESIGN.md)

## Checkpoint 01

| Evidence or observation | Decision in this checkpoint | Where to inspect |
|---|---|---|
| Fitts’s pointing model relates travel and target size. Parhi et al. investigated one-handed thumb input. | Keep the wheel map’s four buttons stationary while the selected destination and action change. Use a persistent primary control for the ordinary walkthrough. | Rotation workspace, mobile tire screenshots. [MacKenzie](https://www.yorku.ca/mack/hci1992.pdf), [Parhi et al.](https://doi.org/10.1145/1152215.1152260) |
| Choice reaction time depends on alternatives and their predictability. The diagram already contains the destination. | Select a tire once. Offer the next valid movement for that tire. Retain the action text alongside the arrow for keyboard and low-vision use. | CR-V movement sequence. [Hick, 1952](https://doi.org/10.1080/17470215208416600) |
| Spatial alignment between instructions and the physical task helps people locate components. | Use a front-facing orientation for both vehicle outlines, track the original corner identity, and show destination-specific labels for installation and torque. | Wheel diagram and frozen report. [Henderson and Feiner](https://www.cs.columbia.edu/graphics/projects/armar/pubs/hendersonFeinerTVCG2011.pdf) |
| WCAG redundant entry guidance and the baseline tire benchmark both identified unnecessary re-entry. | Save setup once for the installed set. Allow deliberate same-depth entry within one tire. Each pressure and condition remains an observation at its own wheel. | Setup revisions, tire workflow counts. [W3C](https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html) |
| Stable context helps resume interrupted work. | Persist active corner, movement stages and set identity together. The draft can return to the same wheel after reload. | Rotation browser test. [Interruption study](https://pubmed.ncbi.nlm.nih.gov/16938050/) |
| Consumer service trackers accept owner-reported work. Digital inspection tools preserve evidence beside findings. | Keep receipt-based history available for shop rotations without claiming the shop’s tire movements. Pair condition notes and photos with the original corner during a guided rotation. | History, inspection, rotation. [CARFAX](https://support.carfax.com/article/can-i-add-a-diy-service-into-carfax-car-care/), [Shopmonkey](https://support.shopmonkey.io/hc/en-us/articles/38743049848852-Perform-Inspections) |
| Toyota p. 455 and Honda p. 603 depict different patterns. An aftermarket fitment may have different restrictions. | Derive arrows from the exact model, verified compatible original wheels, matching axle sizes and direction marks. Leave an unknown or incompatible set pending. | Domain rotation tests and manual links. |
| The user’s garage inventory is personal and shared across two cars. A list of owned tools alone cannot confirm safe support for today’s job. | Save equipment and quantity once across both cars. Check the requirements for this four-stand workflow and obtain a deliberate, session-specific confirmation of the actual support state. | Shared equipment editor and support gate. |

The broader evaluation and professional product comparisons are in [GARAGE-UX.md](GARAGE-UX.md).
