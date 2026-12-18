# Batch 01 — Shared interface language

Review `src/ui/common.tsx`, `api.ts`, `draft.ts`, `clear-session.tsx`, `src/domain/input-errors.ts`, `labels.ts`, and the shared fallback response paths in the API route. Observe how the common controls render from Garage and Service. Review confirmation, cancel, generic input errors, focus/description and stale-draft messages. Keep save recovery, status distinctions, route behavior, existing actions and stored fields intact. Follow the style guide’s rules for labels, feedback and review. Specific service, schedule or mechanical errors belong to their owning batches.

Complete when the reviewed common strings are either edited or retained for a stated reason, the confirmation is understandable with accessible names and direct recovery, and the disposable mobile check exercises the real shared controls. Run applicable domain checks and record exact steps, results and any limitation.

## Implementation

- The dashboard and service review use `Discard draft` and the same explanation of lost checklist progress, readings and notes. The standalone plan confirmation identifies the draft plan. Existing attachment and report restrictions are still explained by the error when they apply.
- Shared dialogs expose the description as part of their accessible name/description pair and render a body only when it contains a description or an error. The stale-save recovery names both available versions. Offline save and generic API/input feedback use ordinary terms.
- Retained the shared `Cancel`, `Remove`, condition and completion state labels after comparing them to their actions and result meanings. The change affects strings and presentation. No maintenance values, action requirements, dates, transitions or stored data fields changed.

## Verification

- Compared the baseline and updated confirmation at 390 px. Verified the accessible description, no horizontal overflow, Cancel retaining the draft, actual stale-save handling and selection of the saved version, and Discard removing the draft on the disposable database. Viewed the resulting screenshot. A separate raw HTTP check confirmed malformed JSON returns 400 with the new message, and schema rejection returns 422 with the new message.
- TypeScript and 16 domain tests passed. Targeted whitespace check passed for the app files.
- The existing Honda B167 Playwright workflow passed with the revised offline status. It verified offline recovery, photo conversion, PDF generation and vehicle isolation using synthetic data. Test screenshots were kept outside the editorial changes.
