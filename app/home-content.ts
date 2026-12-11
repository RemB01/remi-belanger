import {homeServices} from "./home-services";

const services=homeServices("fr");
export const homeHTML=`<a class="skip" href="#contenu">Aller au contenu</a>
<div class="draft">
<span class="rb-draft-copy">Montréal et environs</span>
<nav class="rb-language-switch" aria-label="Langue du site">
<a href="/" lang="fr-CA" hreflang="fr-CA" aria-current="page">FR</a>
<a href="/en" lang="en-CA" hreflang="en-CA">EN</a>
</nav>
</div>
<header class="site-header">
<div class="wrap nav header-grid">
<div class="rb-brand">
<a href="#" aria-label="Rémi Bélanger — accueil">
<img class="logo" id="rb-header-motion" src="/assets/rb-header-motion-r12.webp" alt="Animation 3D du logo RB bleu et orange" width="600" height="450">
</a>
</div>
<div class="header-signature" aria-hidden="true">
<span>Homme à tout faire</span>
</div>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="header-menu">
<span class="menu-icon" aria-hidden="true">
</span>Menu</button>
<div class="header-menu" id="header-menu">
<nav class="navlinks" id="main-nav" aria-label="Navigation principale">
<a href="#travaux">Exemple de méthode</a>
<a href="#demarche">La démarche</a>
<a href="#remi">Rémi</a>
<a href="#contact">Contact</a>
<a href="/gestion">Espace de gestion</a>
<a class="btn" href="#projet">Préparer mon projet</a>
</nav>
<nav class="header-universes rb-four-services" aria-label="Services de Rémi">${services.navigation}</nav>
</div>
</div>
</header>
<main id="contenu">
<div class="wrap hero">
<div class="hero-copy">
<p class="eyebrow">Rémi Bélanger</p>
<h1 class="rb-official-slogan">${services.slogan}</h1>
<p class="intro">À Montréal et dans les environs, je t’aide avec ta toiture, ta peinture, tes murs et tes petits travaux.</p>
<div class="actions">
<a class="btn" href="#projet">Préparer mon projet</a>
<a class="btn btn-light" href="#travaux">Voir la vidéo</a>
</div>
</div>
<aside class="rb-welcome" aria-labelledby="rb-welcome-title">
<div id="rb-welcome-character" class="rb-avatar-stage">
<span class="rb-face" role="img" aria-label="Avatar cartoon de Rémi Bélanger, de trois quarts">
<span class="rb-face-frame">
</span>
</span>
</div>
<div class="rb-welcome-copy">
<p class="eyebrow">Bienvenue chez RB</p>
<div id="rb-intro">
<h2 id="rb-welcome-title">Salut, moi c’est Rémi !</h2>
<p id="rb-intro-invitation" role="status">Bienvenue ! Je peux t’accompagner pendant ta visite.</p>
<div id="rb-visitor-choices" hidden>
<label class="rb-name-label" for="rb-visitor-name">Ton prénom <span>(facultatif)</span>
</label>
<input id="rb-visitor-name" type="text" maxlength="40" autocomplete="given-name" placeholder="Comment je peux t’appeler ?">
<div class="rb-intro-actions">
<button type="button" id="rb-accept-guide">Guide-moi</button>
<button type="button" id="rb-explore">Je visite seul</button>
</div>
</div>
<p class="rb-intro-privacy">Voix de synthèse du guide.</p>
<p class="rb-intro-privacy">Ton prénom reste dans cette page. Le guide prépare ta demande ; rien ne part sans ton envoi.</p>
</div>
</div>
</aside>
</div>
<section class="wrap content rb-services-section" id="services" aria-labelledby="rb-services-title">
<div class="section-head">
<h2 id="rb-services-title">Ce que je fais</h2>
</div>
<div class="steps rb-service-grid">${services.cards}</div>
</section>
<section class="wrap remi-work" id="travaux" aria-labelledby="remi-work-title">
   <div class="remi-work-copy">
<p class="eyebrow">Exemple de méthode</p>
<h2 id="remi-work-title">Reprendre l’étanchéité d’une toiture</h2>
<p>Voici un exemple type d’intervention à Montréal. Je repère d’abord les endroits sensibles, puis je vérifie l’état du support et les raccords de la membrane. Une fois le travail fait, je vérifie les joints et les finitions.</p>
<p>Le type d’intervention dépend de l’état de la toiture.</p>
</div>
   <figure class="remi-work-video">
<div class="media-window">
<video id="chantier-film" controls muted playsinline preload="metadata" poster="/media/chantier-ameliore-poster.jpg" aria-label="Détail d’une intervention sur une membrane de toiture">
<source src="/media/chantier-membrane-ameliore-sans-son.mp4" type="video/mp4">Votre navigateur ne peut pas lire cette vidéo.</video>
</div>
<figcaption>Membrane de toiture · Vidéo illustrative sans son</figcaption>
</figure>
 </section>
<section class="wrap content" id="demarche">
<div class="section-head">
<h2>Commencer par<br>bien se comprendre.</h2>
<p>Parlons de ton besoin, précisons ton projet et confirmons les possibilités avant tout engagement.</p>
</div>
<div class="steps">
<article class="step">
<h3>Ton besoin</h3>
<p>Le lieu concerné, ce que tu souhaites changer et le résultat que tu imagines.</p>
</article>
<article class="step">
<h3>Les détails utiles</h3>
<p>Ton secteur, tes contraintes et les questions à éclaircir ensemble.</p>
</article>
<article class="step">
<h3>La suite à confirmer</h3>
<p>Les travaux possibles, les modalités et les disponibilités, avant de convenir d’une intervention.</p>
</article>
</div>
</section>
<section class="prep" id="projet">
<div class="wrap prep-grid">
<div>
<p class="eyebrow">Préparer la conversation</p>
<h2>Quelques mots pour poser ton idée.</h2>
<p>Décris ton projet. Ta demande sera enregistrée dans l’espace de gestion pour préparer la suite avec toi.</p>
<p class="privacy">La réception est confirmée à l’écran. Les prix, disponibilités et rendez-vous restent à confirmer avec Rémi.</p>
</div>
<form class="form-card" id="project-form" method="post" action="/api/demandes" data-locale="fr">
<label for="client-name">Ton nom</label>
<input id="client-name" name="name" autocomplete="name" maxlength="100" required>
<label for="client-email">Ton courriel</label>
<input id="client-email" name="email" type="email" autocomplete="email" maxlength="254" required>
<label for="client-phone">Ton téléphone <small>(facultatif)</small>
</label>
<input id="client-phone" name="phone" type="tel" autocomplete="tel" maxlength="40">
<div hidden aria-hidden="true">
<input name="website" id="website" tabindex="-1" autocomplete="off">
</div>
<label for="univers">Type de travaux</label>
<div class="select-wrap">
<select id="univers" name="universe">
<option value="">À préciser</option>${services.options}</select>
</div>
<label for="description">Que veux-tu faire ?</label>
<textarea id="description" name="description" maxlength="5000" required placeholder="Décris ton idée et les points à éclaircir.">
</textarea>
<label for="secteur">Dans quel secteur ?</label>
<input id="secteur" name="sector" maxlength="150" placeholder="Ville ou quartier — facultatif">
<p class="hint">Tes coordonnées servent uniquement à prendre en charge cette demande. N’indique pas d’informations sensibles ni d’adresse précise à ce stade.</p>
<button class="btn" type="submit">Envoyer ma demande</button>
<div id="summary" class="result" role="status" aria-live="polite" hidden>
</div>
</form>
</div>
</section>
<section class="wrap rb-biography" id="remi" aria-labelledby="rb-bio-title">
<figure class="rb-bio-photo">
<img src="/media/remi-biographie-r40.png" width="1143" height="1376" alt="Portrait de Rémi Bélanger en chemise bleue avec le logo RB sur sa poche" loading="lazy">
<figcaption>Rémi Bélanger</figcaption>
</figure>
<div class="rb-bio-copy">
<p class="eyebrow">Derrière RB</p>
<h2 id="rb-bio-title">Rémi, tout simplement.</h2>
<p>Je m’appelle Rémi Bélanger. Parle-moi de ce qui demande de l’attention chez toi. On verra ensemble ce que je peux faire et par où commencer.</p>
<a class="btn btn-light" href="#projet">Parler de mon projet</a>
</div>
</section>
<section class="wrap contact-box" id="contact">
<h2>Contacter Rémi</h2>
<p>Écris à <a href="mailto:info.remibelanger@gmail.com">info.remibelanger@gmail.com</a> ou envoie ta demande avec le formulaire. Je te répondrai pour préciser le travail et les disponibilités.</p>
</section>
</main>
<footer class="footer">
<div class="wrap">
<span>Rémi Bélanger</span>
<span>Montréal et environs</span>
</div>
</footer>
<button class="rb-helper-launcher" type="button" data-guide-start aria-label="Rappeler Rémi pour être guidé">
<img src="/media/remi-avatar-r23.webp" alt="" width="34" height="40">
<span>Besoin d’aide ?</span>
</button>
<p class="rb-guide-end" id="rb-guide-end" role="status" aria-live="polite" hidden>
</p>`;
