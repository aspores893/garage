# Measured phone workflows

## Checkpoint 01 to Checkpoint 02

A scripted browser used 390 × 844 CSS pixels and a disposable database for each release. Each column shows Checkpoint 01 followed by Checkpoint 02. An edit is a field fill or file choice. A control counts as outside the work area if its top is above 60 px or its bottom is below 785 px immediately before the interaction. This estimates the reach and scrolling burden of the layout. The browser can scroll a control into view. Timing includes action waits on the test machine.

| Task | Clicks | Field edits | Outside work area | Browser time (ms) |
|---|---:|---:|---:|---:|
| Start an oil and filter session | 2 → 2 | 0 → 0 | 0 → 0 | 330 → 374 |
| Build Honda B167 | 1 → 1 | 1 → 1 | 0 → 0 | 195 → 166 |
| Prepare the Camry 80,000-mile service | 4 → 3 | 0 → 0 | 3 → 2 | 337 → 203 |
| Find the Honda AWD CVT fluid specification | 1 → 1 | 0 → 0 | 0 → 0 | 182 → 116 |
| Record depths and cold pressure on four tires | 8 → 8 | 8 → 8 | 8 → 2 | 735 → 728 |
| Finish a session and generate its PDF | 2 → 2 | 0 → 0 | 2 → 0 | 425 → 313 |
| Measure both front brakes | 2 → 2 | 4 → 4 | 4 → 2 | 242 → 192 |
| Resume an interrupted session | 1 → 1 | 0 → 0 | 0 → 0 | 129 → 98 |
| Record and photograph a damaged CV boot | 4 → 4 | 2 → 2 | 3 → 2 | 300 → 324 |
| Compare an earlier photo from the open photo panel | 2 → 2 | 0 → 0 | 0 → 0 | 181 → 109 |
| Review and resolve a finding | 3 → 3 | 0 → 0 | 1 → 0 | 312 → 195 |

The Camry interval updates when chosen. The four-tire case needs the same deliberate choice and readings for each tire. Six fewer controls fell outside the work area on that path. Brake measurements and session completion also had fewer off-screen controls. The oil-start and CV-photo timings varied in the other direction. Each timing is one run and cannot establish a change in human task time.

The content audit measures the words and height of 36 named screen states, including full instructions, open forms, error recovery, photographs and the printable summary. [Content review](CONTENT-DESIGN.md), [screen measurements](../evidence/content-review/measurements.csv), [Checkpoint 01 actions](../evidence/workflows-after.json), [Checkpoint 02 actions](../evidence/workflows-content.json)

## Original delivery to Checkpoint 01

The browser opened the previous build and the redesigned build at 390 × 844 CSS pixels against disposable PostgreSQL databases. Each row covers one scripted path. An edit is a field fill or file choice. A control outside the central work area is a geometric proxy for scrolling. Timing includes browser action waits. These measurements exclude physical maintenance, visual search, keyboard typing speed and human decision time.

| Task | Clicks before → after | Field edits | Outside work area | Browser time (ms) |
|---|---:|---:|---:|---:|
| Start an oil and filter session | 6 → 2 | 0 → 0 | 3 → 0 | 2344 → 330 |
| Build Honda B167 | 2 → 1 | 1 → 1 | 0 → 0 | 209 → 195 |
| Prepare Toyota 80,000-mile service | 4 → 4 | 0 → 0 | 3 → 3 | 342 → 337 |
| Reach Honda AWD CVT specification | 2 → 1 | 1 → 0 | 1 → 0 | 228 → 182 |
| Four tires with three equal measured depths per tire | 8 → 8 | 16 → 8 | 12 → 8 | 763 → 735 |
| Finish and generate PDF | 2 → 2 | 0 → 0 | 2 → 2 | 928 → 425 |
| Measure both front brakes | 4 → 2 | 4 → 4 | 2 → 4 | 275 → 242 |
| Resume | 1 → 1 | 0 → 0 | 0 → 0 | 94 → 129 |
| Record damaged CV boot and upload photo | 4 → 4 | 2 → 2 | 1 → 3 | 257 → 300 |
| Open and close earlier comparison photo | 2 → 2 | 0 → 0 | 0 → 0 | 149 → 181 |
| Resolve an existing issue | 7 → 3 | 0 → 0 | 2 → 1 | 1520 → 312 |

The new visual guidance increased off-screen encounters during brake measurement and CV photography. Equal-depth entry saves eight field fills across four tires. Each equal-depth action is deliberate, and users can enter uneven values separately. The fluid shortcut exposes the specification in the page. The script checks DOM visibility, which can include text below the viewport.

Raw observations are in `evidence/workflows-before.json` and `evidence/workflows-after.json`. The after run used the checkpoint's production runtime. The rotation interaction test covers state and persistence. There is no comparable measured baseline for a workflow the old build did not support.
