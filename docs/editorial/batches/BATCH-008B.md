# Batch 08b — CR-V rear differential pack

The owner prioritized `differential-crv.zip` after the CVT guide on December 4, 2026. Integrate each supplied frame into the corresponding step for the US 2021 CR-V AWD service. Preserve Honda’s plug identification, washers, torque, filler level, controlled AWD check and applicable Maintenance Minder reset. Review Library, Plan and the guided service at phone width. Preserve historical snapshots and the record-only and shop modes. [Mechanical and archive evidence](../../../research/automotive/implementation/crv-rear-differential.md)

## Implementation

- **Garage → CR-V → Rear differential fluid change** starts an 11-step guided service. Prepare lists the fluid, washers and tools. The guide includes optional actual volume readings and step notes for observations.
- All 15 supplied stills are in the step galleries. Honda’s two plug figures and the existing filler-level diagram support part identification and the level check.

## Verification

- The isolated app served all 15 frames and both Honda figures with matching hashes. The imported source hashes match the original archive members. Existing photo cache entries match the main checkout.
- The 390 px browser test exercised Library, Plan, Prepare and all guide steps, including picture zoom, both torque specifications, the fill level, Honda’s AWD check and a saved synthetic record. The record retained a measured refill and an unobserved check entered in step notes.
- TypeScript, 33 focused domain and guided-content tests, and the guided and preparation generator checks passed. The generated task comparison found changes only to the CR-V differential guide. Its earlier record fields and historical image map are preserved.
- Redeployed the existing private app container. Read-only HTTPS checks verified the 390 px Library guide, both plug torques and the housing photo, plus all 17 new WebP hashes. The current CR-V draft was present during verification.
