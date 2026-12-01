# Architecture and content authoring

```mermaid
flowchart TD
    UI["Next.js and Material UI"] --> API["Typed JSON and upload routes"]
    API --> PG["PostgreSQL"]
    API --> Media["Persistent private media volume"]
    API --> PDF["PDF renderer"]
    PDF --> Media
    API --> Catalog["Versioned procedure catalog"]
    UI --> Plan["Schedule functions and catalog"]
```

- `src/domain` contains input/result schemas, code parsing, schedule evaluation and validation. The Toyota mileage and calendar milestones remain anchored to the published schedule. A completion can match a selected milestone or a documented mileage/calendar window. Coolant recurs from recorded completion. Readings are held as numbers with units defined by their step schema.
- `src/content` contains sources and parse-checked procedures. Service sessions snapshot the selected procedures with the library version. Subsequent revisions to the catalog do not alter those snapshots.
- `src/server` owns transactions and files. Core entities and vehicle boundaries are relational. Per-session task/step observations and procedure snapshots are JSONB since they are written as one revision and include variable measurement types. Indexed columns identify vehicle, session, component position and media purpose.
- `garage_setup_revisions` stores typed, append-only JSON for each car and the shared equipment list. The revision check and advisory lock serialize concurrent edits. Replacing the tire set creates a new identity. An external rotation without a map starts fresh tire tracking at the next guided rotation because prior positions are unknown.
- `rotation.ts` in the domain holds the manufacturer pattern and progress invariants. The session saves tire identities and the setup snapshot alongside wheel stages. The server checks the source plan at start and finish. Completed movements are protected from edits that would break later position records. Rotation photos carry tire identity across positions.
- The overview currently sends all service and entry records for the selected vehicle. Schedule calculations therefore see old work even when it is outside the visible history page. The current history controls paginate the loaded data. Server-side history projections and paging are the next scalability change.
- `src/ui` owns the garage workflow, inventory, history, catalog and settings. Draft updates are debounced and queued in local browser storage. The server uses revision checks. A stale write asks the user to choose a server or local copy. The app must already be open for the local queue to accept changes during an interruption.
- Filenames use random IDs. Uploads are size-limited, decoded by Sharp, and written atomically per file. Documents are served as attachments. Reports are frozen as actual stored PDFs, with a snapshot and revision in PostgreSQL. The SQL and volume are distinct persistence boundaries; stop the app for a consistent backup.
- No authentication is applied by owner request. The loopback-bound app is intended for a local reverse proxy on a trusted private network.

## Extend content

1. Add a stable task ID, an explicit action and an applicable vehicle in `catalog.ts`. Specify whether the task is an owner check, a factory procedure, or an external-work record.
2. Add steps with stable IDs and position names. The app uses these together as the observation and photo identity. Never reuse a position or measurement key for a different interpretation/unit.
3. Add every verified capacity, torque, limit or fluid specification with a source identifier and manual section in the same entry. Write the exact refill/build scope beside the number. Use `sources.ts` for the source URL and title.
4. Attach the task to a schedule rule in `schedule.ts` only when the exact maintenance manual verifies the interval and conditions. Update unit coverage and the automotive source matrix. Bump `contentVersion` for a semantic content change.
5. Keep illustrations locally only with a documented license and applicability. Supply a text alternative and indicate whether the illustration is a location schematic, exact part, or educational example. Reference examples do not change measured conditions.
6. Add production migrations as a new numbered SQL file, and update the Drizzle schema to match. The migration runner verifies checksums of prior files and locks the migration transaction.

## Design decisions

Only the two requested vehicle configurations are provisioned. US units and Indianapolis calendar date are defaults. Imprecise mileage is displayed as an estimate separately from saved readings. User data is kept outside the source archive; the report example is generated from isolated synthetic fixtures.
