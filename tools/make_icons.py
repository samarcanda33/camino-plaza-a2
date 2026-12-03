#!/usr/bin/env python3
"""Crea totes les icones de l'app a partir del teu logotip (PNG o JPG, millor quadrat).

Ús:  pip install pillow
     python3 tools/make_icons.py el-meu-logo.png
"""
import sys, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = Image.open(sys.argv[1]).convert("RGBA")
w, h = src.size; side = max(w, h)
sq = Image.new("RGBA", (side, side), (255, 255, 255, 0)); sq.paste(src, ((side - w) // 2, (side - h) // 2))
def save(name, size, pad=0.0, bg=None):
    canvas = Image.new("RGBA", (size, size), bg or (255, 255, 255, 0))
    inner = int(size * (1 - 2 * pad)); img = sq.resize((inner, inner), Image.LANCZOS)
    canvas.alpha_composite(img, ((size - inner) // 2, (size - inner) // 2))
    canvas.save(os.path.join(ROOT, "icons", name))
save("icon-192.png", 192); save("icon-512.png", 512); save("favicon-32.png", 32)
save("apple-touch-icon.png", 180, 0.06, (255, 255, 255, 255))
save("icon-maskable-512.png", 512, 0.12, (234, 244, 241, 255))
sq.resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, "icons", "logo.png"))
print("Icones actualitzades a icons/. Recorda pujar també icons/logo.png i canviar la versió a sw.js.")
