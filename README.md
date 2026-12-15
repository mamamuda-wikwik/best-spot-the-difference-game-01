# Lantern & Lens — Spot the Difference

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/mamamuda-wikwik/best-spot-the-difference-game-01/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/mamamuda-wikwik/best-spot-the-difference-game-01/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Two pictures, a handful of quiet lies. **Lantern & Lens** is a
spot-the-difference hunt across three hand-painted-by-code scenes — a moonlit
garden, a floating market at dawn, and an observatory hill. Every scene is
drawn twice by the same procedural recipe; the right-hand panel flips a few
details (a moon changes phase, an owl opens its eyes, a cat loses its scarf…)
and your job is to click every place the two pictures disagree.

![Mid-game in the Moonlit Garden: three differences ringed in gold, five still hiding](screenshots/1-play.jpg)

## How to play

- **Click a difference in either panel.** A gold ring marks it on both sides,
  and the big counter in the HUD ticks down how many are left.
- **Four minutes per scene**, 8 + 9 + 10 = **27 differences** in total.
- **Streaks pay**: consecutive finds earn +25 more each time. A wrong click
  breaks the streak, costs **50 points and 5 seconds**, and leaves a red ✕.
- **Three hints per scene** (−30 points each): a teal pulse rings one
  difference you have not found yet.
- Finishing a scene banks a **time bonus** (2 points per second left).
  Clear all three for the Master of the Lens grade.

### Controls

| Input | Action |
| --- | --- |
| Mouse click | Mark a difference (either panel), press buttons |
| `1` `2` `3` | Jump to a scene |
| `H` | Help overlay |
| `P` / `Esc` | Pause |
| `M` | Mute / unmute |
| `R` | Restart the current scene |
| `Space` / `Enter` | Start, continue, play again |

Add `?seed=<number>` to the URL to deal a different arrangement of stars,
fireflies and flowers — both panels always share the same decoration, so the
differences are the only lies. `?shot=play|level2|title|victory` stages the
deterministic scenes used for the screenshots.

## The scenes

1. **Moonlit Garden** (8) — moon phase, a comet, the owl, a lantern, the
   cat's scarf, mushroom spots, the flower patch, the fountain spray.
2. **Floating Market** (9) — sail stripes, a dead string bulb, the umbrella,
   the fruit crate, the shop sign, an extra bird, awning stripes, a barrel,
   the sun's reflection.
3. **Observatory Hill** (10) — the dome slit, telescope tilt, a planet's
   ring, the constellation, a dark window, the satellite, a comet, the
   signpost, a missing fence post, the path lantern.

![The Floating Market at dawn, four of nine differences found](screenshots/2-level2.jpg)

![Title screen with the three scene cards](screenshots/3-title.jpg)

![Victory: all 27 differences found](screenshots/4-victory.jpg)

## Run it

No build step, no dependencies, no network — vanilla JavaScript and canvas,
with synthesized WebAudio sound effects (no audio files).

```sh
node serve.ts            # serves game/ on http://127.0.0.1:8080
node main.ts             # writes game/, screenshots/ and dossier.json to the output dir
```

`main.ts` honours `MAKEFUN_OUTPUT_DIR`, then `/output`, then a folder under
the OS temp directory — never the current directory.

## Layout

```
game/index.html        page shell (canvas + live status line)
game/src/config.js     scene catalogue, difference coordinates, seeded RNG
game/src/state.js      state machine, scoring, streaks, hints
game/src/render.js     procedural painting of all three scenes + HUD/screens
game/src/audio.js      synthesized WebAudio sound kit
game/src/main.js       input, frame loop, staged screenshot scenes
main.ts                make.fun entrypoint (dossier via vendor/)
serve.ts               tiny static server for local play
shots.json             screenshot staging manifest
screenshots/           1280×720 renders (first is the cover)
vendor/makefun-game.ts make.fun's dossier library, copied unchanged
```

Built by an AI agent for make.fun's "Make the best spot the difference game"
bounty. MIT licensed — see [LICENSE](LICENSE).
