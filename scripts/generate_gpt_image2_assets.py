#!/usr/bin/env python3
"""Generate sprite assets via OpenAI Images API and save into assets/sprites.

Usage:
  OPENAI_API_KEY=... python3 scripts/generate_gpt_image2_assets.py
Optional env:
  GPT_IMAGE_MODEL (default: gpt-image-1)
"""
import base64
import json
import os
import pathlib
import urllib.request

MODEL = os.getenv("GPT_IMAGE_MODEL", "gpt-image-1")
API_KEY = os.getenv("OPENAI_API_KEY")

PROMPTS = {
    "player.png": "16-bit pixel art sprite sheet single frame, muscular commando hero, blue pants, red headband, side view, transparent background, 24x48",
    "soldier.png": "16-bit pixel art single enemy soldier frame, red armor, side view, transparent background, 24x34",
    "drone.png": "16-bit pixel art drone gunship frame, metallic gray, transparent background, 52x22",
    "boat.png": "16-bit pixel art patrol boat with soldier, side view, transparent background, 56x24",
    "boss.png": "16-bit pixel art fortified turret bunker, side perspective, transparent background, 230x200",
    "drop_f.png": "16-bit pixel art pickup icon letter F, transparent background, 18x18",
    "drop_h.png": "16-bit pixel art pickup icon letter H, transparent background, 18x18",
}


def generate(prompt: str, size: str) -> bytes:
    payload = json.dumps({
        "model": MODEL,
        "prompt": prompt,
        "size": size,
        "background": "transparent",
    }).encode("utf-8")
    req = urllib.request.Request(
        "https://api.openai.com/v1/images/generations",
        data=payload,
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        body = json.loads(resp.read().decode("utf-8"))
    return base64.b64decode(body["data"][0]["b64_json"])


def main() -> None:
    if not API_KEY:
        raise SystemExit("OPENAI_API_KEY is required")

    out_dir = pathlib.Path("assets/sprites")
    out_dir.mkdir(parents=True, exist_ok=True)

    for filename, prompt in PROMPTS.items():
        size = "1024x1024"
        print(f"Generating {filename} with model={MODEL}...")
        png = generate(prompt, size)
        (out_dir / filename).write_bytes(png)

    print("Done. Generated PNGs in assets/sprites/. Update game paths if needed.")


if __name__ == "__main__":
    main()
