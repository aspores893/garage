# UI design round 4 (2026-12-14): three directions

Owner: "im wondering if there isnt a better way to do the ui here". Three different directions, drawn on the same CR-V Minder B1 sample as round 3 so they compare directly. They answer [the master audit](../ux-review/2026-12-14-master-audit.md).

```
source ~/.local/share/homebase-garage-tools/env.sh
node docs/ui-mockups/round4.mjs      # writes docs/ui-mockups/renders-r4/*.png (never commit)
```

Synthetic sample as in round 3; the brake hose finding is made up. Real values: CR-V 0W-20, 3.7 US qt with filter; drain bolt 40 N·m (30 ft-lbs) with a new washer; filter 3/4 turn or 12 N·m; lug nuts 108 N·m (80 ft-lbs); pad 11 mm new, limit 1.6 mm; tread limit 2/32 in. Video frames are the cached clip posters.

## A. Walkaround: the visit is a route around the car

A visit becomes about five stops: driver's seat, under the hood, front on stands, each wheel, under the car. Every check and job done standing in one place shares one screen.

- **A1 Home.** The plan is the route, with a photo per stop. "Buy 2 parts first" replaces the long Prepare page; Start begins at stop 1. Log work moves to the header.
- **A2 Under the hood.** One engine bay photo with numbered marks; each row's number matches its mark. All the fluids on one screen.
- **A3 Left front wheel.** Everything for one corner on one screen: tread, pad lining, rotor, caliper, CV boots, hose, tie rod. This replaces 7–8 screens per wheel today.
- **A4 Finish.** Findings first, then the stops with what was recorded.

Fixes audit items 1, 2, 5 and 7. Owner decision needed: "Mark the rest Acceptable" is one explicit tap that marks the unset rows on that screen. Nothing is marked by viewing or skipping.

## B. Watch-along: the checklist and the video are one list

A guided job's screen leads with the video. Each line is a chapter with its time; tapping a line plays from it, and the line playing is lit.

- **B1 Step, paused.** Video, title, then the lines with times. Tools and Signs of trouble are chips, not rows.
- **B2 Step, playing.** Finished lines are ticked; the playing line opens its numbered list. The warning sits under the title.
- **B3 Photos.** A Video / Photos switch on the media; photos keep the spotlight. Specs sit on their line (3/4 turn, 30 ft-lbs).
- **B4 Quick card.** For a job the owner already knows: the three numbers, then one line per screen. Tapping a line opens its video and photos. This is what keeps the app useful after the walkthroughs stop being needed.

Fixes audit item 6. It builds on the chapters already in the app.

## C. One page: a visit reads like a web page

- **C1 Home feed.** No tab bar. One feed per car: now, coming up, done. Search covers the library. History and Garage become one place.
- **C2 Visit page.** One long page. Finished sections fold to a line; the current one is open with its photo and numbered steps. The list icon jumps between sections. Scroll replaces Next.
- **C3 Wheels as a table.** Four corners side by side; flagged items appear under the table.
- **C4 Finished visit.** The same page, now the record: counts, findings, what was done, photos, next due, PDF.

Feels most like googling it. The risk is losing your place on a long page with greasy hands.

## Recommendation

Combine them: A decides what goes on a screen during a visit, B is how a guided job screen looks, and C's feed and finished page replace Home, History and the visit record. Then the quick fixes from the audit.

## Owner response (2026-12-14)

"good. there is just no back button on steps that is all." The recommendation stands (A for what's on a visit screen, B for guided job screens, C for home, history and the finished visit). Every step frame now has Back at the left of the bottom bar, as in the app, going to the previous screen of the visit; the camera and Next follow it.
