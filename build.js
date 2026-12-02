'use strict';

const fs   = require('fs');
const path = require('path');

// ── Helpers ───────────────────────────────────────────────────────────────────

function escapeAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Convert absolute asset path (/assets/...) to relative (../assets/...)
// Collection pages live in collections/ so assets are one level up.
function rel(p) {
  return p ? p.replace(/^\//, '../') : '';
}

// Nom SEO d'une collection : sert au <title> et au H1.
// Par défaut « Robes de mariée <marque> », sauf cas particuliers.
const SEO_NAMES = {
  'modeca-courtes': 'Robes de mariée courtes Modeca',
  'amelie-bella':   'Robes de mariée grande taille Amélie Bella',
};

function seoName(c) {
  return SEO_NAMES[c.slug] || `Robes de mariée ${c.title}`;
}

// ── Collection order ──────────────────────────────────────────────────────────

// Order used in the navigation dropdown
const NAV_ORDER = [
  'amelie', 'pronuptia', 'libelle', 'randy-fenoli',
  'modeca-courtes', 'modeca-papillon', 'eddy-k', 'justin-alexander'
];

// Order used in the footer (modeca-courtes excluded, justin-alexander moved up)
const FOOTER_ORDER = [
  'amelie', 'pronuptia', 'justin-alexander', 'randy-fenoli',
  'libelle', 'modeca-papillon', 'eddy-k'
];

// ── Load data ─────────────────────────────────────────────────────────────────

const DATA_DIR = path.join(__dirname, '_data');

const settings = JSON.parse(
  fs.readFileSync(path.join(DATA_DIR, 'settings.json'), 'utf-8')
);

// Une robe marquée « hidden: true » dans le JSON reste dans les données
// mais n'apparaît plus nulle part sur le site (robes retirées de la boutique).
function loadCollection(file) {
  const c = JSON.parse(fs.readFileSync(file, 'utf-8'));
  c.dresses = (c.dresses || []).filter(d => !d.hidden);
  return c;
}

const bySlug = {};
for (const slug of NAV_ORDER) {
  bySlug[slug] = loadCollection(path.join(DATA_DIR, 'collections', `${slug}.json`));
}

const navCollections    = NAV_ORDER.map(s => bySlug[s]);
const footerCollections = FOOTER_ORDER.map(s => bySlug[s]);

// ── Partials ──────────────────────────────────────────────────────────────────

// Collections dont la page est remplacée par une page « style » (redirection 301 dans vercel.json)
const COLLECTION_HREF = { 'modeca-courtes': '../robe-de-mariee-courte.html' };
const colHref = c => COLLECTION_HREF[c.slug] || `${c.slug}.html`;

function navDropdown() {
  return navCollections.map(c => {
    const n = c.dresses.length;
    return `            <a href="${colHref(c)}">${escapeHtml(c.nav_label)} <span class="dd-count">${n} robe${n > 1 ? 's' : ''}</span></a>`;
  }).join('\n');
}

function heroSection(c) {
  const n = c.dresses.length;
  const count = `${n} robe${n > 1 ? 's' : ''}`;
  if (c.hero_image) {
    return `  <!-- PAGE HERO -->
  <section class="page-hero" id="page-hero">
    <div class="page-hero__bg">
      <picture><source srcset="${escapeAttr(rel(c.hero_image).replace(/\.jpg$/i, '.webp'))}" type="image/webp"><img src="${escapeAttr(rel(c.hero_image))}" alt="${escapeAttr(c.title)}" style="width:100%;height:100%;object-fit:cover;object-position:top center;position:absolute;inset:0;"></picture>
    </div>
    <div class="page-hero__overlay"></div>
    <div class="page-hero__content">
      <span class="eyebrow">${count}</span>
      <h1><em>${escapeHtml(seoName(c))}</em></h1>
    </div>
  </section>`;
  }
  return `  <!-- PAGE HERO -->
  <section class="page-hero" id="page-hero">
    <div class="page-hero__bg">
      <div style="width:100%;height:100%;background:${escapeAttr(c.hero_gradient)};position:absolute;inset:0;"></div>
    </div>
    <div class="page-hero__overlay"></div>
    <div class="page-hero__content">
      <span class="eyebrow">${count}</span>
      <h1><em>${escapeHtml(seoName(c))}</em></h1>
    </div>
  </section>`;
}

function collectionIntro(c) {
  const n = c.dresses.length;
  const count = `${n} robe${n > 1 ? 's' : ''} disponible${n > 1 ? 's' : ''}`;
  const logoLine = c.logo
    ? `        <img src="${escapeAttr(rel(c.logo))}" alt="${escapeAttr(c.title)}" class="collection-intro__logo">\n`
    : '';
  return `  <!-- COLLECTION INTRO -->
  <div class="container">
    <div class="collection-intro">
      <div>
${logoLine}        <div class="collection-intro__brand">${escapeHtml(c.title)}</div>
        <div class="collection-intro__count eyebrow">${count}</div>
      </div>
      <div>
        <p class="collection-intro__desc">${escapeHtml(c.description)}</p>
        <a href="../rendez-vous.html" class="btn btn--dark"><span>Essayer en boutique</span></a>
      </div>
    </div>
  </div>`;
}

function dressCard(dress, brand, idx) {
  const delay     = `reveal-d${(idx % 4) + 1}`;
  const brandAttr = escapeAttr(brand);
  const nameAttr  = escapeAttr(dress.name);

  let dataAttrs = `data-lightbox data-brand="${brandAttr}" data-name="${nameAttr}"`;

  if (dress.additional_photos && dress.additional_photos.length > 0) {
    const photos = dress.additional_photos.map(p => rel(p)).join(',');
    dataAttrs += ` data-photos="${escapeAttr(photos)}"`;
  }

  if (dress.description) {
    dataAttrs += ` data-description="${escapeAttr(dress.description)}"`;
  }

  dataAttrs += ` data-full="${escapeAttr(dress.main_photo ? rel(dress.main_photo) : '')}"`;

  let imgContent;
  if (dress.main_photo) {
    imgContent = `          <img src="${escapeAttr(rel(dress.main_photo))}" alt="${escapeAttr(dress.name)} — ${escapeAttr(brand)}" loading="lazy">`;
  } else {
    imgContent = `          <div class="dress-card__placeholder" style="background:${escapeAttr(dress.placeholder_color)};">
            <svg class="dress-icon-svg" viewBox="0 0 80 130" fill="none" xmlns="http://www.w3.org/2000/svg">
              <ellipse cx="40" cy="14" rx="11" ry="13" fill="currentColor" opacity="0.3"/>
              <path d="M29 27 C32 35 48 35 51 27 L68 70 L75 130 L5 130 L12 70 Z" fill="currentColor" opacity="0.2"/>
              <path d="M29 27 C32 36 48 36 51 27" stroke="currentColor" stroke-width="1.5" fill="none" opacity="0.5"/>
            </svg>
          </div>`;
  }

  return `      <div class="dress-card reveal ${delay}" ${dataAttrs}>
        <div class="dress-card__img-wrap">
${imgContent}
          <div class="dress-card__overlay"><div class="dress-card__overlay-txt">Agrandir</div></div>
        </div>
        <div class="dress-card__info">
          <div class="dress-card__brand">${escapeHtml(brand)}</div>
          <div class="dress-card__name">${escapeHtml(dress.name)}</div>
        </div>
      </div>`;
}

function dressGrid(c) {
  const cards = c.dresses.map((d, i) => dressCard(d, c.title, i)).join('\n\n');
  return `  <!-- DRESS GRID -->
  <div class="container">
    <div class="collection-dresses-grid">

${cards}

    </div>
  </div>`;
}

function footerHours() {
  return settings.hours.map(h =>
    `                    <div class="hours-row"><span class="day">${escapeHtml(h.days)}</span><span>${escapeHtml(h.hours)}</span></div>`
  ).join('\n');
}

function footerLinks() {
  return footerCollections.map(c =>
    `              <a href="${colHref(c)}">${escapeHtml(c.nav_label)}</a>`
  ).join('\n');
}

// ── Shell template (contenu rendu dynamiquement par collection-page.js) ───────
// Le build génère uniquement le squelette HTML avec les meta SEO et la nav.
// Tout le contenu (robes, horaires, intro…) est chargé depuis les JSON au runtime.

function generatePage(c) {
  const SITE = 'https://pronuptia-lyon.fr';
  const breadcrumbSchema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': [
      { '@type': 'ListItem', 'position': 1, 'name': 'Accueil',     'item': `${SITE}/` },
      { '@type': 'ListItem', 'position': 2, 'name': 'Collections', 'item': `${SITE}/galerie.html` },
      { '@type': 'ListItem', 'position': 3, 'name': c.title,       'item': `${SITE}/collections/${c.slug}.html` }
    ]
  });
  const collectionSchema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    'name': `${c.title} — Pronuptia Lyon`,
    'description': c.meta_description || c.description,
    'url': `${SITE}/collections/${c.slug}.html`,
    'isPartOf': { '@type': 'WebSite', 'name': 'Pronuptia Lyon', 'url': `${SITE}/` },
    'mainEntity': {
      '@type': 'ItemList',
      'name': `Robes de mariée ${c.title}`,
      'numberOfItems': (c.dresses || []).length,
      'itemListElement': (c.dresses || []).map((d, i) => ({
        '@type': 'ListItem',
        'position': i + 1,
        'item': {
          '@type': 'Product',
          'name': d.name,
          'description': d.description || undefined,
          'category': d.style ? `Robe de mariée ${d.style}` : 'Robe de mariée',
          'brand': { '@type': 'Brand', 'name': c.title },
          'image': d.main_photo ? `${SITE}${d.main_photo}` : undefined
        }
      }))
    }
  });
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <!-- Consentement cookies (RGPD) — doit précéder gtag.js -->
  <script src="/js/consent.js?v=1"></script>
  <!-- Google Analytics (GA4) + Google Ads -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-N4HPJMH9B0"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-N4HPJMH9B0');
    gtag('config', 'AW-18327486832');
  </script>
  <!-- Google Tag Manager -->
  <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  })(window,document,'script','dataLayer','GTM-W3TM36X6');</script>
  <!-- End Google Tag Manager -->
  <title>${escapeHtml(seoName(c))} | Pronuptia Lyon</title>
  <meta name="description" content="${escapeAttr(c.meta_description)}">
  <link rel="canonical" href="https://pronuptia-lyon.fr/collections/${c.slug}.html">
  <meta property="og:type"        content="website">
  <meta property="og:url"         content="https://pronuptia-lyon.fr/collections/${c.slug}.html">
  <meta property="og:title"       content="${escapeAttr(seoName(c))} | Pronuptia Lyon">
  <meta property="og:description" content="${escapeAttr(c.meta_description)}">
  <meta property="og:image"       content="https://pronuptia-lyon.fr${c.hero_image || '/assets/images/og-cover.jpg'}">
  <meta property="og:locale"      content="fr_FR">
  <meta name="twitter:card"        content="summary_large_image">
  <meta name="twitter:title"       content="${escapeAttr(seoName(c))} | Pronuptia Lyon">
  <meta name="twitter:description" content="${escapeAttr(c.meta_description)}">
  <meta name="twitter:image"       content="https://pronuptia-lyon.fr${c.hero_image || '/assets/images/og-cover.jpg'}">
  <script type="application/ld+json">${breadcrumbSchema}</script>
  <script type="application/ld+json">${collectionSchema}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500&family=Montserrat:wght@300;400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../css/style.css?v=7">
</head>
<body>
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-W3TM36X6"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
  <!-- PAGE LOADER -->
  <div id="page-loader">
    <div class="loader-logo">Pronuptia Lyon</div>
    <div class="loader-line"></div>
  </div>

  <!-- HEADER -->
  <header id="site-header" class="site-header is-transparent">
    <div class="header-inner container">
      <a href="/" class="site-logo">
        <img src="../assets/images/logos/pronuptia.webp?v=3" alt="Pronuptia" class="site-logo__img">
        <span class="logo-sub">Lyon</span>
      </a>
      <nav class="main-nav">
        <a href="/" class="nav-link">Accueil</a>
        <div class="nav-item--dropdown">
          <a href="../galerie.html" class="nav-link active">Collections</a>
          <div class="nav-dropdown" id="nav-dropdown">
${navDropdown()}
          </div>
        </div>
        <a href="../galerie.html" class="nav-link">Galerie</a>
        <a href="../coups-de-coeur.html" class="nav-link">Coups de cœur</a>
        <a href="../a-propos.html" class="nav-link">À Propos</a>
        <a href="../faq.html" class="nav-link">FAQ</a>
        <a href="../blog.html" class="nav-link">Conseils</a>
        <a href="../rendez-vous.html" class="nav-link">Contact</a>
      </nav>
      <button class="hamburger" aria-label="Menu">
        <span></span><span></span><span></span>
      </button>
    </div>
    <div class="mobile-menu">
      <nav class="mobile-nav">
        <a href="/" class="mobile-nav-link">Accueil</a>
        <a href="../galerie.html" class="mobile-nav-link active">Collections</a>
        <a href="../galerie.html" class="mobile-nav-link">Galerie</a>
        <a href="../coups-de-coeur.html" class="mobile-nav-link">Coups de cœur</a>
        <a href="../a-propos.html" class="mobile-nav-link">À Propos</a>
        <a href="../faq.html" class="mobile-nav-link">FAQ</a>
        <a href="../blog.html" class="mobile-nav-link">Conseils</a>
        <a href="../rendez-vous.html" class="mobile-nav-link">Contact</a>
      </nav>
    </div>
  </header>

${heroSection(c)}

  <!-- BREADCRUMB -->
  <div class="container">
    <nav class="breadcrumb">
      <a href="/">Accueil</a>
      <span class="breadcrumb-sep">›</span>
      <a href="../galerie.html">Collections</a>
      <span class="breadcrumb-sep">›</span>
      <span id="breadcrumb-title"></span>
    </nav>
  </div>

  <!-- COLLECTION INTRO — rendu par collection-page.js -->
  <div class="container">
    <div class="collection-intro" id="collection-intro"></div>
  </div>

  <!-- STYLE FILTERS — rendu par collection-page.js -->
  <div class="container">
    <div class="collection-style-filters" id="style-filters" style="display:none; margin-top: 32px;"></div>
  </div>

  <!-- DRESS GRID — rendu par collection-page.js -->
  <div class="container">
    <div class="collection-dresses-grid" id="dress-grid"></div>
  </div>

  <!-- CTA SECTION -->
  <section class="section-cta">
    <div class="container">
      <span class="eyebrow">Votre robe vous attend</span>
      <h2>Essayez cette collection<br><em>en boutique</em></h2>
      <p id="cta-text"></p>
      <a href="../rendez-vous.html" class="btn btn--outline"><span>Prendre rendez-vous</span></a>
      <p style="margin:36px auto 0;">Besoin d'aide pour choisir ? Lisez <a href="../guide-robe-de-mariee-lyon.html" style="text-decoration:underline;">notre guide pour choisir sa robe de mariée</a>.</p>
    </div>
  </section>

  <!-- FOOTER -->
  <footer class="site-footer">
    <div class="footer-main">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <div class="footer-brand-logo">
              <span class="logo-main" style="font-size:1.5rem;">Pronuptia</span>
              <div class="logo-divider" style="margin:5px 0;"></div>
              <span class="logo-sub">Lyon</span>
            </div>
            <p class="footer-tagline" id="footer-tagline"></p>
            <div class="footer-social">
              <a href="#" id="footer-ig" aria-label="Instagram">ig</a>
              <a href="#" id="footer-fb" aria-label="Facebook">fb</a>
              <a href="#" id="footer-pt" aria-label="Pinterest">pt</a>
            </div>
          </div>
          <div>
            <div class="footer-col-title">Collections</div>
            <div class="footer-col-links" id="footer-collection-links">
${footerLinks()}
            </div>
          </div>
          <div>
            <div class="footer-col-title">La boutique</div>
            <div class="footer-col-links">
              <a href="/">Accueil</a>
              <a href="../galerie.html">Galerie</a>
              <a href="../a-propos.html">À Propos</a>
              <a href="../faq.html">Questions fréquentes</a>
              <a href="../blog.html">Conseils</a>
              <a href="../rendez-vous.html">Prendre rendez-vous</a>
            </div>
          </div>
          <div>
            <div class="footer-col-title">Nous trouver</div>
            <div class="footer-contact-items">
              <div class="footer-contact-item">
                <div class="fci-icon">📍</div>
                <div class="fci-text"><strong>Adresse</strong><span id="footer-address"></span></div>
              </div>
              <div class="footer-contact-item">
                <div class="fci-icon">📞</div>
                <div class="fci-text"><strong>Téléphone</strong><span id="footer-phone"></span></div>
              </div>
              <div class="footer-contact-item">
                <div class="fci-icon">🕐</div>
                <div class="fci-text"><strong>Horaires</strong>
                  <div class="hours-list" id="footer-hours"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <div class="container">
        <div class="footer-bottom-inner">
          <p class="footer-copy">© 2025 Pronuptia Lyon — Tous droits réservés</p>
          <div class="footer-legal"><a href="/mentions-legales.html">Mentions légales</a><a href="/politique-confidentialite.html">Confidentialité</a></div>
        </div>
      </div>
    </div>
  </footer>

  <!-- LIGHTBOX -->
  <div id="lightbox" role="dialog" aria-modal="true" aria-label="Visionneuse">
    <button class="lightbox-close" id="lb-close" aria-label="Fermer">✕</button>
    <button class="lightbox-prev" id="lb-prev" aria-label="Précédent">‹</button>
    <button class="lightbox-next" id="lb-next" aria-label="Suivant">›</button>
    <img class="lightbox-img" id="lb-img" src="" alt="">
    <div class="lightbox-caption">
      <span class="brand" id="lb-brand"></span>
      <span class="name" id="lb-name"></span>
      <p class="lightbox-description" id="lb-description"></p>
    </div>
  </div>

  <script src="../js/main.js?v=8"></script>
  <script src="../js/collection-page.js?v=3"></script>
</body>
</html>`;
}

// ── Run ───────────────────────────────────────────────────────────────────────

const OUT_DIR = path.join(__dirname, 'collections');

for (const slug of NAV_ORDER) {
  const c   = bySlug[slug];
  const out = path.join(OUT_DIR, `${c.slug}.html`);
  fs.writeFileSync(out, generatePage(c), 'utf-8');
  console.log(`✓ collections/${c.slug}.html  (${c.dresses.length} robes)`);
}

// ── Pages « style » (bohème, princesse…) ───────────────────────────────────────
// Page HTML rédigée à la main ; build.js remplit les blocs <!-- AUTO:... --> avec
// toutes les robes dont le champ « style » (admin) correspond.
const STYLE_PAGES = [
  { file: 'robe-de-mariee-boheme.html', style: 'Bohème', label: 'robes de mariée bohème', url: 'https://pronuptia-lyon.fr/robe-de-mariee-boheme.html' },
  { file: 'robe-de-mariee-princesse.html', style: 'Princesse', label: 'robes de mariée princesse', url: 'https://pronuptia-lyon.fr/robe-de-mariee-princesse.html' },
  { file: 'robe-de-mariee-courte.html', style: 'Courte', label: 'robes de mariée courtes', url: 'https://pronuptia-lyon.fr/robe-de-mariee-courte.html' },
  { file: 'robe-de-mariee-sirene.html', style: 'Sirène', label: 'robes de mariée sirène', url: 'https://pronuptia-lyon.fr/robe-de-mariee-sirene.html' },
  // Page « matière » : pas de champ dédié dans l'admin, on retient toute robe
  // dont la description mentionne la dentelle.
  { file: 'robe-de-mariee-dentelle.html', style: 'Dentelle', altLabel: 'en dentelle', label: 'robes de mariée en dentelle', url: 'https://pronuptia-lyon.fr/robe-de-mariee-dentelle.html',
    match: d => /dentelle/i.test(d.description || '') },
];

function fillAuto(html, key, content) {
  const re = new RegExp(`(<!-- AUTO:${key} -->)[\\s\\S]*?(<!-- /AUTO:${key} -->)`);
  if (!re.test(html)) {
    if (key === 'STYLE-GRID') throw new Error(`Bloc AUTO:${key} introuvable`);
    return html; // bloc facultatif absent de cette page
  }
  return html.replace(re, `$1${content}$2`);
}

function frList(items) {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} et ${items[items.length - 1]}`;
}

// Avis Google (même contenu que l'accueil), depuis _data/reviews.json
function reviewsHtml() {
  const r = JSON.parse(fs.readFileSync(path.join(__dirname, '_data', 'reviews.json'), 'utf-8'));
  const cards = r.avis.map((a, k) => `          <figure class="review-card reveal${k ? ` reveal-d${k}` : ''}">
            <div class="review-card__stars" aria-label="5 étoiles sur 5">★★★★★</div>
            <blockquote class="review-card__text">« ${escapeHtml(a.texte)} »</blockquote>
            <figcaption class="review-card__author">${escapeHtml(a.auteur)} <span>· avis Google</span></figcaption>
          </figure>`).join('\n');
  return `        <div class="text-center reveal">
          <span class="eyebrow">Elles nous ont fait confiance</span>
          <h2>Avis de nos mariées</h2>
          <p class="section-reviews__score"><span class="section-reviews__stars" aria-hidden="true">★★★★★</span> ${escapeHtml(r.note)} / 5 sur Google</p>
        </div>
        <div class="reviews-grid">
${cards}
        </div>
        <div class="text-center">
          <a href="${escapeAttr(r.source_url)}" class="section-reviews__link" target="_blank" rel="noopener">Voir tous les avis sur Google</a>
        </div>`;
}

// Nom du créateur à partir du titre de collection (« Amélie - Bella » → Amélie, « Robes Courtes Modeca » → Modeca)
function brandOf(c) {
  return c.title.replace(/ - Bella$/, '').replace(/^Robes Courtes /, '');
}

function buildStylePage(sp) {
  // Toutes les collections de _data (y compris celles hors NAV_ORDER, ex. amelie-bella)
  const all = fs.readdirSync(path.join(__dirname, '_data', 'collections'))
    .filter(f => f.endsWith('.json'))
    .map(f => loadCollection(path.join(__dirname, '_data', 'collections', f)))
    .sort((a, b) => (NAV_ORDER.indexOf(a.slug) + 1 || 99) - (NAV_ORDER.indexOf(b.slug) + 1 || 99));
  const items = [];
  const seen = new Set(); // une même robe peut figurer dans 2 collections (ex. Modeca courtes / Modeca + Le Papillon)
  for (const c of all) {
    c.dresses.forEach((d, i) => {
      const key = d.main_photo || `${c.slug}/${d.name}`;
      const ok = sp.match ? sp.match(d) : d.style === sp.style;
      if (ok && !seen.has(key)) { seen.add(key); items.push({ c, d, i }); }
    });
  }
  const n = items.length;
  const brands = [...new Set(items.map(x => brandOf(x.c)))];
  const webp = p => p.replace(/^\//, '').replace(/\.jpg$/i, '.webp');

  const grid = items.map(({ c, d, i }) => {
    const photos = (d.additional_photos || []).map(webp).join(',');
    const img = d.main_photo ? webp(d.main_photo) : '';
    return `          <div class="gallery-item" data-lightbox data-collection="${escapeAttr(c.slug)}" data-brand="${escapeAttr(brandOf(c))}" data-name="${escapeAttr(d.name)}" data-i="${i}"${photos ? ` data-photos="${escapeAttr(photos)}"` : ''} data-full="${escapeAttr(img)}">
            <img src="${escapeAttr(img)}" alt="Robe de mariée ${escapeAttr(sp.altLabel || sp.style.toLowerCase())} ${escapeAttr(d.name)} — ${escapeAttr(brandOf(c))}" loading="lazy">
            <div class="gallery-item__hover"><div class="gallery-item__caption"><span class="brand">${escapeHtml(brandOf(c))}</span><span class="name">${escapeHtml(d.name)}</span></div></div>
          </div>`;
  }).join('\n');

  const schema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    'name': `Robes de mariée ${sp.altLabel || sp.style.toLowerCase()} — Pronuptia Lyon`,
    'url': sp.url,
    'isPartOf': { '@type': 'WebSite', 'name': 'Pronuptia Lyon', 'url': 'https://pronuptia-lyon.fr/' },
    'mainEntity': {
      '@type': 'ItemList',
      'numberOfItems': n,
      'itemListElement': items.map(({ c, d }, k) => ({
        '@type': 'ListItem', 'position': k + 1, 'name': `${d.name} — ${brandOf(c)}`,
        'image': d.main_photo ? `https://pronuptia-lyon.fr/${webp(d.main_photo)}` : undefined,
      })),
    },
  });

  const file = path.join(__dirname, sp.file);
  let html = fs.readFileSync(file, 'utf-8');
  html = fillAuto(html, 'STYLE-GRID', `\n${grid}\n`);
  html = fillAuto(html, 'STYLE-COUNT', `${n} robe${n > 1 ? 's' : ''}`);
  html = fillAuto(html, 'STYLE-SUMMARY', `${n} ${sp.label} signées ${frList(brands)}`);
  html = fillAuto(html, 'STYLE-BRANDS', `Nos ${sp.label} viennent de ${brands.length} créateur${brands.length > 1 ? 's' : ''} : ${frList(brands)}.`);
  html = fillAuto(html, 'REVIEWS', `\n${reviewsHtml()}\n`);
  html = fillAuto(html, 'STYLE-SCHEMA', `<script type="application/ld+json">${schema}</script>`);
  fs.writeFileSync(file, html, 'utf-8');
  console.log(`✓ ${sp.file}  (${n} robes ${sp.style})`);
}

for (const sp of STYLE_PAGES) buildStylePage(sp);

console.log(`\n✓ Build terminé — ${NAV_ORDER.length} shells générés`);
