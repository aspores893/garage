# Editorial research

Reviewed December 4, 2026. This is a writing study. The existing automotive library, its source register and its vehicle-specific integration records remain the authority for maintenance facts. The review began with the repository entries `T-OM`, `T-GUIDE`, `H-OM`, `H-MM` and `H-OM-TEXT`, then compared the writing on the actual manufacturer pages. [Source register](../../research/automotive/sources/source-register.md) · [Schedule crosswalk](../../research/automotive/maintenance/schedules.md) · [Visual integration handoff](../../research/photography/handoff/CODEX-PRACTICAL-INTEGRATION.md)

## Manufacturer observations

| Material reviewed | What the author does |
| --- | --- |
| Toyota 2021 Camry Hybrid Owner’s Manual, printed pp. 441–450 | The engine-compartment figure uses short part names and cross-references. The oil check states the surface, warm/off condition and wait before the numbered dipstick actions. The drawing labels the range for interpreting the reading. Instructions for adding oil follow as a separate conditional action with its tool and oil selection. The warning about hot coolant names the affected caps, pressure and burn risk. Separate notices address coolant mix, spills and property damage. [Toyota manual hosted by Toyota](https://www.toyota.ca/content/dam/toyota/documents/manuals/en/OM06188U/OM06188U.pdf#page=443) · [Reviewed page transcription](https://www.carmanualsonline.info/toyota-camry-hybrid-2021-owners-manual-in-english/45) |
| Toyota coolant illustrations CTH73BT078 and CTH73BT079, printed p. 447 | The drawings pair an engine-bay location with an enlarged reservoir. Numbered callouts match short names for the cap and markings. The engine and inverter figures are separate, so `F/L` and `FULL/LOW` remain tied to their respective reservoirs. [Rendered manufacturer page](https://www.carmanualsonline.info/img/14/42473/w960_42473-446.png) |
| Toyota 2021 Camry Hybrid Warranty & Maintenance Guide, printed p. 40 | Interval headings combine miles and months. Rows start with distinct verbs, including inspecting, replacing and rotating. Additional maintenance sits below the ordinary checklist under specific operating conditions. One mileage heading can include a replacement absent from the adjacent interval. The page scan was necessary because the mirror’s text extraction drops most checklist text. [Rendered manufacturer maintenance log](https://www.carmanualsonline.info/img/14/42477/w960_42477-41.png) |
| Toyota 2021 Camry, Camry AWD and Camry Hybrid Quick Reference Guide, printed p. 11 | Individual engine diagrams use concise part labels for identification. The page gives basic orientation and sends the owner to the maintenance guide for scheduling. [Toyota quick reference guide](https://assets.sia.toyota.com/publications/en/om-s/OM21K1QRG/pdf/OM21K1QRG.pdf#page=13) |
| Honda 2021 gasoline CR-V Owner’s Manual 31TLA640, printed pp. 575, 578–585 and 596–603 | The underhood map and oil check identify parts by shape, location or color. Honda places a different wait beside its oil check. The coolant section puts the approved premix before the procedure, gives the observed marks in the branch for adding coolant, and pairs the scalding warning with cap removal. Its rotation section labels drawings by tire markings and names the TPMS action after rotation. [Honda manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/ATLA2121OM/enu/ATLA2121OM.pdf) · [Reviewed maintenance chapter](https://www.manualzz.com/doc/o/1n77v2/honda-cr-v-2021-owner-manual-maintenance) |
| Honda 2021 CR-V Maintenance Minder System, PDF pp. 2–5 | The status table ties displayed oil life to a maintenance state. Main items and sub-items pair codes with tasks. Exceptions stay attached to the affected service, including the oil time fallback and particular driving conditions. US and Canadian tables are distinct. [Honda Maintenance Minder](https://owners.honda.com/utility/download?path=/static/pdfs/2021/CR-V/2021_CR-V_Maintenance_Minder_System.PDF) |

Toyota is the voice model for routine directions, component labels and scheduled work. Honda supplies an equally useful example of conditional maintenance and options tied to installed hardware. The source pages also contain repeated running headers, print cross-references, dealer language and dense footnotes. Those conventions serve the books. In the app the vehicle selector, section heading, annotated photo and current step can supply the same orientation. Keep a specific exception or consequence beside the action it changes.

## Interface research

| Guidance reviewed | Application in the garage |
| --- | --- |
| Material Design Writing and Errors | Use short, predictable labels, plain words and a verb for an action. Name what failed and give the recovery when known. Let the field and error placement identify the affected input. [Writing](https://m1.material.io/style/writing.html) · [Errors](https://m1.material.io/patterns/errors.html) |
| Material 3 typography | Headings, labels and body text have distinct roles. A visible task heading can carry the context while a label identifies a control or value. Keep the reading and its unit together for quick scanning. [Applying type](https://m3.material.io/styles/typography/applying-type) |
| Nielsen Norman Group usability heuristics and progressive disclosure | Prefer recognition and contextual help. Keep the part, physical position, tool and relevant reading visible during work. Put reference editions and secondary explanations one tap away. Keep the current hazard and active requirement in the step. [Usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) · [Progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) |
| Microsoft Writing Style Guide | Lead with the information needed first, use parallel headings, omit redundant introductions and start steps with imperatives. Put location first when ambiguity matters. [Scannable content](https://learn.microsoft.com/en-us/style-guide/scannable-content/) · [Step-by-step instructions](https://learn.microsoft.com/en-us/style-guide/procedures-instructions/writing-step-by-step-instructions) |
| W3C WAI image guidance | Supply text equivalents for informative views, measurements and controls. Use empty alt text for redundant decorative images. Give a complex rotation diagram a usable text equivalent for the movement it communicates. [Alt decision tree](https://www.w3.org/WAI/tutorials/images/decision-tree/) |

## Homebase Garage decisions

- Keep the current physical action and any prerequisite close together. Someone holding a tool or checking a phone with gloves on should be able to resume the step without searching earlier screens for a setting, value or condition.
- Use diagrams and photos for location, orientation and condition differences. Use text for the action, positioning, stop condition or applicable specification. A photo caption adds which part, which view or which observed feature matters. Show an applicability note when a compatible reference differs from the actual vehicle.
- Keep Toyota schedule milestones, Honda’s observed codes and owner-selected intervals independently identifiable. Use explicit history states and preserve incident details, source context and original terms where necessary for an exported record.
- Preserve exact values and units, boundary words such as *at or below*, and distinctions between capacities, actual readings and targets. Keep the difference between an observed finding and work recorded without an inspection.
- Edit in the rendered workflow. Remove whole redundant introductions when labels and controls already carry the meaning. Keep complete instructions where part identification, sequence, measurement or safety require them.

## Original examples

These editorial examples illustrate the approach. The application’s vehicle-specific records control actual procedures.

| Situation | Before | After |
| --- | --- | --- |
| Odometer form | Enter your vehicle’s current odometer reading to get started. | Current odometer |
| Section above a labeled lift figure | Use the diagram below to identify the correct lifting points. | Lifting points |
| Checking a boot | Take a moment to carefully look at the boots to make sure they’re in good condition. | Inspect the CV joint boots for cracks, tears and grease leakage. |
| Reservoir figure | This image illustrates the coolant tank and its different markings. | Inverter coolant reservoir, FULL and LOW marks |
| Hot coolant | Be extremely careful whenever you work near the cooling system. | Let the system cool before opening the cap. Pressurized coolant can cause severe burns. |
| Stale service draft | There was a problem updating your maintenance session. | This service was updated elsewhere. Reopen it to continue. |

Research completion check. Reviewed actual Toyota schedule and illustration page images alongside their text or crosswalk, Honda’s US Minder table and maintenance chapter, and primary UX guidance. Observations above identify the source and the Homebase Garage decisions are recorded separately. Application copy was untouched during this phase.

## Mobile visual guides

- The iFixit guide separates vehicle access, locating the drain plug, draining and refilling. Its authoring guidance pairs a short action with its own photos and highlights the part when needed. Garage uses the vehicle’s existing references at the relevant step and groups longer jobs by their mechanical phases. [iFixit CR-V oil-change guide](https://www.ifixit.com/Guide/2012+2013+2014+2015+2016+Honda+CR-V+Oil+and+Oil+Filter+Replacement/134685) [iFixit guide-writing guidance](https://www.ifixit.com/Info/Writing_Guides)
- GOV.UK recommends disclosure controls for help that only some readers need. Garage puts alternate CVT pump instructions behind the failure condition and keeps routine instructions, fluid checks and warnings visible while doing the work. [GOV.UK Details](https://design-system.service.gov.uk/components/details/)
- W3C’s reflow guidance uses a 320 CSS pixel reference width. Its enhanced touch-target guidance uses 44 CSS pixels. Garage uses full-width step choices, large photo arrows and zoom controls, and smaller but adequately spaced image position buttons. [W3C reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow) [W3C enhanced target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html)
