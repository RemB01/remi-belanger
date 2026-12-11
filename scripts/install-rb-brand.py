"""Synchronize the published header with RB and its single-line services label."""
from pathlib import Path
import base64, re

root=Path(__file__).resolve().parents[1]
page=root/'dist/index.html'
html=page.read_text()
poster='data:image/png;base64,'+base64.b64encode((root/'dist/assets/rb-services.png').read_bytes()).decode()
old=re.search(r'<a(?: class="rb-brand")? href="#" aria-label="Rémi Boulanger — accueil"><img class="logo"[^>]+></a>',html)
assert old
brand=f'<a class="rb-brand" href="#" aria-label="Rémi Boulanger — accueil"><img class="logo" src="{poster}" alt="RB — Rénovation · Aménagement · Entretien" width="760" height="490"></a>'
html=html.replace(old[0],brand,1)
html=re.sub(r'<section id="propositions-logo"[\s\S]*?</section>','',html,count=1)
html=html.replace('<title>Rémi Boulanger — Résidentiel</title>','<title>Rémi Boulanger — Rénovation, aménagement, entretien</title>')
html=html.replace('</style>','''
/* Current signature: identical RB contours and one services line within its width. */
.rb-brand{display:block;flex:0 0 auto;max-width:100%;width:300px}.rb-brand .logo{display:block;width:100%;max-width:100%;height:auto}.nav{padding-block:14px}
@media(max-width:780px){.rb-brand{width:300px;max-width:100%}}
</style>''',1)
page.write_text(html)
print('Header synchronized with single-line RB. Obsolete comparison panel removed.')
