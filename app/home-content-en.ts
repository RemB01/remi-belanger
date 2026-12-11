import {homeServices} from "./home-services";

const services=homeServices("en");
export const homeHTML=`<a class="skip" href="#contenu">Skip to content</a>
<div class="draft">
<span class="rb-draft-copy">Montréal and surrounding areas</span>
<nav class="rb-language-switch" aria-label="Site language">
<a href="/" lang="fr-CA" hreflang="fr-CA">FR</a>
<a href="/en" lang="en-CA" hreflang="en-CA" aria-current="page">EN</a>
</nav>
</div>
<header class="site-header">
<div class="wrap nav header-grid">
<div class="rb-brand">
<a href="#" aria-label="Rémi Bélanger — home">
<img class="logo" id="rb-header-motion" src="/assets/rb-header-motion-r12.webp" alt="Animated blue and orange RB logo" width="600" height="450">
</a>
</div>
<div class="header-signature" aria-hidden="true">
<span>Handyman</span>
</div>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="header-menu">
<span class="menu-icon" aria-hidden="true">
</span>Menu</button>
<div class="header-menu" id="header-menu">
<nav class="navlinks" id="main-nav" aria-label="Main navigation">
<a href="#travaux">Example of my approach</a>
<a href="#demarche">Our approach</a>
<a href="#remi">Rémi</a>
<a href="#contact">Contact</a>
<a href="/gestion">Management area</a>
<a class="btn" href="#projet">Plan my project</a>
</nav>
<nav class="header-universes rb-four-services" aria-label="Rémi’s services">${services.navigation}</nav>
</div>
</div>
</header>
<main id="contenu">
<div class="wrap hero">
<div class="hero-copy">
<p class="eyebrow">Rémi Bélanger</p>
<h1 class="rb-official-slogan">${services.slogan}</h1>
<p class="intro">In Montréal and the surrounding areas, I can help with your roof, painting, drywall and small repairs.</p>
<div class="actions">
<a class="btn" href="#projet">Plan my project</a>
<a class="btn btn-light" href="#travaux">Watch the video</a>
</div>
</div>
<aside class="rb-welcome" aria-labelledby="rb-welcome-title">
<div id="rb-welcome-character" class="rb-avatar-stage">
<span class="rb-face" role="img" aria-label="Three-quarter cartoon portrait of Rémi Bélanger">
<span class="rb-face-frame">
</span>
</span>
</div>
<div class="rb-welcome-copy">
<p class="eyebrow">Welcome to RB</p>
<div id="rb-intro">
<h2 id="rb-welcome-title">Hi, I’m Rémi!</h2>
<p id="rb-intro-invitation" role="status">Welcome! I can guide you around the site.</p>
<div id="rb-visitor-choices" hidden>
<label class="rb-name-label" for="rb-visitor-name">Your first name <span>(optional)</span>
</label>
<input id="rb-visitor-name" type="text" maxlength="40" autocomplete="given-name" placeholder="What should I call you?">
<div class="rb-intro-actions">
<button type="button" id="rb-accept-guide">Guide me</button>
<button type="button" id="rb-explore">Explore on my own</button>
</div>
</div>
<p class="rb-intro-privacy">The guide uses a synthetic voice.</p>
<p class="rb-intro-privacy">Your first name stays on this page. The guide helps prepare your enquiry; nothing is sent until you submit it.</p>
</div>
</div>
</aside>
</div>
<section class="wrap content rb-services-section" id="services" aria-labelledby="rb-services-title">
<div class="section-head">
<h2 id="rb-services-title">What I do</h2>
</div>
<div class="steps rb-service-grid">${services.cards}</div>
</section>
<section class="wrap remi-work" id="travaux" aria-labelledby="remi-work-title">
   <div class="remi-work-copy">
<p class="eyebrow">Example of my approach</p>
<h2 id="remi-work-title">Repairing roof waterproofing</h2>
<p>Here’s an example of how I approach a roof repair in Montréal. I look for vulnerable areas, then check the condition of the surface and where the membrane joins other materials. After the work, I check the seams and finishing details.</p>
<p>The right repair depends on the condition of the roof.</p>
</div>
   <figure class="remi-work-video">
<div class="media-window">
<video id="chantier-film" controls muted playsinline preload="metadata" poster="/media/chantier-ameliore-poster.jpg" aria-label="Detail of work on a roofing membrane">
<source src="/media/chantier-membrane-ameliore-sans-son.mp4" type="video/mp4">Your browser cannot play this video.</video>
</div>
<figcaption>Roofing membrane · Muted illustration</figcaption>
</figure>
 </section>
<section class="wrap content" id="demarche">
<div class="section-head">
<h2>Let’s start by<br>understanding your needs.</h2>
<p>Let’s discuss what you need, clarify your project and confirm what is possible before making a commitment.</p>
</div>
<div class="steps">
<article class="step">
<h3>What you need</h3>
<p>The space involved, what you would like to change and the result you have in mind.</p>
</article>
<article class="step">
<h3>The useful details</h3>
<p>Your area, any constraints and the questions we need to work through together.</p>
</article>
<article class="step">
<h3>Confirming what comes next</h3>
<p>The work, terms and availability need to be confirmed before an appointment is agreed.</p>
</article>
</div>
</section>
<section class="prep" id="projet">
<div class="wrap prep-grid">
<div>
<p class="eyebrow">Start the conversation</p>
<h2>Tell us what you have in mind.</h2>
<p>Describe your project. Your enquiry will be saved in the management area to help prepare the next steps with you.</p>
<p class="privacy">You will see a confirmation on screen. Prices, availability and appointments still need to be confirmed with Rémi.</p>
</div>
<form class="form-card" id="project-form" method="post" action="/api/demandes" data-locale="en">
<label for="client-name">Your name</label>
<input id="client-name" name="name" autocomplete="name" maxlength="100" required>
<label for="client-email">Your email</label>
<input id="client-email" name="email" type="email" autocomplete="email" maxlength="254" required>
<label for="client-phone">Your phone number <small>(optional)</small>
</label>
<input id="client-phone" name="phone" type="tel" autocomplete="tel" maxlength="40">
<div hidden aria-hidden="true">
<input name="website" id="website" tabindex="-1" autocomplete="off">
</div>
<label for="univers">Type of work</label>
<div class="select-wrap">
<select id="univers" name="universe">
<option value="">To be confirmed</option>${services.options}</select>
</div>
<label for="description">What would you like done?</label>
<textarea id="description" name="description" maxlength="5000" required placeholder="Describe your idea and anything you would like to discuss.">
</textarea>
<label for="secteur">What area is the project in?</label>
<input id="secteur" name="sector" maxlength="150" placeholder="City or neighbourhood — optional">
<p class="hint">Your contact details are used only to handle this enquiry. Please do not include sensitive information or an exact address at this stage.</p>
<button class="btn" type="submit">Send my enquiry</button>
<div id="summary" class="result" role="status" aria-live="polite" hidden>
</div>
</form>
</div>
</section>
<section class="wrap rb-biography" id="remi" aria-labelledby="rb-bio-title">
<figure class="rb-bio-photo">
<img src="/media/remi-biographie-r40.png" width="1143" height="1376" alt="Rémi Bélanger wearing a blue shirt with the RB logo on his pocket" loading="lazy">
<figcaption>Rémi Bélanger</figcaption>
</figure>
<div class="rb-bio-copy">
<p class="eyebrow">Behind RB</p>
<h2 id="rb-bio-title">Meet Rémi.</h2>
<p>I’m Rémi Bélanger. Tell me what needs attention at your place, and we’ll talk through what I can do and where to start.</p>
<a class="btn btn-light" href="#projet">Discuss my project</a>
</div>
</section>
<section class="wrap contact-box" id="contact">
<h2>Contact Rémi</h2>
<p>Email <a href="mailto:info.remibelanger@gmail.com">info.remibelanger@gmail.com</a> or send your enquiry using the form. I’ll get back to you to discuss the work and availability.</p>
</section>
</main>
<footer class="footer">
<div class="wrap">
<span>Rémi Bélanger</span>
<span>Montréal and surrounding areas</span>
</div>
</footer>
<button class="rb-helper-launcher" type="button" data-guide-start aria-label="Ask Rémi for guidance">
<img src="/media/remi-avatar-r23.webp" alt="" width="34" height="40">
<span>Need a hand?</span>
</button>
<p class="rb-guide-end" id="rb-guide-end" role="status" aria-live="polite" hidden>
</p>`;
