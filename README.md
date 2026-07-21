# Next Level Devil

A trap-based platformer inspired by *Level Devil*. Run automatically through five hand-built levels of hell — jump over spikes, dodge swinging saw blades, dive past ceiling-drop traps, and figure out (by dying) which floor tiles are about to give way beneath you.

Built with plain HTML, CSS, and JavaScript — no frameworks, no build step, no dependencies. Just open it in a browser.

## Play

Open `index.html` in any modern browser, or serve the folder locally:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Controls

| Action | Input |
|---|---|
| Jump | `Space`, `↑`, click, or tap |
| Pause | `Esc` or the pause button |
| Mute | Speaker icon in the HUD |

On touch devices, a jump button appears in the bottom-right corner automatically.

## Animation

The whole thing is animated by hand — no sprite sheets, no animation libraries.

**Menus (CSS keyframes)**
- Screens fade and scale in on every transition instead of snapping into view
- The title flickers gently, like it's lit by candlelight
- The devil icon on the title screen floats and tilts on a slow loop
- The primary button pulses with a soft red glow to draw the eye
- Death taunts pop in with a punchy overshoot bounce
- HUD chips carry a slow ambient border pulse

**In-game (Canvas, driven by `requestAnimationFrame`)**
- The imp's legs swing while running, its tail flicks, and it blinks periodically
- Landing on a platform triggers a squash-and-stretch bounce, scaled to fall speed
- Jumping tilts the player based on vertical velocity
- Saw blades spin continuously; the exit door's glow pulses
- Fake platforms visibly crumble the instant they give way
- Screen shake and a red flash hit on every death
- Embers drift upward in the background at all times, even on menus

## How it plays

Your imp runs forward on its own — your only job is timing the jump. Some platforms are exactly what they look like. Others aren't, and only reveal themselves by crumbling out from under you a fraction of a second after you land. Death respawns you at the last checkpoint you passed, not the start of the level, so each attempt gets a little further.

Five levels, each introducing a new hazard type:

1. **Whispers of Hell** — spikes and your first fake floor
2. **Fangs Beneath the Floor** — swinging saw blades
3. **The Devil Watches** — traps that drop from above
4. **No Mercy** — everything, combined
5. **The Last Door** — everything, faster

## Project structure

```
.
├── index.html   # markup + screen layout (menus, HUD, overlays)
├── style.css    # visual styling and theme
└── script.js    # game engine: physics, levels, input, audio, rendering
```

Everything runs on an HTML5 `<canvas>`, driven by a single `requestAnimationFrame` loop in `script.js`. Levels are defined as compact segment specs and assembled into platforms, spikes, saws, drop-traps, and checkpoints by a small level-builder function — new levels can be added by extending the `LEVEL_SPECS` array.

## Tech stack

- HTML5 Canvas for rendering and animation
- Vanilla JavaScript (no libraries)
- CSS keyframe animations for menus, HUD, and transitions
- Web Audio API for sound effects

## Credits

Developed by **Yogzz**.
