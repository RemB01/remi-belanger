from pathlib import Path
import re

root=Path(__file__).resolve().parents[1]
page=root/'dist/index.html'
html=page.read_text()
assert 'id="logo-animation"' not in html
match=re.search(r'<a href="#" aria-label="Rémi Boulanger — accueil">(<img class="logo"[^>]+>)</a>',html)
assert match, 'Existing logo link must be identified precisely.'
poster=re.search(r'src="([^"]+)"',match[1])[1]
replacement='<a href="#" data-logo-animation aria-label="Voir le logo animé de Rémi Boulanger">'+match[1]+'<span class="logo-animation-label">Voir l’animation</span></a>'
html=html.replace(match[0],replacement,1)
css='''
[data-logo-animation]{display:flex;flex-direction:column;align-items:flex-start;gap:5px}.logo-animation-label{font:500 14px/1.5 var(--font-body,"Plus Jakarta Sans",sans-serif);color:#52677a;text-decoration:underline;text-underline-offset:3px}
#logo-animation{width:min(1100px,96vw);border:0;padding:0;border-radius:6px;background:#fff;color:#082b57;box-shadow:0 20px 90px #0006}#logo-animation::backdrop{background:#061c37dd}#logo-animation .film-head{padding:16px 20px;display:flex;align-items:center;justify-content:space-between;gap:20px;font:600 17px/1.5 "Plus Jakarta Sans",sans-serif}#logo-animation button{font:500 16px/1.4 "Plus Jakarta Sans",sans-serif;border:1px solid #c5d1de;background:#fff;border-radius:4px;color:#082b57;padding:8px 13px;cursor:pointer}#logo-animation video{display:block;width:100%;height:auto;aspect-ratio:8/3;background:#fff}body:has(#logo-animation[open]){overflow:hidden}
'''
html=html.replace('</style>',css+'</style>',1)
dialog='<dialog id="logo-animation" aria-labelledby="film-title"><div class="film-head"><span id="film-title">Rémi Boulanger</span><button type="button" id="close-logo-animation" aria-label="Fermer l’animation">Fermer</button></div><video id="logo-film" controls playsinline preload="metadata" poster="'+poster+'" aria-label="Animation 3D du logo RBoulanger"><source src="media/rb-logo-animation.mp4" type="video/mp4"></video></dialog>'
js='''<script>
(()=>{const link=document.querySelector('[data-logo-animation]');const dialog=document.getElementById('logo-animation');const video=document.getElementById('logo-film');link.addEventListener('click',event=>{event.preventDefault();dialog.showModal();video.currentTime=0;video.play().catch(()=>{})});document.getElementById('close-logo-animation').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{video.pause();link.focus()});dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()})})();
</script>'''
html=html.replace('</body>',dialog+js+'</body>')
page.write_text(html)
print('Animation player added without changing the existing logo or page copy.')
