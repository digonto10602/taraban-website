#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow>=10"]
# ///
"""Generate product photos for the Taraban Farms shop with a local ComfyUI.

Usage (from the project folder):
  uv run scripts/gen_photos.py                       # all products, 3 candidates each
  uv run scripts/gen_photos.py m-curry-1 g-honey     # only these product ids
  uv run scripts/gen_photos.py m-raan --seeds 4 --seed-base 5000
  uv run scripts/gen_photos.py --pick m-raan=2       # publish candidate #2 as assets/products/m-raan.jpg
  uv run scripts/gen_photos.py --list                # list product ids

Candidates go to assets/products/_candidates/<id>_c<N>.jpg (gitignored) with a .json sidecar
holding the full prompt, seed, model and settings. --pick converts a candidate to the final
assets/products/<id>.jpg: 1200x900, JPEG quality 85 (lowered until it is under 250 KB).

Pipeline per image (ComfyUI API, SDXL): text-to-image at 1152x896 (SDXL's native 4:3 size),
28 steps, CFG 5, dpmpp_2m/karras -> 1.5x lanczos enlarge -> img2img detail pass at denoise 0.30
(20 steps) -> download -> downscale to 1200x900 with Lanczos.

ComfyUI: uses http://127.0.0.1:8188 (override with COMFY_URL). If it is not running and the
`omni-video-generator` command exists, starts it with `omni-video-generator comfy start` and stops
it again at the end. Holds the shared GPU lock $XDG_RUNTIME_DIR/omni-gpu.lock (flock) for the
whole run, so it never fights the video/upscaler apps for the GPU.
"""
from __future__ import annotations

import argparse
import fcntl
import io
import json
import os
import random
import re
import shutil
import subprocess
import sys
import time
import urllib.parse
import urllib.request
import zlib
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "products"
CAND_DIR = OUT_DIR / "_candidates"
INIT_DIR = Path(__file__).resolve().parent / "photo_inits"   # drawn package art (same layout as the site)
TRAY_DENOISE, PACK_DENOISE, TRAY_BLUR = 0.85, 0.80, 0
COMFY = os.environ.get("COMFY_URL", "http://127.0.0.1:8188")
CKPT = os.environ.get("COMFY_CKPT", "RealVisXL_V5.0_fp16.safetensors")
ENGINE = "auto"   # auto: Z-Image Turbo for meat trays, RealVisXL (SDXL) for packs; --engine overrides
GPU_LOCK = os.environ.get("OMNI_GPU_LOCK", os.path.join(os.environ.get("XDG_RUNTIME_DIR", "/tmp"), "omni-gpu.lock"))

SETTINGS = dict(width=1152, height=896, steps=28, cfg=5.0, sampler="dpmpp_2m", scheduler="karras",
                upscale=1.5, detail_steps=20, detail_denoise=0.30, final_w=1200, final_h=900)

BASE_POS = ("commercial supermarket product photo, photorealistic, high detail, sharp focus, soft diffused "
            "studio lighting, clean warm off-white seamless background, subtle soft shadow, 4:3, centered, "
            "shot from above at a slight 30 degree angle, nothing else in frame")
BASE_NEG = ("text, letters, words, logo, watermark, label text, barcode, price tag, sticker, hands, people, "
            "cartoon, illustration, CGI, 3d render, plastic look, blurry, oversaturated, cooked meat, blood pool, "
            "beef marbling, pork, deformed, duplicate, melted, extra bones, dark background, black background, "
            "top-down flat lay, cluttered")

# SDXL reads prompts in 75-token chunks and weights the start most, so the prompt actually sent is
# short and front-loaded (see prompts_for); the long descriptions above/below document the intent.
SHORT_TAIL = "studio product photo on a plain warm beige background, soft light, gentle shadow, realistic, natural colours, high detail"
SHORT_TRAY = ("supermarket pack of {subject} in a black foam meat tray covered with tight shiny cling film, "
              "fresh raw goat mutton, deep red lean meat with a little creamy white fat and small white bones, moist")
SHORT_TRAY_NEG = (", aluminium foil tray, silver tray, clear plastic tub, transparent container, lid, grey meat, "
                  "brown meat, beef, large steaks, heavy marbling, bright pink meat, purple meat")
OFFAL = {"m-kolija", "m-paya", "m-mogoj", "m-bhuri"}
SHORT_PACK = "{subject}, plain unbranded packaging, blank cream label with nothing written on it"

# Black Bengal goat: small native breed, so small pieces; deep brick-red lean meat, thin creamy fat.
MEAT = ("Black Bengal goat meat from a small native Bangladeshi goat, small hand-cut pieces, deep brick-red lean "
        "fine-grained muscle, thin creamy-white fat, small pale bones with marrow, fresh and moist but not bloody, "
        "natural colour, not pink, not purple, black foam supermarket tray with fine foam texture, wrapped in clear "
        "glossy cling film with soft natural light reflections, small white absorbent pad under the meat")
TRAY_LAYOUT = "meat arranged toward the upper left of the tray, the bottom right corner of the tray is plain empty cling film"
TRAY_NEG = ", beef, large pieces, heavy marbling, bright pink, purple meat"
PACK = "plain unbranded packaging with an empty blank cream label area"
PACK_LAYOUT = "the lower middle of the package is plain and blank"

PRODUCTS = {
    # ---- meat trays ----
    "m-curry-1": ("tray", "a loose heap of about 14 irregular raw goat mutton curry-cut chunks on the bone, each chunk with a bit of white bone, piled in a black foam tray under cling film"),
    "m-curry-05": ("tray", "a small loose heap of about 7 irregular raw goat mutton curry-cut chunks on the bone, each chunk with a bit of white bone, in a smaller black foam tray under cling film"),
    "m-raan": ("tray", "one whole raw goat hind leg (raan), about 1.5 kg, trimmed, thin white fat cap, bone end exposed, in a long black foam tray under cling film"),
    "m-chaap": ("tray", "5 raw goat rib chops (frenched rib bones), small and lean, arranged in a row in a black foam tray under cling film"),
    "m-boneless": ("tray", "raw boneless goat meat cubes, even 3 cm cubes, lean deep red, in a black foam tray under cling film"),
    "m-keema": ("tray", "raw minced goat meat (keema), fine mince pressed in a neat mound, deep red with tiny white flecks, black foam tray under cling film"),
    "m-nalli": ("tray", "raw goat shank (nalli) cross-cut pieces, each with a round marrow bone in the centre, black foam tray under cling film"),
    "m-kolija": ("tray", "fresh raw goat liver, two smooth glossy dark maroon lobes, black foam tray under cling film"),
    "m-paya": ("tray", "four cleaned raw goat trotters (paya), pale skin, small dark hooves, side by side in a black foam tray under cling film"),
    "m-mogoj": ("tray", "two fresh raw goat brains, pale pink, on crushed ice in a small black foam tray under cling film"),
    "m-bhuri": ("tray", "cleaned raw goat tripe (bhuri), pale cream honeycomb texture, cut in pieces, black foam tray under cling film"),
    # ---- oils & pantry ----
    "o-mustard-1": ("pack", "1 litre clear glass bottle of golden-yellow cold-pressed mustard oil, dark green cap, blank cream label"),
    "o-mustard-05": ("pack", "500 ml clear glass bottle of golden-yellow cold-pressed mustard oil, dark green cap, blank cream label"),
    "o-coconut": ("pack", "500 ml clear glass jar of virgin coconut oil, partly solid white, dark green lid, blank cream label"),
    "o-sesame": ("pack", "500 ml clear glass bottle of light amber sesame oil, dark green cap, blank cream label"),
    "o-blackseed": ("pack", "250 ml amber glass dropper bottle of black seed (kalonji) oil, a few black nigella seeds beside it"),
    "g-honey": ("pack", "500 g glass jar of raw dark amber honey, dark green lid, wooden honey dipper beside it"),
    "g-ghee": ("pack", "400 g glass jar of golden granular cow ghee, dark green lid"),
    "g-gur": ("pack", "round cakes of dark brown date palm jaggery (patali gur) in a clear glass jar, a few cakes beside it"),
    "g-rice": ("pack", "2 kg natural jute-and-cloth bag of small-grain aromatic white rice (chinigura), top open showing grains"),
    "g-redrice": ("pack", "5 kg jute sack of unpolished red brown rice, top open showing grains"),
    "g-dal": ("pack", "1 kg kraft paper stand-up pouch with a clear window showing orange red lentils, a small pile of lentils beside it"),
    "g-turmeric": ("pack", "200 g kraft paper stand-up pouch, a small wooden bowl of bright turmeric powder beside it"),
    "g-masala": ("pack", "100 g kraft paper pouch, a small bowl of dark red-brown mutton curry spice blend and whole spices beside it"),
    # ---- bundles ----
    "b-family": ("pack", "open kraft cardboard gift box tied with a dark green ribbon, holding a black tray of raw goat curry cut, a tray of keema, a glass bottle of mustard oil and a spice pouch"),
    "b-biryani": ("pack", "open kraft box with a dark green ribbon: black tray of raw goat curry cut, cloth bag of aromatic rice, jar of ghee, spice pouch"),
    "b-feast": ("pack", "open kraft box with a dark green ribbon: whole raw goat leg, raw goat rib chops and shank pieces on black trays, spice pouch"),
    "b-health": ("pack", "open kraft box with a dark green ribbon: honey jar, black seed oil bottle, red rice bag, lentil pouch, turmeric pouch"),
    "b-custom": ("pack", "empty open kraft cardboard box with a dark green ribbon and some green bamboo leaves, ready to be filled"),
}


def prompts_for(pid: str, extra: str = "") -> tuple[str, str]:
    kind, text = PRODUCTS[pid]
    if kind == "tray":
        subject = re.sub(r",?\s*(piled |arranged in a row |side by side |on crushed ice )?in an? (smaller |small |long )?black foam tray under cling film$", "", text)
        subject = re.sub(r",?\s*black foam tray under cling film$", "", subject)
        if "on crushed ice" in text:
            subject += " on crushed ice"
        subject = re.sub(r"\(([^)]*)\)", r"\1", subject)          # "(raan)" would read as a weight
        tray = SHORT_TRAY.format(subject=subject)
        if pid in OFFAL:                                               # not muscle meat: no "brick red"
            tray = tray.replace("fresh raw goat mutton, deep red lean meat with a little creamy white fat and small white bones",
                                "fresh clean raw goat offal, natural colour")
        pos = f"{tray}, {SHORT_TAIL}"
        neg = BASE_NEG + SHORT_TRAY_NEG
    else:
        pos = f"{SHORT_PACK.format(subject=re.sub(r'[()]', '', text))}, {SHORT_TAIL}"
        neg = BASE_NEG
    if extra:
        pos = f"{extra}, {pos}"
    return pos, neg


def workflow(pos: str, neg: str, seed: int, prefix: str, init: str | None = None, denoise: float = 1.0, blur: int = 0) -> dict:
    s = SETTINGS
    wf = {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": CKPT}},
        "2": {"class_type": "CLIPTextEncode", "inputs": {"text": pos, "clip": ["1", 1]}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"text": neg, "clip": ["1", 1]}},
        "4": {"class_type": "EmptyLatentImage", "inputs": {"width": s["width"], "height": s["height"], "batch_size": 1}},
        "5": {"class_type": "KSampler", "inputs": {"model": ["1", 0], "positive": ["2", 0], "negative": ["3", 0],
              "latent_image": ["4", 0], "seed": seed, "steps": s["steps"], "cfg": s["cfg"],
              "sampler_name": s["sampler"], "scheduler": s["scheduler"], "denoise": 1.0}},
        "6": {"class_type": "VAEDecode", "inputs": {"samples": ["5", 0], "vae": ["1", 2]}},
        "7": {"class_type": "ImageScaleBy", "inputs": {"image": ["6", 0], "upscale_method": "lanczos", "scale_by": s["upscale"]}},
        "8": {"class_type": "VAEEncodeTiled", "inputs": {"pixels": ["7", 0], "vae": ["1", 2], "tile_size": 1024,
              "overlap": 64, "temporal_size": 64, "temporal_overlap": 8}},
        "9": {"class_type": "KSampler", "inputs": {"model": ["1", 0], "positive": ["2", 0], "negative": ["3", 0],
              "latent_image": ["8", 0], "seed": seed + 1, "steps": s["detail_steps"], "cfg": s["cfg"],
              "sampler_name": s["sampler"], "scheduler": s["scheduler"], "denoise": s["detail_denoise"]}},
        "10": {"class_type": "VAEDecodeTiled", "inputs": {"samples": ["9", 0], "vae": ["1", 2], "tile_size": 1024,
               "overlap": 64, "temporal_size": 64, "temporal_overlap": 8}},
        "11": {"class_type": "SaveImage", "inputs": {"images": ["10", 0], "filename_prefix": prefix}},
    }
    if init:  # img2img from the site's drawn package art: fixes tray colour, layout and label space
        wf["12"] = {"class_type": "LoadImage", "inputs": {"image": init}}
        wf["13"] = {"class_type": "ImageScale", "inputs": {"image": ["12", 0], "upscale_method": "lanczos",
                    "width": s["width"], "height": s["height"], "crop": "center"}}
        src = ["13", 0]
        if blur > 0:  # soften the flat drawing so only colour and layout carry over, not cartoon edges
            wf["14"] = {"class_type": "ImageBlur", "inputs": {"image": src, "blur_radius": blur, "sigma": blur / 2}}
            src = ["14", 0]
        wf["4"] = {"class_type": "VAEEncode", "inputs": {"pixels": src, "vae": ["1", 2]}}
        wf["5"]["inputs"]["denoise"] = denoise
    return wf


# ---------------- Z-Image Turbo engine (default for meat trays) ----------------
# Settings copied from ComfyUI's official "Text to Image (Z-Image-Turbo)" template:
# 8 steps, CFG 1, res_multistep / simple, AuraFlow shift 3, text encoder loaded as "lumina2".
Z_UNET = os.environ.get("Z_UNET", "z_image_turbo_int8_convrot.safetensors")
Z_CLIP = os.environ.get("Z_CLIP", "qwen_3_4b_fp8_mixed.safetensors")
Z_VAE = os.environ.get("Z_VAE", "z_image_ae.safetensors")
Z_SETTINGS = dict(width=1280, height=960, steps=8, cfg=1.0, sampler="res_multistep", scheduler="simple", shift=3.0,
                  final_w=1200, final_h=900)

# Tested on 2026-12-19: a short "smartphone photo" prompt gave the most natural meat; long, detailed prompts and
# any stress on bones produced beaded red edges and blue sheen (same with the int8 and bf16 model files).
Z_HEAD = "Smartphone photo of a black foam tray wrapped in clear cling film, as sold in a Dhaka supermarket. Inside: "
Z_TAIL = (" The bottom right corner of the tray is empty. Plain warm off-white background, soft daylight, camera 30 degrees "
          "above, photorealistic, no text or labels. The meat has clean, smooth knife-cut surfaces, firm texture and matte "
          "creamy-white fat; no bubbly or beaded texture, no blue or purple sheen.")
Z_MEAT = {
    "m-curry-1": "about 14 chunks of fresh raw deep-red goat meat (khashir mangsho) with a little white fat, a few with a small piece of bone.",
    "m-curry-05": "about 7 chunks of fresh raw deep-red goat meat (khashir mangsho) with a little white fat, one or two with a small piece of bone, in a small tray.",
    "m-raan": "one whole raw leg of a small goat (raan), deep red meat with a thin smooth layer of creamy-white fat, the clean white shank bone end showing at one side.",
    "m-chaap": "five small raw goat rib chops in a row, each a small round piece of deep red meat with a thin white fat edge on a thin curved rib bone.",
    "m-boneless": "about 500 g of boneless raw goat meat cut into neat 3 cm cubes, deep red lean meat, no bones.",
    "m-keema": "about 500 g of freshly minced raw goat meat (keema) in a loose mound, deep red with tiny white flecks of fat.",
    "m-nalli": "four thick round slices of raw goat shank (nalli), each deep red meat around a small round white bone with marrow in the centre.",
    "m-kolija": "about 500 g of fresh raw goat liver in a few thick glossy dark maroon slices.",
    "m-paya": "four cleaned raw goat trotters (paya), pale cream skin, side by side, each with a small dark cloven hoof.",
    "m-mogoj": "two fresh raw goat brains, pale pinkish-cream with fine red veins, on crushed ice.",
    "m-bhuri": "about 500 g of cleaned raw goat tripe (bhuri) in palm-sized pieces, pale cream honeycomb texture.",
}


def z_prompt(pid: str, extra: str = "") -> str:
    return f"{extra + ' ' if extra else ''}{Z_HEAD}{Z_MEAT[pid]}{Z_TAIL}"


def workflow_z(pos: str, seed: int, prefix: str) -> dict:
    s = Z_SETTINGS
    return {
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": Z_UNET, "weight_dtype": "default"}},
        "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": Z_CLIP, "type": "lumina2", "device": "default"}},
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": Z_VAE}},
        "4": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["1", 0], "shift": s["shift"]}},
        "5": {"class_type": "CLIPTextEncode", "inputs": {"text": pos, "clip": ["2", 0]}},
        "6": {"class_type": "ConditioningZeroOut", "inputs": {"conditioning": ["5", 0]}},
        "7": {"class_type": "EmptySD3LatentImage", "inputs": {"width": s["width"], "height": s["height"], "batch_size": 1}},
        "8": {"class_type": "KSampler", "inputs": {"model": ["4", 0], "positive": ["5", 0], "negative": ["6", 0],
              "latent_image": ["7", 0], "seed": seed, "steps": s["steps"], "cfg": s["cfg"],
              "sampler_name": s["sampler"], "scheduler": s["scheduler"], "denoise": 1.0}},
        "9": {"class_type": "VAEDecode", "inputs": {"samples": ["8", 0], "vae": ["3", 0]}},
        "10": {"class_type": "SaveImage", "inputs": {"images": ["9", 0], "filename_prefix": prefix}},
    }


def api(path: str, data: dict | None = None, timeout: float = 30):
    req = urllib.request.Request(COMFY + path, data=json.dumps(data).encode() if data is not None else None,
                                 headers={"Content-Type": "application/json"} if data is not None else {})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        body = r.read()
    return json.loads(body) if body[:1] in (b"{", b"[") else body


def comfy_up() -> bool:
    try:
        api("/system_stats", timeout=3)
        return True
    except Exception:
        return False


def ensure_comfy() -> bool:
    """Return True if this script started ComfyUI (so it should stop it afterwards)."""
    if comfy_up():
        return False
    if not shutil.which("omni-video-generator"):
        sys.exit(f"ComfyUI is not running at {COMFY}. Start it, then re-run.")
    print("starting ComfyUI (omni-video-generator comfy start) ...", flush=True)
    subprocess.run(["omni-video-generator", "comfy", "start"], check=True)
    for _ in range(120):
        if comfy_up():
            return True
        time.sleep(1)
    sys.exit("ComfyUI did not come up within 120 s")


def check_model():
    info = api("/object_info/CheckpointLoaderSimple")
    names = info["CheckpointLoaderSimple"]["input"]["required"]["ckpt_name"][0]
    if CKPT not in names:
        sys.exit(f"checkpoint {CKPT} not found in ComfyUI; available: {names}")


def upload(path: Path) -> str:
    boundary = "----taraban" + str(random.randint(10**8, 10**9))
    body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"taraban_init_{path.name}\"\r\n"
            f"Content-Type: image/{path.suffix.lstrip('.').replace('jpg', 'jpeg')}\r\n\r\n").encode() + path.read_bytes() + \
           f"\r\n--{boundary}\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\ntrue\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(COMFY + "/upload/image", data=body,
                                 headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())["name"]


def init_for(pid: str) -> Path | None:
    for ext in (".jpg", ".png"):
        f = INIT_DIR / f"{pid}{ext}"
        if f.exists():
            return f
    return None


def run_one(pid: str, seed: int, idx: int, extra: str, denoise: float | None = None, use_init: bool = True, blur: int | None = None) -> Path:
    pos, neg = prompts_for(pid, extra)
    init = init_for(pid) if use_init and not pid.startswith("b-") else None   # bundle drawings are closed boxes
    d = denoise if denoise is not None else (TRAY_DENOISE if PRODUCTS[pid][0] == "tray" else PACK_DENOISE)
    b = blur if blur is not None else (TRAY_BLUR if PRODUCTS[pid][0] == "tray" else 0)
    wf = workflow(pos, neg, seed, f"taraban/{pid}_c{idx}", upload(init) if init else None, d if init else 1.0, b if init else 0)
    engine = ENGINE if ENGINE != "auto" else ("zimage" if pid in Z_MEAT else "sdxl")
    if engine == "zimage":
        pos, neg, init, d, b = z_prompt(pid, extra), "", None, 1.0, 0
        wf = workflow_z(pos, seed, f"taraban/{pid}_c{idx}")
    t0 = time.time()
    pr = api("/prompt", {"prompt": wf, "client_id": "taraban-gen-photos"})
    prompt_id = pr["prompt_id"]
    while True:
        time.sleep(2)
        hist = api(f"/history/{prompt_id}")
        if prompt_id in hist:
            h = hist[prompt_id]
            status = h.get("status", {})
            if status.get("status_str") == "error":
                raise RuntimeError(f"ComfyUI error for {pid}: {json.dumps(status)[:800]}")
            imgs = [im for out in h["outputs"].values() for im in out.get("images", [])]
            if imgs:
                break
            if status.get("completed"):
                raise RuntimeError(f"no image returned for {pid}")
    im = imgs[0]
    q = urllib.parse.urlencode({"filename": im["filename"], "subfolder": im["subfolder"], "type": im["type"]})
    raw = api(f"/view?{q}", timeout=120)
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    img = img.resize((SETTINGS["final_w"], SETTINGS["final_h"]), Image.LANCZOS)
    CAND_DIR.mkdir(parents=True, exist_ok=True)
    out = CAND_DIR / f"{pid}_c{idx}.jpg"
    img.save(out, "JPEG", quality=92)
    meta = dict(id=pid, candidate=idx, seed=seed, engine=engine,
                model=(Z_UNET if engine == 'zimage' else CKPT), settings=(Z_SETTINGS if engine == 'zimage' else SETTINGS),
                positive=pos, negative=neg,
                init=init.name if init else None, init_denoise=d if init else None, init_blur=b if init else None,
                comfy_file=im, seconds=round(time.time() - t0, 1), made=time.strftime("%Y-%m-%dT%H:%M:%S"))
    out.with_suffix(".json").write_text(json.dumps(meta, indent=2))
    print(f"  {out.relative_to(ROOT)}  seed={seed}  {meta['seconds']} s", flush=True)
    return out


def pick(spec: str):
    pid, _, n = spec.partition("=")
    src = CAND_DIR / f"{pid}_c{n}.jpg"
    if not src.exists():
        sys.exit(f"no candidate {src}")
    img = Image.open(src).convert("RGB").resize((SETTINGS["final_w"], SETTINGS["final_h"]), Image.LANCZOS)
    dst = OUT_DIR / f"{pid}.jpg"
    for quality in (85, 80, 75, 70):
        buf = io.BytesIO()
        img.save(buf, "JPEG", quality=quality, optimize=True, progressive=True)
        if buf.tell() <= 250_000:
            break
    dst.write_bytes(buf.getvalue())
    meta = json.loads(src.with_suffix(".json").read_text()) if src.with_suffix(".json").exists() else {}
    meta.update(picked_from=src.name, jpeg_quality=quality, bytes=buf.tell())
    (CAND_DIR / f"{pid}.picked.json").write_text(json.dumps(meta, indent=2))
    print(f"{dst.relative_to(ROOT)}  <- {src.name}  q={quality}  {buf.tell() // 1024} KB")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("ids", nargs="*", help="product ids (default: all)")
    ap.add_argument("--seeds", type=int, default=3, help="candidates per product (default 3)")
    ap.add_argument("--seed-base", type=int, default=None, help="first seed (default: random)")
    ap.add_argument("--start-index", type=int, default=1, help="candidate number to start at (keeps old ones)")
    ap.add_argument("--extra", default="", help="extra text put in front of the prompt")
    ap.add_argument("--denoise", type=float, default=None, help="img2img strength from the drawn art (default 0.75 trays / 0.80 packs)")
    ap.add_argument("--blur", type=int, default=None, help="blur radius applied to the drawn art before img2img")
    ap.add_argument("--engine", choices=["auto", "zimage", "sdxl"], default="auto", help="image model (default auto)")
    ap.add_argument("--no-init", action="store_true", help="plain text-to-image, ignore scripts/photo_inits/")
    ap.add_argument("--pick", action="append", default=[], metavar="ID=N", help="publish candidate N as the final photo")
    ap.add_argument("--list", action="store_true")
    a = ap.parse_args()

    global ENGINE
    ENGINE = a.engine
    if a.list:
        print("\n".join(PRODUCTS))
        return
    if a.pick:
        for spec in a.pick:
            pick(spec)
        return
    ids = a.ids or list(PRODUCTS)
    bad = [i for i in ids if i not in PRODUCTS]
    if bad:
        sys.exit(f"unknown ids: {bad} (see --list)")
    base = a.seed_base if a.seed_base is not None else random.randint(1, 2**31)

    with open(GPU_LOCK, "w") as lockf:
        print(f"waiting for GPU lock {GPU_LOCK} ...", flush=True)
        fcntl.flock(lockf, fcntl.LOCK_EX)
        started = ensure_comfy()
        try:
            check_model()
            for pid in ids:
                print(f"{pid}:", flush=True)
                for k in range(a.seeds):
                    idx = a.start_index + k
                    run_one(pid, base + 1000 * k + (zlib.crc32(pid.encode()) % 997), idx, a.extra, a.denoise, not a.no_init, a.blur)
        finally:
            try:
                api("/free", {"unload_models": True, "free_memory": True})
            except Exception:
                pass
            if started:
                subprocess.run(["omni-video-generator", "comfy", "stop"], check=False)


if __name__ == "__main__":
    main()
