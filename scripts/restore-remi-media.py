"""Restore Rémi's supplied portrait and site video without changing the RB."""
from pathlib import Path
import base64,re

root=Path(__file__).resolve().parents[1]
page=root/'dist/index.html';html=page.read_text()
def data(path,mime):
    return f'data:{mime};base64,'+base64.b64encode((root/'dist/media'/path).read_bytes()).decode()
portrait=data('remi-portrait.webp','image/webp')
poster=data('chantier-membrane-poster.jpg','image/jpeg')
figure=f'''<figure class="remi-portrait"><img src="{portrait}" width="1000" height="1250" alt="Portrait de Rémi Boulanger" fetchpriority="high"><figcaption>Rémi Boulanger</figcaption></figure>'''
architecture=re.search(r'<div class="architecture"[\s\S]*?</div></div></div></div>',html)
assert architecture, 'Expected illustration must be located precisely.'
html=html.replace(architecture[0],figure+'</div>',1)
section=f'''<section class="wrap remi-work" id="travaux" aria-labelledby="remi-work-title"><div class="remi-work-copy"><p class="eyebrow">Sur le terrain</p><h2 id="remi-work-title">Son travail, en images.</h2><p>Un aperçu de chantier partagé par Rémi : une membrane soudée au chalumeau.</p></div><figure class="remi-work-video"><video controls playsinline preload="metadata" poster="{poster}" aria-label="Vidéo de chantier partagée par Rémi"><source src="media/chantier-membrane.mp4" type="video/mp4">Votre navigateur ne peut pas lire cette vidéo.</video><figcaption>Un exemple de chantier · Vidéo partagée par Rémi</figcaption></figure></section>'''
html=html.replace('<div class="band">',section+'<div class="band">',1)
html=html.replace('<a href="#demarche">La démarche</a>','<a href="#travaux">Les images</a>',1)
html=html.replace('<a class="btn btn-light" href="#demarche">Voir la démarche</a>','<a class="btn btn-light" href="#travaux">Voir la vidéo</a>',1)
html=html.replace('Rémi Boulanger · Résidentiel</p>','Rémi Boulanger</p>',1)
css='''
.remi-portrait{position:relative;min-width:0;margin:0;overflow:hidden;border-radius:6px;background:#d2d5d8}.remi-portrait img{display:block;width:100%;height:auto;aspect-ratio:4/5;object-fit:cover}.remi-portrait figcaption{position:absolute;left:20px;right:20px;bottom:20px;background:#fffffff2;border-left:4px solid #ff5a0a;padding:13px 16px;color:#082b57;font:600 20px/1.4 "Plus Jakarta Sans",sans-serif}.remi-work{display:grid;grid-template-columns:1fr .85fr;gap:70px;padding-block:60px 80px;align-items:center}.remi-work-copy p:not(.eyebrow){font-size:20px;color:#52677a;max-width:480px}.remi-work-copy h2{max-width:480px}.remi-work-video{width:min(100%,360px);margin:0 auto;overflow:hidden;border-radius:6px;background:#082b57}.remi-work-video video{display:block;width:100%;height:auto;aspect-ratio:512/910;max-height:570px;object-fit:contain;background:#082b57}.remi-work-video figcaption{padding:13px 17px;font:400 14px/1.5 "Plus Jakarta Sans",sans-serif;color:#fff}
@media(max-width:780px){.remi-portrait{max-width:100%}.remi-portrait img{max-height:430px;object-position:50% 18%}.remi-work{grid-template-columns:1fr;gap:26px;padding-block:30px 55px}.remi-work-copy p:not(.eyebrow){font-size:18px}.remi-work-video{width:min(100%,340px)}.remi-work-video video{max-height:560px}.remi-portrait figcaption{left:15px;right:15px;bottom:15px;font-size:18px}}
'''
html=html.replace('</style>',css+'</style>',1)
page.write_text(html)
print('Portrait restored in hero; original chantier video restored in a visible section.')
