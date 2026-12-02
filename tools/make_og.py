"""Génère web/og.png (1200x630), l'image d'aperçu quand on partage le lien (WhatsApp, Instagram, X…).
Usage : python -m tools.make_og   (Pillow requis). Même fond et mêmes polices que les images par spot (pipeline/share.py)."""
from pathlib import Path

from PIL import Image, ImageDraw

from pipeline import share
from pipeline.share import FOAM, MUTED, S, SAND, H, W

OUT = Path(__file__).resolve().parent.parent / "web" / "og.png"

img = share._background()
lock = Image.open(OUT.parent / "brand" / "lockup.png").convert("RGBA")
lock.putalpha(lock.getchannel("A").point(lambda v: 0 if v < 12 else v))
lw = 400 * S
lock = lock.resize((lw, int(lw * lock.height / lock.width)), Image.LANCZOS)
lx, ly = 84 * S, 52 * S
img.paste(lock, (lx, ly), lock)
d = ImageDraw.Draw(img)
tx = lx + lw + 64 * S                               # colonne de texte à droite du logo
d.text((tx, 124 * S), "Prévisions surf", font=share._font("Archivo.ttf", 42, 800), fill=FOAM)
d.text((tx, 176 * S), "de la Bretagne au Portugal", font=share._font("Archivo.ttf", 42, 800), fill=FOAM)
d.text((tx, 262 * S), "Houle · vent · marée · coefficient", font=share._font("Manrope.ttf", 30, 600), fill=SAND)
d.text((84 * S, 540 * S), "214 spots · croisés entre plusieurs modèles · vérifiés avec les bouées", font=share._font("Manrope.ttf", 26, 500), fill=MUTED)

OUT.parent.mkdir(parents=True, exist_ok=True)
img.resize((W, H), Image.LANCZOS).save(OUT, optimize=True)
print("OK", OUT, OUT.stat().st_size // 1024, "Ko")
