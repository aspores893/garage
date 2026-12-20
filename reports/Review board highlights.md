# Review board highlights

The short version of the board's work. The full report is in "Review board report.md". Every word the members said is in "Review board transcript.md".

## The verdict

Garage works from start to finish, and the server side is solid. All five members signed the report and nobody dissented. Three problems come before everything else, and all three appeared when production started holding your real data on Dec 18:

1. Your real data has no backup, and the restore has never been tested.
2. The visit organizer silently fails on your saved 19-job CR-V service. The order it falls back to has you loosen every wheel nut, then lower the car and drive it for the CVT pump step. Don't start that saved service until this is fixed.
3. "What's due" has almost no history and sometimes contradicts your own records. It asks you to replace both CR-V air filters 1,027 miles after you replaced them.

After those come the Camry brake fluid guide, letting step videos play outside a visit, and finishing the numbered rewrite.

## The best moments of the debate

The engineer opened by praising the organizer for laying out your 19-job visit "in 31 ms". The chair, the mechanic and the designer each reran it on their own and found that 31 ms was the time it took to fail and fall back. The engineer's reply: "Correct, and I was wrong in my opening." The lesson the engineer took from it: "A cheap search that returns null quickly is a silent failure."

The mechanic then went further. Even when the organizer works, the same jobs come out as 53 to 86 screens with four raises, and the tire checks happen on the ground before the wheels come off. The board made the physical order the real test: at most two raises, one hood stop, and wheel checks while the wheels are off.

The writer wanted "Don't drive the car until it's repaired" on every red wheel part. The mechanic pushed back. A torn CV boot means repair soon; a leaking brake hose means don't drive. Warnings that overstate teach you to ignore the ones that matter. The writer agreed to wording for each part.

The designer and the engineer each found half of the same problem: a saved draft keeps the guide text it was created with. Your paused CR-V service still shows the Dec 4 oil wording, so this week's rewrite won't appear in it. The board asks for a way to refresh an unstarted draft.

The writer argued the new oil guide went too far, with about 70 numbered items. Your own rule already allows joining two actions on the same part with "then", the way Honda writes. With "then", the oil job comes down to about 60. That is decision 11 in the report.

Several members changed their minds. The designer dropped "videos everywhere" from their top seven after seeing there's no backup. The mechanic moved their own top worry, the Camry brake fluid guide, below the organizer bug. The engineer moved "what's due" errors up from polish to the top tier.

## The funny parts

- The chair, whose whole job was speaking for you, claimed the app shows "No record of earlier service", the label you banned. It doesn't. The chair took it back.
- The designer wrote a detailed critique of oil-step screenshots, then realized the screenshots showed the Dec 4 text from your paused draft. The correction turned into one of the board's real findings.
- The writer raised a "DOT 3 vs DOT 5.1" supply question, which is exactly the label nitpicking you shot down earlier. They withdrew it after reading your notes.
- The app takes the Camry's current mileage from a visit you deleted as test data.
- The app's top writing rule is "every word earns its place". The board took about 47,000 words to agree on it.

## What only you can decide

The report ends with 13 questions. The ones that unblock the most:

- Were the four Camry visits you removed on Dec 18 test data?
- Should the dealer (CARFAX) history be imported?
- OK to back up nightly to /mnt/homebase-drive, and is the GitHub repo private?
- Should the remaining guides use "then" to join two actions on one part?
- Can the CR-V CVT be filled with the car level on four stands?

## What nobody checked

Nobody ran the integration tests, a build, a backup, a restore drill, or a test on your phone.
