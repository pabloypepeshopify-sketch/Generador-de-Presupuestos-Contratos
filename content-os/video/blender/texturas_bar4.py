"""Texturas de «Si yo tuviera un bar»: el rótulo de la maqueta."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, numpy as np
T = os.environ.get('BAR4', '/tmp/claude-0/s/395794575478/scratchpad/bar4/') + 'tex/'; f = lambda n, s: ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{n}.otf', s)
def base(w, h, c): return Image.fromarray(np.clip(np.float32(c) + np.random.default_rng(3).normal(0, 3, (h, w, 1)), 0, 255).astype(np.uint8))
i = base(1700, 500, (150, 24, 20)); d = ImageDraw.Draw(i); d.rounded_rectangle((26, 26, 1674, 474), 46, outline=(255, 214, 120), width=16); d.text((850, 250), 'MI BAR', font=f('Black', 330), fill=(255, 238, 205), anchor='mm'); i.save(T + 'mibar.png')
i = base(1700, 600, (24, 14, 48)); d = ImageDraw.Draw(i); d.rounded_rectangle((24, 24, 1676, 576), 60, outline=(255, 206, 40), width=20); d.text((850, 300), 'TRIVIAL', font=f('Black', 360), fill=(255, 224, 70), anchor='mm'); i.save(T + 'trivial.png')
