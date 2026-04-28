# Jungle Strike Run (Browser)

A playable retro-inspired side-scrolling run-and-gun game built with HTML5 Canvas and JavaScript.

## Run locally

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## Controls

- Start: `Enter`
- Move: `A/D` or `←/→`
- Jump: `W` / `↑` / `Space`
- Fire: `J` / `Z`
- Pause: `P`
- Restart after win/lose: `R`
- Mobile: on-screen buttons

## Gameplay

- Side-scroll through jungle platforms and waterfall-river terrain.
- Fight enemy soldiers, drones, and patrol boats.
- Collect drops:
  - `F`: temporary spread fire upgrade
  - `H`: health pack
- Defeat the fortified turret boss to complete the mission.

## GPT Image 2 sprite generation and replacement

This project now supports direct replacement of runtime sprites.

### 1) Generate sprites with GPT Image 2

```bash
export OPENAI_API_KEY=your_key
python3 scripts/generate_gpt_image2_assets.py
```

Optional:

```bash
export GPT_IMAGE_MODEL=gpt-image-1
```

Generated files are written to `assets/sprites/*.png`.

### 2) Sprite fallback behavior in game

`game.js` loads PNG first, then falls back to SVG placeholders.
So once PNG files are generated, the game automatically uses them without code changes.

## Existing prompt pack

See `assets/GPT_IMAGE_2_PROMPTS.md` for reusable prompts.
