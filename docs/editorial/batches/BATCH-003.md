# Batch 03 — Schedule and Plan

Review the schedule reasons, status and source descriptions shared by Garage and Plan. Inspect `src/domain/needs.ts`, `schedule.ts`, `src/ui/needs.tsx`, `journey.tsx` Plan, `planner.tsx` historical/manual entry, `src/server/planning.ts`, `src/content/care-policy.json`, `schedule-rules.json` and the generator. Scope includes Toyota mileage/time and special conditions, Honda observed Maintenance Minder, condition-based work, owner schedule, unknown history and deferrals. Review what owner-facing strings originate in the domain and how list/detail presentations reuse them. Preserve schedule calculations, dates and units, eligibility, source IDs, recurrence and condition semantics.

Complete when Garage and Plan present clear schedule sources, readable due and unknown states and coherent deferral copy. Compare Toyota and Honda reasons to the existing schedule authority, render both vehicles at phone width, exercise a deferral, and run focused needs/domain checks and schedule generator drift validation.

## Implementation and verification

- Toyota schedule details now state whichever comes first when both mileage and time are known. The maintenance-guide page appears in the source line. The source still identifies projected milestones when applicable. Review keeps prior-service and reset uncertainty visible and labels items whose history is needed. Owner-selected intervals identify their basis. The observed CR-V Maintenance Minder code and date are available in detail.
- Removed the repeated routine-check line where the section and task title supply the context. Plan’s deferral dialog identifies the service and its consequence. Finding excerpts retain their original date text.
- Reviewed Plan on both vehicles at 390 px. Checked the Toyota interval/guide page and missing record, Honda B167, and creating and removing a deferral while its service stays due. The schedule generator drift check, 53 domain/needs tests and TypeScript passed. Schedule calculations, rules, source IDs, defaults and stored service history stayed intact.
