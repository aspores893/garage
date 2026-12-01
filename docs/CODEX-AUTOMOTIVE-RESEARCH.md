# Automotive research handoff

## Scope and authority

US 2021 Toyota Camry Hybrid LE (2.5L A25A-FXS hybrid, FWD); US 2021 Honda CR-V gasoline 1.5L turbo AWD CVT, trim unknown. Exact VIN/build, actual tire/wheel configuration, installed replacements, placard pressures and current mileage are owner-confirmed data, not inferred from trim or example fixtures. Distinguish Toyota hybrid from conventional Camry and Honda gasoline AWD from hybrid or non-US variants.

Begin with `AUTOMOTIVE.md`, `ORIGINAL-HANDOFF.md`, `IMAGE-COVERAGE.md`, `src/content/sources.ts`, `src/content/catalog.ts`, `src/content/field-guide.ts` and `src/content/photo-credits.json`. These are substantial existing research and content leads, not a complete validated factory manual. Keep the original register; add targeted new records as needed. Phase 0 requires comprehensive coverage of all routine maintenance across both cars; reuse valid existing work and fill actual gaps. Do not repeat verified research or ask the owner to certify procedures. Follow `CODEX-PHASE-0-RESEARCH.md` for the current deliverable.

## Source leads for resolving blockers

The following are previously identified starting points, not independently validated in this handoff for present accessibility, full coverage, licensing or all vehicle applicability. Start with official sources and freely available legitimate technical resources before requesting any paid access. Do not purchase subscriptions automatically.

| Source | Use |
|---|---|
| https://www.toyota.com/owners/warranty-owners-manuals/ | US Toyota model owner/maintenance publications; select exact model/year/hybrid. |
| https://techinfo.toyota.com/ | Toyota factory service information; targeted lookup if freely available or owner supplies access. |
| https://www.hondainfocenter.com/2021/CR-V/ | Official Honda model-specific baseline; verify market/powertrain and linked manual. |
| https://techinfo.honda.com/ | Honda factory service information. |
| https://www.greenwoodlibrary.us/digital | Investigate legitimate library automotive database access (e.g., ChiltonLibrary); verify access and coverage, do not assume subscriptions are available. |
| https://www.jdmfsm.info/Auto/Japan/Honda/Crv/2017-2023%20CR-V%20RW%20RT%20Service%20Manual%20USDM/ | Previously identified third-party USDM Honda archive lead; confirm authenticity, accessibility, terms and exact variant before relying on it. |
| https://www.tocamry.com/ | Third-party XV70 repair reference lead; verify hybrid and US applicability against authoritative documentation. |

The project is private and for personal use; do not impose commercial publication requirements. Nevertheless, access terms and copyright still matter. Prefer reading authorized references and extracting verified factual specifications into original structured guidance; keep source links and provenance. Do not bypass access controls or reproduce whole manuals. If owner supplies legitimate local reference files, keep them in a separate ignored reference folder (e.g. `private-reference/`), outside runtime/committed code. Do not request purchase until free/accessible routes for the specific blocker have been exhausted. Explain the exact missing fact, not a blanket “factory procedure needed” when useful verified information is available.

## Research deliverable for each implemented procedure

Record exact vehicle/market/engine/drivetrain/build applicability; source publisher, title, URL or local file, page/section, access date; verified facts (with units and original context); relevant physical phases, dependencies, support requirements, tools/materials, access instructions, measurements, condition thresholds, stop conditions and final checks; contradictions or unresolved questions. Separate schedule verification, specification verification, procedure verification, equipment/support applicability and image verification. A correct torque value does not establish a verified lifting sequence. Maintain explicit blocked/partial status where required. Do not infer values from a different engine or market. Do not silently convert an estimated quantity into a factory capacity.

## Visual instruction

Prioritize exact-vehicle locations, then applicable component examples and healthy/worn/damaged comparisons. Clearly label exact-vehicle, compatible-component, original schematic and general educational images. Do not use AI-generated imagery as evidence of wear. Use accurate original diagrams for spatial relationships and measurement technique; link/retain legitimate source material under its applicable terms. Integrate references at the relevant step, not merely a library of URLs. Owner photos are optional and should be tied to component instance and observed position. Use prior pictures to support comparison, not automatic diagnoses.

After Phase 0 review, the first implementation slice must use the researched rotation mapping, wheel/tire configuration exceptions, tightening sequence/torque, pressure placard handling, vehicle-specific TPMS actions and support prerequisites. Resolve any material contradictions before making the interface actionable. If no exact verified support procedure is accessible, leave an honest block for physical execution while continuing unrelated software work with synthetic records.
