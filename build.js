#!/usr/bin/env node
/**
 * Static site builder for Gopher the Gold Productions.
 *
 * Reads content from /data/*.json and writes plain static HTML into the
 * repo root (index.html, funding.html, scripts/*.html) so GitHub Pages can
 * serve it directly with no server-side build step.
 *
 * Usage: node build.js
 * Re-run after editing data/scripts.json or data/funded-projects.json,
 * then commit the regenerated HTML.
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SITE = {
  name: 'Gopher the Gold Productions',
  email: 'contact@gopherthegold.com',
  domain: 'gopherthegold.com',
  year: 2026,
  write7in7Url: 'https://write7in7.com',
  instagramUrl: 'https://www.instagram.com/gopherthegoldproductions',
};

const instagramIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5"></rect>
        <circle cx="12" cy="12" r="4.2"></circle>
        <circle cx="17.4" cy="6.6" r="0.9" fill="currentColor" stroke="none"></circle>
      </svg>`;

// Toggle the "completed projects" section on the funding page. Flip back to
// true once there's a first finished project to show — content stays in
// data/funded-projects.json (funded.completed) either way.
const SHOW_COMPLETED = false;

// Toggle the homepage's "From the archive" section — flip back to true once
// the first script is complete. Content stays in data/scripts.json either way.
const SHOW_ARCHIVE = false;

const scripts = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/scripts.json'), 'utf8'));
const funded = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/funded-projects.json'), 'utf8'));

const writersRoom = scripts.filter((s) => s.section === 'writers-room');
const archive = scripts.filter((s) => s.section === 'archive');

// ---------- helpers ----------

const esc = (str) =>
  String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

function thumb(imgSrc, label, badge) {
  const attr = badge ? ` data-badge="${esc(badge)}"` : '';
  if (imgSrc) return `<div class="thumb"${attr}><img src="${esc(imgSrc)}" alt=""></div>`;
  return `<div class="thumb"${attr}><span class="thumb-label">${esc(label)}</span></div>`;
}

function externalLinkAttrs(url) {
  return url ? ` href="${esc(url)}" target="_blank" rel="noopener"` : ' href="#" aria-disabled="true"';
}

function linkLabel(url, label) {
  return url ? `${label} →` : `${label} — coming soon`;
}

// ---------- shared chrome ----------

function head(title, description, depth) {
  const prefix = depth ? '../' : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="${prefix}assets/favicon.png">
<link rel="stylesheet" href="${prefix}css/style.css">
</head>
<body>`;
}

function header(depth) {
  const prefix = depth ? '../' : '';
  return `<header class="site-header">
  <div class="wrap">
    <a class="brand" href="${prefix}index.html" aria-label="${esc(SITE.name)} home">
      <img src="${prefix}assets/logo-header.png" alt="${esc(SITE.name)}">
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="main-nav">Menu</button>
    <nav aria-label="Primary">
      <ul class="main-nav" id="main-nav">
        <li><a href="${prefix}about.html">About</a></li>
        <li><a href="${prefix}index.html#writers-room">Watch</a></li>
        <li><a${externalLinkAttrs(SITE.write7in7Url)}>Compete</a></li>
        <li><a href="${prefix}funding.html">Fund</a></li>
        <li><a href="${prefix}contact.html">Contact</a></li>
        <li><a class="nav-icon" href="${SITE.instagramUrl}" target="_blank" rel="noopener" aria-label="${esc(SITE.name)} on Instagram">${instagramIcon}</a></li>
      </ul>
    </nav>
  </div>
</header>`;
}

function footer(depth) {
  const prefix = depth ? '../' : '';
  return `<footer class="site-footer">
  <div class="wrap">
    <span><a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a></span>
    <span>© ${SITE.year} ${esc(SITE.name)}. All rights reserved.</span>
  </div>
</footer>
<script src="${prefix}js/main.js"></script>
</body>
</html>`;
}

// ---------- homepage ----------

function festivalNote(s) {
  return s.festival
    ? `
  <div class="eyebrow card-festival">${esc(s.festival.award)} · ScorpiusFest 2027</div>`
    : "";
}

function festivalBlock(s) {
  const f = s.festival;
  if (!f) return "";
  return `  <div class="festival">
    <img src="../${esc(f.laurel)}" alt="${esc(f.award)}, ${esc(f.name)}">
    <p><strong>${esc(f.award)}</strong><br>${esc(f.name)}<br>${esc(f.venue)} · ${esc(f.location)}<br>${esc(f.dates)}</p>
  </div>

`;
}

function scriptCard(s) {
  const badge = s.status === 'available now' ? 'Now Showing' : '';
  if (s.imdbUrl) {
    return `<div class="card card--stretched">
  ${thumb(s.poster, 'media placeholder', badge)}
  <div class="card-title">${esc(s.title)}</div>
  <div class="eyebrow card-status">status: ${esc(s.status)}</div>${festivalNote(s)}
  <a class="card-link card-link--main" href="scripts/${esc(s.slug)}.html">learn more →</a>
  <a class="card-link card-link--imdb" href="${esc(s.imdbUrl)}" target="_blank" rel="noopener">view on IMDb →</a>
</div>`;
  }
  return `<a class="card" href="scripts/${esc(s.slug)}.html">
  ${thumb(s.poster, 'media placeholder', badge)}
  <div class="card-title">${esc(s.title)}</div>
  <div class="eyebrow card-status">status: ${esc(s.status)}</div>${festivalNote(s)}
  <div class="card-link">learn more →</div>
</a>`;
}

function archiveItem(s) {
  return `<a class="archive-item" href="scripts/${esc(s.slug)}.html">
  ${thumb(s.poster, 'media placeholder')}
  <div class="card-title">${esc(s.title)}${s.year ? ` · ${s.year}` : ''}</div>
  <div class="card-link">learn more →</div>
</a>`;
}

function buildHomepage() {
  const html = `${head(
    `${SITE.name} — Gopher creativity.`,
    'Gopher the Gold Productions gives people more chances to create: a writing competition, original scripts in development, and funding for other creative projects.',
    false
  )}
${header(false)}

<section class="hero">
  <div class="hero-art">
    <img src="assets/logo-hero.svg" alt="${esc(SITE.name)} logo">
  </div>
  <div class="hero-copy">
    <h1>Gopher creativity.</h1>
    <p class="tagline">Whatever form, we dig it.</p>
    <a class="hero-link" href="about.html">Learn more &#8594;</a>
  </div>
</section>

<section class="section" id="writers-room">
  <div class="wrap">
    <div class="section-head">
      <div class="eyebrow">tunneling through</div>
      <h2>The Studio</h2>
    </div>
    <div class="grid grid--writers-room">
      ${writersRoom.map(scriptCard).join('\n      ')}
    </div>
  </div>
</section>

${SHOW_ARCHIVE ? `<section class="section section--archive">
  <div class="wrap">
    <div class="section-head">
      <div class="eyebrow">gold</div>
      <h2>From the archive</h2>
    </div>
    <div class="grid grid--archive">
      ${archive.map(archiveItem).join('\n      ')}
    </div>
  </div>
</section>` : ''}

<section class="promo">
  <div class="wrap">
    <a class="promo-item"${externalLinkAttrs(SITE.write7in7Url)}>
      <div class="eyebrow">write 7 in 7</div>
      <div class="promo-headline">${SITE.write7in7Url ? 'start writing already ↗' : 'start writing already — coming soon'}</div>
    </a>
    <a class="promo-item" href="funding.html">
      <div class="eyebrow">projects we&rsquo;re funding</div>
      <div class="promo-headline">cool stuff we dig ↗</div>
    </a>
  </div>
</section>

${footer(false)}`;
  fs.writeFileSync(path.join(ROOT, 'index.html'), html);
}

// ---------- script detail pages ----------

// A credit can be a plain string, or a person / list of people, each
// optionally linked (e.g. to an IMDb page): { name, url }.
function personHtml(p) {
  if (typeof p === 'string') return esc(p);
  const name = esc(p.name);
  return p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${name}</a>` : name;
}

function peopleHtml(people) {
  if (!people) return '';
  const list = (Array.isArray(people) ? people : [people]).map(personHtml);
  if (list.length <= 2) return list.join(' &amp; ');
  return list.slice(0, -1).join(', ') + ' &amp; ' + list[list.length - 1];
}

function creditRow(label, valueHtml) {
  if (!valueHtml) return '';
  return `<div class="credit-row"><span class="eyebrow">${esc(label)}</span><span class="value">${valueHtml}</span></div>`;
}

const carouselScript = `<script>
(function () {
  document.querySelectorAll('.carousel').forEach(function (carousel) {
    var track = carousel.querySelector('.carousel-track');
    var slides = carousel.querySelectorAll('.carousel-slide');
    var perView = parseInt(carousel.dataset.perView, 10) || 1;
    perView = Math.min(perView, slides.length);
    var maxIndex = Math.max(slides.length - perView, 0);
    var index = 0;

    track.style.width = (slides.length / perView * 100) + '%';
    slides.forEach(function (slide) {
      slide.style.flexBasis = (100 / slides.length) + '%';
    });

    function update() {
      track.style.transform = 'translateX(' + (-index * (100 / slides.length)) + '%)';
    }

    carousel.querySelector('.carousel-prev').addEventListener('click', function () {
      index = index <= 0 ? maxIndex : index - 1;
      update();
    });
    carousel.querySelector('.carousel-next').addEventListener('click', function () {
      index = index >= maxIndex ? 0 : index + 1;
      update();
    });
  });
})();
</script>`;

// Image carousel block; images are paths relative to the repo root.
function carouselBlock(label, id, images, alt, btnLabel) {
  if (!images || !images.length) return '';
  const slides = images
    .map((img) => `<div class="carousel-slide"><img src="../${encodeURI(img)}" alt="${esc(alt)}"></div>`)
    .join('\n        ');
  return `
  <div class="media-block">
    <div class="eyebrow">${esc(label)}</div>
    <div class="carousel" id="${id}" data-per-view="3">
      <div class="carousel-track">
        ${slides}
      </div>
      <button class="carousel-btn carousel-prev" type="button" aria-label="Previous ${btnLabel}">&larr;</button>
      <button class="carousel-btn carousel-next" type="button" aria-label="Next ${btnLabel}">&rarr;</button>
    </div>
  </div>
`;
}

function buildScriptPage(s) {
  const mediaBlock = s.embedUrl
    ? `<div class="media-placeholder"><iframe src="${esc(s.embedUrl)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(s.title)}"></iframe></div>`
    : s.scriptUrl
      ? `<div class="media-placeholder"><a class="card-link" href="${esc(s.scriptUrl)}" target="_blank" rel="noopener">read the script →</a></div>`
      : `<div class="media-placeholder"><span class="eyebrow">coming soon</span></div>`;

  const watchOptionsBlock = s.watchOptions && s.watchOptions.length
    ? `  <div class="media-block">
    <div class="eyebrow">where to watch</div>
    <div class="watch-options">
      ${s.watchOptions
        .map((o) => {
          const external = /^https?:/.test(o.url);
          return `<a class="watch-option" href="${esc(o.url)}"${external ? ' target="_blank" rel="noopener"' : ''}>
        <span class="eyebrow">${esc(o.kind)}</span>
        <span class="watch-option-name">${esc(o.name)}</span>
        <span class="watch-option-text">${esc(o.text)}</span>
        <span class="card-link">${esc(o.cta)} ${external ? '↗' : '↓'}</span>
      </a>`;
        })
        .join('\n      ')}
    </div>
  </div>

`
    : '';

  const fullFilmBlock = s.fullFilmUrl
    ? `${watchOptionsBlock}  <div class="media-block" id="full-film">
    <div class="eyebrow">${s.watchOptions ? 'watch online' : 'watch the full film'}</div>
    <div class="media-placeholder"><iframe src="${esc(s.fullFilmUrl)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(s.title)} full film"></iframe></div>
  </div>

`
    : '';

  const imdbLink = s.imdbUrl
    ? `
        <a class="card-link" href="${esc(s.imdbUrl)}" target="_blank" rel="noopener">view on IMDb →</a>`
    : '';

  const html = `${head(`${s.title} — ${SITE.name}`, s.logline || SITE.name, true)}
${header(true)}

<div class="wrap">
  <a class="back-link" href="../index.html#writers-room">&larr; back to scripts</a>

  <div class="detail-top">
    <div class="poster">
      ${s.poster ? `<img src="../${esc(s.poster)}" alt="${esc(s.title)} poster">` : '<span class="eyebrow">poster / key art</span>'}
    </div>
    <div class="detail-info">
      <div class="detail-head">
        <div class="eyebrow status">status: ${esc(s.status)}</div>
        <h1>${esc(s.title)}</h1>
        ${s.logline ? `<p class="logline">${esc(s.logline)}</p>` : ''}
      </div>
      <div class="credits">
        ${creditRow('writer', peopleHtml(s.writer))}
        ${creditRow('director', peopleHtml(s.director))}
        ${creditRow('cinematographer', peopleHtml(s.cinematographer))}
        ${creditRow('composer', peopleHtml(s.composer))}
        ${creditRow('cast', peopleHtml(s.cast))}
        ${creditRow('stage', s.stage ? esc(s.stage) : '')}
      </div>${imdbLink}
    </div>
  </div>

${festivalBlock(s)}  <div class="synopsis">
    <div class="eyebrow" style="margin-bottom:10px">synopsis</div>
    ${s.synopsis.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
  </div>

${fullFilmBlock}  <div class="media-block">
    <div class="eyebrow">${esc(s.mediaLabel || 'script / film')}</div>
    ${mediaBlock}
  </div>
${carouselBlock('film stills', 'stills-carousel', s.stills, `${s.title} film still`, 'still')}${carouselBlock('behind the scenes', 'bts-carousel', s.bts, `${s.title} behind the scenes`, 'photo')}</div>

${footer(true).replace('</body>', `${s.stills || s.bts ? carouselScript + '\n' : ''}</body>`)}`;
  fs.mkdirSync(path.join(ROOT, 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'scripts', `${s.slug}.html`), html);
}

// ---------- funding page ----------

function campaignRow(p) {
  const inner = `${thumb(p.thumbnail, 'media placeholder')}
      <div class="row-body">
        <div class="card-title">${esc(p.name)}</div>
        <div class="eyebrow">${esc(p.type)}</div>
        ${p.status ? `<div class="eyebrow campaign-status">${esc(p.status)}</div>` : ''}
        ${p.logline ? `<p class="status-pill">${esc(p.logline)}</p>` : ''}
        <div class="card-link">${linkLabel(p.url, 'view campaign')}</div>
      </div>`;
  const cls = p.status ? 'card-row card-row--greenlit' : 'card-row';
  return p.url
    ? `<a class="${cls}" href="${esc(p.url)}" target="_blank" rel="noopener">\n      ${inner}\n    </a>`
    : `<div class="${cls}">\n      ${inner}\n    </div>`;
}

function completedCard(p) {
  const inner = `${thumb(p.thumbnail, 'media placeholder')}
  <div class="card-title">${esc(p.name)}</div>
  <div class="card-link" style="color:var(--green)">${linkLabel(p.url, 'view project')}</div>`;
  return p.url
    ? `<a class="archive-item" href="${esc(p.url)}" target="_blank" rel="noopener">\n  ${inner}\n</a>`
    : `<div class="archive-item">\n  ${inner}\n</div>`;
}

function buildFundingPage() {
  const html = `${head(
    `Projects we're funding — ${SITE.name}`,
    "Cool stuff by cool people — crowdfunding campaigns and finished work Gopher the Gold Productions has backed.",
    false
  )}
${header(false)}

<div class="page-intro">
  <div class="wrap">
    <h1>Projects we&rsquo;re funding</h1>
    <p>Cool stuff by people we dig.</p>
  </div>
</div>

<section class="section">
  <div class="wrap">
    <span class="eyebrow section-label seed">in production</span>
    <div class="campaign-list">
      ${funded.active.length ? funded.active.map(campaignRow).join('\n      ') : '<p class="empty-note">No active campaigns right now — check back soon.</p>'}
    </div>
  </div>
</section>

${SHOW_COMPLETED ? `<section class="section section--archive">
  <div class="wrap">
    <span class="eyebrow section-label completed">completed projects</span>
    <div class="grid grid--funded-completed">
      ${funded.completed.length ? funded.completed.map(completedCard).join('\n      ') : '<p class="empty-note">Nothing here yet.</p>'}
    </div>
  </div>
</section>` : ''}

<section class="section funding-cta">
  <div class="wrap">
    <h2>Got something cool you want us to gopher?</h2>
    <div class="about-actions">
      <a class="about-btn about-btn-dark" href="contact.html">Contact us &#8594;</a>
    </div>
  </div>
</section>

${footer(false)}`;
  fs.writeFileSync(path.join(ROOT, 'funding.html'), html);
}

// ---------- contact page ----------

function buildContactPage() {
  const html = `${head(
    `Contact — ${SITE.name}`,
    `Get in touch with ${SITE.name}.`,
    false
  )}
${header(false)}

<div class="page-intro">
  <div class="wrap">
    <h1>Say hello</h1>
    <p>Got a project, a question, or just want to say hi? Send us a note and we&rsquo;ll get back to you.</p>
  </div>
</div>

<section class="section">
  <div class="wrap">
    <div id="sent" class="form-success">
      <p>Thanks — your message is on its way. We&rsquo;ll get back to you soon.</p>
      <p>Prefer email? Reach us directly at <a class="contact-email" href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a>.</p>
    </div>
    <form class="contact-form" action="https://formsubmit.co/${esc(SITE.email)}" method="POST">
      <input type="hidden" name="_subject" value="New message from ${esc(SITE.domain)}">
      <input type="hidden" name="_template" value="table">
      <input type="hidden" name="_captcha" value="false">
      <input type="hidden" name="_next" value="https://${esc(SITE.domain)}/contact.html#sent">
      <input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off">
      <div class="form-field">
        <label for="name">Name</label>
        <input type="text" id="name" name="name" placeholder="Jane Doe" required>
      </div>
      <div class="form-field">
        <label for="email">Email</label>
        <input type="email" id="email" name="email" placeholder="jane@email.com" required>
      </div>
      <div class="form-field">
        <label for="message">Message</label>
        <textarea id="message" name="message" placeholder="What&#39;s on your mind?" required></textarea>
      </div>
      <button class="form-submit" type="submit">Send message</button>
    </form>
  </div>
</section>

${footer(false)}`;
  fs.writeFileSync(path.join(ROOT, 'contact.html'), html);
}

// ---------- about page ----------

function buildAboutPage() {
  const html = `${head(
    `About — ${SITE.name}`,
    "Gopher the Gold Productions gives people more chances to create: a monthly writing competition, original scripts in production, and funding for projects we dig.",
    false
  )}
${header(false)}

<section class="about-hero">
  <div class="wrap about-hero-inner">
    <img src="assets/logo-white.svg" alt="">
    <div>
      <div class="about-label">About us</div>
      <h1>We dig creating, whatever the form.</h1>
      <div class="about-rule"></div>
      <p>You can&#39;t compete with having fun.<br><br>Entertaining and collaborative projects are the name of the game. But we still dig deep to hit gold.&nbsp;<br><br>Scroll down to learn the ways we make this happen.</p>
    </div>
  </div>
</section>

<section class="about-way about-way-one">
  <div class="wrap about-way-inner">
    <div>
      <div class="about-label">Way one</div>
      <div class="about-way-num">01</div>
    </div>
    <div>
      <h2>We run the Write 7 in 7 Competition</h2>
      <p>A monthly scriptwriting sprint: 7 days to write 7 pages. Every entry gets feedback from a skilled writer, and the top three scripts win cash prizes.</p>
      <p class="emphasis">The winning script gets produced as a podcast table read.</p>
      <div class="about-actions">
        <a class="about-btn about-btn-dark"${externalLinkAttrs(SITE.write7in7Url)}>Start writing already &#8599;</a>
      </div>
    </div>
  </div>
</section>

<section class="about-way about-way-two">
  <div class="wrap about-way-inner">
    <div>
      <div class="about-label">Way two</div>
      <div class="about-way-num">02</div>
    </div>
    <div>
      <h2>We produce our own scripts</h2>
      <p>They are a fun and collaborative, built to entertain!&nbsp;</p>
      <div class="about-actions">
        <a class="about-btn about-btn-cream" href="index.html#writers-room">See The Studio &#8594;</a>
      </div>
    </div>
  </div>
</section>

<section class="about-way about-way-three">
  <div class="wrap about-way-inner">
    <div>
      <div class="about-label">Way three</div>
      <div class="about-way-num">03</div>
    </div>
    <div>
      <h2>We fund projects that look cool</h2>
      <p>We love to get our paws on projects that we dig. If you&#39;ve got something cool in motion and it needs a push, tell us about it.</p>
      <div class="about-actions">
        <a class="about-btn about-btn-dark" href="funding.html">Got something cool? Gopher it! &#8599;</a>
      </div>
    </div>
  </div>
</section>

<section class="about-closing">
  <div class="wrap">
    <img src="assets/logo-hero.svg" alt="${esc(SITE.name)}">
    <h2>Three tunnels. One goal: create gold.</h2>
    <div class="about-rule"></div>
    <div class="about-actions">
      <a class="about-btn about-btn-dark-alt" href="contact.html">Get in touch</a>
      <a class="about-btn about-btn-outline" href="${SITE.instagramUrl}" target="_blank" rel="noopener">Follow @gopherthegoldproductions &#8599;</a>
    </div>
  </div>
</section>

${footer(false)}`;
  fs.writeFileSync(path.join(ROOT, 'about.html'), html);
}

// ---------- run ----------

buildHomepage();
buildFundingPage();
buildContactPage();
buildAboutPage();
scripts.forEach(buildScriptPage);

console.log(`Built index.html, funding.html, contact.html, about.html, and ${scripts.length} script page(s).`);
