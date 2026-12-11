"""Restore the existing RB and the accepted services text underneath."""
from pathlib import Path
import runpy
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen

root = Path(__file__).resolve().parents[1]
logo = runpy.run_path(str(root / 'scripts/build-logo.py'))
font = TTFont(root / 'dist/fonts/type-2.ttf')
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()

def text_paths(text, baseline, width=None, scale=None):
    units = sum(font['hmtx'][cmap[ord(c)]][0] for c in text)
    scale = width / units if width else scale
    x = (760 - units * scale) / 2
    paths = []
    for c in text:
        name = cmap[ord(c)]
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(pen)
        paths.append(f'<path d="{pen.getCommands()}" transform="translate({x:.7f} {baseline}) scale({scale:.8f} {-scale:.8f})"/>')
        x += font['hmtx'][name][0] * scale
    return ''.join(paths), scale

line1, label_scale = text_paths('Rénovation · Aménagement · Entretien', 440, width=566)
mark = logo['monogram']()
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 490" role="img" aria-labelledby="rb-title">
<title id="rb-title">RB — Rénovation · Aménagement · Entretien</title>
{logo['defs']}
<g id="rb-mark" transform="translate(47 10)">{mark}</g>
<g id="rb-services" fill="#082b57">{line1}</g>
</svg>'''
(root / 'dist/assets/rb-services.svg').write_text(svg)
print('Exact RB paths retained; all three services on ONE line within the logo width.')
