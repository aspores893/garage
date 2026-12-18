# Master UI audit, 2026-12-14

Captured today at 390 × 844 px. Home, History and Library were captured on the live dev app, view only (no writes). The visit flow was captured on a disposable copy (isolated server, fresh database). Screenshots are in [shots-r4/](shots-r4/) (gitignored). Mockups answering this audit: [ROUND-4.md](../ui-mockups/ROUND-4.md).

The test is the owner's: no harder than googling it. Most single screens now pass it. Big visits do not.

## Ranked problems

1. **A big service is far too long.** The Camry 80,000-mile plan preselects 26 jobs. The run that follows is more than 40 screens, and 27 of them check a single part at a single wheel ("Brake pads, Left front", then "Brake rotor, Left front", and so on through all four corners). The acceptance scenario "wheel-off checks once per corner" still fails. This is the main reason the app can feel harder than looking things up. (`run-00`…`run-39`)
2. **Prepare is about 7,000 px tall.** That's more than eight phone screens: 30 tool rows, 13 part rows, eight note paragraphs, every spec again, and 26 "Guide" rows. (`prepare-26-full`)
3. **Prepare starts a visit before Start is pressed.** After opening Prepare and backing out, Home shows the Camry "In progress" with Resume and Cancel. Flagged by the challenger on Dec 14, still open. (`home-in-progress`)
4. **Wrong service name on Prepare.** The plan says "80,000-mile service"; Prepare's button and the run's title say "Start 75,000-mile service" / "75,000-mile service". Bug.
5. **Inspection screens put the decision below the fold.** On "Brake pads, Left front" the Acceptable / Monitor / Needs service buttons sit under the Next bar; the photo and paragraph come first. The header's job name and "Skip inspect and measure front and rear brakes" wrap to three lines. (`run-01`, `run-01-full`)
6. **Guided step screens stack everything.** Photo, title, warning, lines, four tool rows (about 240 px), "Normal and signs of trouble", Note and Photos, then Next. The tool rows repeat what Prepare already gathered. (`grey-1` from the copy pass, `run-34`)
7. **Plan is a wall of checkboxes.** 26 rows, five "Select none" links, and a gray "Safety" chip on 15 of them.
8. **Library rows carry noise and items the owner removed.** "Owner check, 5–15 min" on almost every row, "Factory procedure needed", "Add scheduled regional fuel additive" (owner dropped fuel additives), and "Check chassis and body fastener torque" (owner doesn't want structural fastener work). The list is 2,800 px. (`camry-library-full`)
9. **Prepare still lists "Safety glasses".** The owner removed safety-glasses reminders from the steps; the tool row survived.
10. **History.** Seven near-identical "Tires and wheels, DIY, 80,000/80,020 mi" rows on Dec 6, likely test visits left in the dev database. The Log work button sits on top of the Resume bar and the list. (`camry-history-full`)
11. **Home is mostly fine.** The CR-V card asks for a Minder reading, which is right. "Also due" cuts off mid-word. "Wash the car / Washed" is an odd row to keep on Home. A fresh garage still shows "Set in-service date".

## What works and should stay

- The Resume card says the next step by name.
- Numbered lists inside a step (owner liked them today).
- Video chapters: one per line, and tapping a line moves the playing video.
- Spotlit real photos and the one finding vocabulary (Acceptable, Monitor, Needs service).
- Torque shown as ft-lbs with N·m.

## Quick fixes (no redesign needed)

- Items 3, 4 and 9, the two Library rows in item 8, and the "5–15 min" text.
- Move the verdict buttons above the photo on inspection screens, or pin them above Next.
- Collapse the step's tool rows into one "3 tools" chip.
