# Génère les niveaux de détail (LOD) des textures planétaires.
#
# Source : design/textures-src/ (originaux 4K/8K, non publiés)
# Sortie : public/textures/<nom>/<largeur>.jpg|png (512, 2048, 4096, 8192)
#
# Le site affiche d'abord la version 512 px (quelques dizaines de Ko, floue),
# puis remplace la texture par 2K, 4K et enfin 8K au fil des téléchargements.
#
#   python scripts/make-texture-lods.py
import json
import os
import sys

from PIL import Image

Image.MAX_IMAGE_PIXELS = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "design", "textures-src")
OUT = os.path.join(ROOT, "public", "textures")
TIERS = [512, 2048, 4096, 8192]

# nom publié -> fichier source
TEXTURES = {
    "earth-day": "8k_earth_daymap.jpg",
    "earth-night": "8k_earth_nightmap.jpg",
    "earth-specular": "8k_earth_specular_map.jpg",
    "earth-clouds": "cloud-texture.jpg",
    "moon": "8k_moon.jpg",
    "moon-bump": "moonBump.jpg",
    "mars": "8k_mars.jpg",
    "mars-bump": "marsBump.jpg",
    "mercury": "8k_mercury.jpg",
    "mercury-enhanced": "8k_mercuryAmplifié.jpg",
    "mercury-bump": "mercuryBump.jpg",
    "venus": "8k_venus.jpg",
    "venus-bump": "venusBump.jpg",
    "venus-atmosphere": "venusAtmosphere.jpg",
    "jupiter": "8k_jupiter.jpg",
    "jupiter-bump": "jupiterBump.jpg",
    "saturn": "8k_saturn.jpg",
    "saturn-clouds": "saturnclouds.png",
    "uranus": "8k_uranus.jpg",
    "uranus-bump": "uranusBump.jpg",
    "neptune": "8k_neptune.jpg",
    "neptune-bump": "neptuneBump.jpg",
    "sun": "8k_sun.jpg",
    "sun-bump": "sunBump.jpg",
}


def main():
    manifest = {}
    only = set(sys.argv[1:])
    for name, source in TEXTURES.items():
        if only and name not in only:
            continue
        path = os.path.join(SRC, source)
        image = Image.open(path)
        has_alpha = image.mode in ("RGBA", "LA")
        image = image.convert("RGBA" if has_alpha else "RGB")
        native = image.width
        target_dir = os.path.join(OUT, name)
        os.makedirs(target_dir, exist_ok=True)
        tiers = [t for t in TIERS if t < native] + [min(native, TIERS[-1])]
        tiers = sorted(set(tiers))
        entries = []
        for width in tiers:
            height = max(1, round(width * image.height / image.width))
            resized = image if width == native else image.resize((width, height), Image.LANCZOS)
            ext = "png" if has_alpha else "jpg"
            target = os.path.join(target_dir, f"{width}.{ext}")
            if has_alpha:
                resized.save(target, optimize=True)
            else:
                quality = 72 if width <= 512 else 84
                resized.save(target, quality=quality, optimize=True, progressive=True)
            entries.append({"w": width, "file": f"{width}.{ext}", "bytes": os.path.getsize(target)})
            print(f"{name:18} {width:5} px  {os.path.getsize(target) // 1024:7} Ko")
        manifest[name] = entries

    manifest_path = os.path.join(OUT, "manifest.json")
    if only and os.path.exists(manifest_path):
        with open(manifest_path, encoding="utf-8") as f:
            manifest = {**json.load(f), **manifest}
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=1)


if __name__ == "__main__":
    main()
