from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen

root = Path(__file__).resolve().parents[1]
assets = root / 'dist' / 'assets'
assets.mkdir(parents=True, exist_ok=True)

# Every coloured component is an independent contour. No raster overlays.
r_path = ('M50 110H235C301 110 342 146 342 190'
          'C342 230 318 257 282 267L376 370H298L200 270H117L50 219'
          'H235C264 219 282 210 282 191C282 176 264 170 235 170H50Z')
b_path = ('M434 110H480C550 110 594 142 594 190'
          'C594 220 576 244 552 254C592 266 616 288 616 313'
          'C616 350 578 370 510 370H374V310H505'
          'C535 310 554 309 554 296C554 283 530 270 505 270'
          'H434V210H480C513 210 534 205 534 190'
          'C534 176 513 170 480 170H434Z')
r_orange = 'M50 227L110 273V370H50Z'
b_orange = 'M372 110H430V281L372 237Z'

font = TTFont(root / 'dist/fonts/type-5.ttf')
glyphs = font.getGlyphSet()
cmap = font.getBestCmap()
cap = font['OS/2'].sCapHeight
scale = 180 / cap
cursor = 630
word = []
for char in 'OULANGER':
    name = cmap[ord(char)]
    pen = SVGPathPen(glyphs)
    glyphs[name].draw(pen)
    word.append(f'<path d="{pen.getCommands()}" transform="translate({cursor:.4f} 370) scale({scale:.6f} {-scale:.6f})"/>')
    cursor += (font['hmtx'][name][0] - 30) * scale
width = round(cursor + 45)

defs = '''<defs>
  <filter id="carved" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="2.1" result="soft"/>
    <feOffset in="soft" dx="3.5" dy="4" result="down"/>
    <feComposite in="SourceAlpha" in2="down" operator="out" result="innerTop"/>
    <feFlood flood-color="#00050c" flood-opacity=".95" result="ink"/>
    <feComposite in="ink" in2="innerTop" operator="in" result="shadow"/>
    <feOffset in="soft" dx="-1.8" dy="-2" result="up"/>
    <feComposite in="SourceAlpha" in2="up" operator="out" result="innerBottom"/>
    <feFlood flood-color="#47617a" flood-opacity=".48" result="light"/>
    <feComposite in="light" in2="innerBottom" operator="in" result="highlight"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="shadow"/><feMergeNode in="highlight"/></feMerge>
  </filter>
</defs>'''

def monogram(relief=True):
    return f'''<path id="roof" d="M50 80L333 22L616 80" fill="none" stroke="#ff5a0a" stroke-width="18" stroke-linecap="butt" stroke-linejoin="miter"/>
<path id="r" d="{r_path}" fill="#082b57"/>
<path id="b" d="{b_path}" fill="{'#071f3b' if relief else '#082b57'}" {'filter="url(#carved)"' if relief else ''}/>
<path id="r-insert" d="{r_orange}" fill="#ff5a0a"/>
<path id="b-insert" d="{b_orange}" fill="#ff5a0a"/>'''

def make_svg(relief=True):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 425" role="img" aria-labelledby="title desc">
<title id="title">Rémi Boulanger</title>
<desc id="desc">RB ouvert, inserts orange détachés, B en creux, prolongé par oulanger.</desc>
{defs if relief else ''}
{monogram(relief)}
<g id="wordmark" fill="#082b57">{''.join(word)}</g>
</svg>'''

(assets / 'rboulanger-vectoriel.svg').write_text(make_svg())
(assets / 'rboulanger-aplat.svg').write_text(make_svg(False))

full_name='RÉMI BOULANGER'
name_units=sum(font['hmtx'][cmap[ord(c)]][0] for c in full_name)
name_scale=566/name_units
name_paths=[]
x=50
for c in full_name:
    n=cmap[ord(c)]
    pen=SVGPathPen(glyphs); glyphs[n].draw(pen)
    name_paths.append(f'<path d="{pen.getCommands()}" transform="translate({x:.4f} 446) scale({name_scale:.6f} {-name_scale:.6f})"/>')
    x+=font['hmtx'][n][0]*name_scale
compact=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 666 490" role="img" aria-labelledby="title">
<title id="title">Rémi Boulanger — composition compacte</title>{defs}
{monogram()}<g fill="#082b57">{''.join(name_paths)}</g></svg>'''
(assets/'rb-remi-boulanger-compact.svg').write_text(compact)
print(f'Contours updated; B stroke 60, upper orange length 171 instead of 122; seam 4; roof 18 instead of 10; suffix height 180 instead of 200.')
