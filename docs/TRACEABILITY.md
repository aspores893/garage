# Requirements traceability

Checkpoint 02 covers the rendered content and workflow revisions below. A pass applies to its stated scope. The original product acceptance criteria, including remaining partial and blocked work, follow the checkpoint checks. The private-network deployment amendment supersedes the original login requirement. [Original handoff](ORIGINAL-HANDOFF.md)

## Checkpoint 02 content requirements

| Requested outcome | Implementation and verification | Result |
|---|---|---|
| Screen-level editing and research-to-design decisions | 36 baseline and release states, 29 intermediate states and six design-system decisions connected to actual controls. [Audit](CONTENT-DESIGN.md) | Passed for the reviewed workflows. |
| Compact vehicle and plan context | Fleet distinguishes missing history from confirmed due service. A regression check verifies the empty Honda history in the fleet endpoint and home screen. Code editing clears stale plans. The Camry interval requires one fewer click. [Workflow measurements](USABILITY.md) | Passed for the two configured vehicles. |
| Accessible, deliberate physical actions | Wheel buttons expose names and states. The active route describes the movement button. There is one visible torque value and each wheel requires confirmation. The app resumes the selected wheel after reload. [Rotation test](../tests/rotation.spec.ts) | Passed in Chromium. Real phone and screen reader use remain open. |
| Automotive guidance and repeated measurements | First tire shows its visual method. Further tires can reopen it. Thresholds, notes, previous measurements and photographs stay accessible. An uninspected wheel remains explicit in the record. [Inspection tests](../tests/garage.spec.ts) | Passed on the tested tire, front-brake and CV-boot paths. |
| Findings, purchasing and recovery copy | Open, resolve and link a finding, receive a purchase, add expense, recover offline edits and handle a measurement error in everyday terms. [Screen evidence](../evidence/content-review), [action tests](../tests/garage.spec.ts) | Passed for the exercised paths. |
| Honest report contents and integrity | Inspection and service-only layouts, unchecked positions, measurement units, separate revisions and frozen files. The correction test checks both stored notes and downloaded PDF bytes. [Sample](../evidence/sample-multipoint-inspection.pdf) | Passed for the sample, correction and restored revisions. |
| No replacement database or media | Three migration files match Checkpoint 01 byte-for-byte. Two previous databases were restored separately. Uploaded photo variants, setups, rotation and report revisions survived. [Verification](VERIFICATION.md) | Passed on native PostgreSQL. The Homebase Compose run is open. |

## Original product requirements

| Handoff ID | Implementation and evidence | Status and remaining work |
|---|---|---|
| UX-01 | Two preset vehicles, vehicle home, settings and saved installed equipment. Mobile and desktop captures and browser vehicle switch. | PASS for the two-car scope and observed setup. Vehicle hero photos remain optional future work. |
| UX-02 | B167, Toyota milestone, combined preparation list, manual task selection and ordered dependencies. Browser benchmarks and domain tests. | FAIL. Shared preparation quantities work. Combined wheel-removal scheduling, verification of all inter-task constraints and comparable quote estimates remain partial. |
| UX-03 | Resume, local draft queue, required values and per-wheel rotation state. Browser tests exercise reload, network interruption, finish and retry. | FAIL. Core recovery passed. Physical wake lock, all deferral paths, interrupted uploads and concurrent editing need further coverage. |
| UX-04 | Guide images, explicit conditions, measurements, photos and same-position comparisons. Browser inspection and rotation tests. | FAIL. Broader exact-vehicle imagery and physical-phone capture coverage remain open. |
| UX-05 | Filtered history, trends, correction snapshots, diagnostics, separate finding and resolution links. Browser issue benchmark and native restore. | FAIL. Broader diagnostics, structured freeze frame and lifecycle testing remain incomplete. |
| UX-06 | Shared equipment, inventory, quantities, purchasing and receiving, consumption, explicit cost and user quotes. Unit and browser stock tests. | FAIL. Compatibility and part selection still require owner/VIN confirmation. Purchase and calibration workflows need deeper testing. |
| UX-07 | Scoped library, specification index, source links and vehicle settings. Workflow benchmark for AWD CVT fluid. | FAIL. Full parts/manuals management and configurable units and thresholds are open. |
| UX-08 | Light and dark captures at 360, 390, 768 and 1440 px. Rotation reviewed at 390 and 1200 px. | PASS for exercised viewports and tasks. |
| UX-09 | Named conditions, labeled measurements and wheel controls, focus handling and dashboard axe. | BLOCKED for complete verification. Manual screen reader, zoom and physical keyboard checks remain open. |
| SCH-01 | U.S. gas AWD Maintenance Minder decoding. Parser tests and B167 browser flow. | PASS for observed code handling and tested mappings. |
| SCH-02 | Annual oil and 36-month brake logic with independent use conditions. Domain tests. | FAIL. Reset lineages and complete live exception scenarios need more coverage. |
| SCH-03 | Toyota printed milestones and independent coolant recurrences. Page-by-page source mapping and domain tests. | FAIL. Full independent item audit and earlier/late completion scenarios remain open. |
| SCH-04 | Unknown, deferred, repeated coolant and future-dated exclusion. Domain tests. Overview reads all scheduling history. | FAIL. Full correction matrix and large-archive stress test remain open. |
| LIB-01 | Scheduled catalog, expanded oil and filter steps, structured reference cues and specialized rotation. | FAIL. Several advanced procedures still rely on factory documentation. |
| LIB-02 | Source-linked specifications and fitment boundaries. [Automotive register](AUTOMOTIVE.md). | BLOCKED on exact part numbers and service limits without installed/VIN/build-specific information. |
| LIB-03 | Local original schematics and licensed educational images in the actual workflows. [Image register](IMAGE-COVERAGE.md). | BLOCKED for complete exact-fitment photos and condition pairs. |
| LIB-04 | Source links and gates for lifting, support, hydraulic and fluid level work. Manufacturer-specific rotation and final checks. | BLOCKED on additional VIN/build-specific shop documentation and a verified physical support setup. |
| LIB-05 | Versioned procedure snapshots and checksum-locked migrations. Legacy snapshot fingerprints matched after upgrade. | PASS for tested 002-to-003 upgrade. |
| MEDIA-01 | JPEG/PNG/WebP, orientation correction, variants and metadata removal. Unit and browser upload checks. | PASS for supported formats and tested server. |
| MEDIA-02 | Persistent attachments by vehicle and location, with historical comparison and tracked tire identity. Native restore and browser tests. | FAIL. Physical camera testing and rotation-photo continuity across subsequent sessions need more coverage. |
| MEDIA-03 | Format, pixel, size and path checks. Synthetic invalid-image tests and normalized file verification. | FAIL. Concurrent processing and interrupted-write cleanup need stress testing. |
| MEDIA-04 | Earlier photo query supports offset and small page sizes; HEIC fallback is explicit. | PASS for scoped paging and documented supported formats. HEIC conversion remains user-managed. |
| PDF-01 | Downloadable Letter report, conditions as text, wheel measurements and rotation section. Report sample, unit and browser tests. | PASS for exercised report paths. |
| PDF-02 | Selectable text, embedded fonts, pagination and optional cost/photo output. Unit and browser fixtures. | PASS for exercised layouts. PDF tagging and broader character support remain open. |
| PDF-03 | Frozen reports and revision records. Later correction does not replace the prior PDF file. Restore matched original PDF bytes. | PASS. A finished session was corrected and generated revision 2. Revision 1 retained its original PDF bytes and note. Revision 2 stored the corrected note and a different PDF. |
| ENG-01 | Next.js, MUI, TypeScript, PostgreSQL and Drizzle. Lint, strict types and clean production build. | PASS for executed checks. |
| ENG-02 | Transactions, revision checks, migration replays, rotation invariants, idempotent completion and stock movements. | PASS for exercised database and API paths. |
| ENG-03 | Owner-approved private single-user access, loopback defaults, typed validation and bounded uploads. | PASS for private-network scope. |
| ENG-04 | Client history paging and server photo paging. No overview limit truncates old schedule inputs. | FAIL. Overview still transfers full archives. Compact separate server pages, load tests and query tuning remain open. |
| OPS-01 | Frozen install and production standalone against PostgreSQL 17.12. Docker packaging supplied. | BLOCKED for Docker build and Compose execution because the environment has no Docker engine. |
| OPS-02 | Next.js and PostgreSQL restarted with restored service records and media. | PASS for verified standalone restart. |
| OPS-03 | Native PostgreSQL custom dump, media archive, checksums, fresh restore and HTTP byte verification. | BLOCKED for the Compose wrappers. Native database and media round trip passed. |
| OPS-04 | Homebase setup, private bind, upgrade/rollback and exported data. | PASS for shipped documentation and exercised ready/export routes. |
| REL-01 | Source, frozen lockfile, migrations, Docker files, test evidence, sample, research and documentation. | PASS for checkpoint archive integrity and clean build. Project-wide content gaps are stated above. |
| REL-02 | Responsive evidence, baseline and after benchmark, verification and open gaps. | PASS for checkpoint evidence. |

## Continuation checks

| Requested checkpoint priority | Evidence | Remaining boundary |
|---|---|---|
| Persistent vehicle and garage configuration | Browser saves fitment from the blocked rotation screen and confirms the equipment list is shared. Stale configuration writes are rejected. | Installed oil/filter and battery preferences are basic notes or part numbers. Automatic catalog matching stays open. |
| Spatial tire rotation | Domain tests cover the two manufacturer patterns, fitment refusal, untracked shop rotation and physical tire continuity. Browser test completes the CR-V path, resumes at the selected tire and rejects invalid completion-state correction. | Four-stand DIY recording path only. Camry map and directional rules are covered in domain tests. Physical fitment, equipment and support must be verified on the vehicles. |
| Contextual inspection | Measured tire and brake workflows and earlier-photo upload/comparison. | Additional specialized activity interfaces and exact-fitment imagery are deferred to review. |
| Scheduling and archive compatibility | Native 002-to-003 restore preserves old procedure/work payloads and media. Overview has no fixed truncation. | Split database queries for scheduling and paginated history as the archive grows. |
| Independent review | Source ZIP, implemented code, tests, photos/examples, screenshot evidence and remaining priorities. | This is the agreed review checkpoint. Final acceptance remains tracked by criteria above. |
