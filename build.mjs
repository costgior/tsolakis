// Χτίζει το site: node build.mjs  →  dist/
// Κάθε αρχείο στο src/pages ξεκινά με ένα JSON μέσα σε <!-- --> (τίτλος, περιγραφή, χρώμα) και από κάτω έχει το <main>.
import { readFileSync, writeFileSync, readdirSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';

const SITE = 'https://www.tsolakisbraces.gr';
const root = new URL('.', import.meta.url);
const src = (p) => new URL(`src/${p}`, root);
const dist = new URL('dist/', root);

const NAV = [
  ['therapeies.html', 'Θεραπείες'],
  ['ilikies.html', 'Ηλικίες'],
  ['iatreia.html', 'Ιατρεία'],
  ['proti-episkepsi.html', 'Πρώτη επίσκεψη'],
  ['arthra.html', 'Άρθρα'],
  ['epikoinonia.html', 'Επικοινωνία'],
];

const PLACES = {
  larisa: {
    name: 'Λάρισα', in: 'στη Λάρισα', street: 'Ασκληπιού 21', corner: 'γωνία με Κούμα', floor: '3ος όροφος', zip: '41222',
    tel: '+302410533198', show: '2410 533 198', map: 'https://www.google.com/maps/search/?api=1&query=%CE%91%CF%83%CE%BA%CE%BB%CE%B7%CF%80%CE%B9%CE%BF%CF%8D+21%2C+%CE%9B%CE%AC%CF%81%CE%B9%CF%83%CE%B1+41222',
  },
  farsala: {
    name: 'Φάρσαλα', in: 'στα Φάρσαλα', street: 'Αχιλλέως 8', corner: 'γωνία με Καναδά', floor: '1ος όροφος', zip: '40300',
    tel: '+302491028003', show: '24910 28003', map: 'https://www.google.com/maps/search/?api=1&query=%CE%91%CF%87%CE%B9%CE%BB%CE%BB%CE%AD%CF%89%CF%82+8%2C+%CE%A6%CE%AC%CF%81%CF%83%CE%B1%CE%BB%CE%B1+40300',
  },
};
const MAIL = 'info@tsolakisbraces.gr';

const SOCIAL = ['https://www.facebook.com/tsolakisbraces/', 'https://gr.linkedin.com/in/konstantinos-i-tsolakis-d-d-s-m-s-d-903173107', 'https://www.instagram.com/k.tsolakis_orthodontist/'];

const mark = `<svg class="mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="8" width="28" height="24" rx="6"/><path d="M0 20h40"/><circle cx="20" cy="20" r="8.5"/></svg>`;
const phoneIcon = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5h3l1.5 4.2-2 1.6a12 12 0 0 0 5.6 5.6l1.6-2 4.2 1.5v3a2.2 2.2 0 0 1-2.4 2.2A16.6 16.6 0 0 1 4.4 5.9a2.2 2.2 0 0 1 2.2-2.4Z"/></svg>`;

const header = (file) => `
<a class="skip" href="#main">Μετάβαση στο περιεχόμενο</a>
<header class="top" data-top>
  <a class="brand" href="index.html"${file === 'index.html' ? ' aria-current="page"' : ''}>${mark}<span><b>Κωνσταντίνος Τσολάκης</b> <span>Ειδικός ορθοδοντικός</span></span></a>
  <nav class="nav" id="nav" aria-label="Κύριο μενού">
    <ul>${NAV.map(([h, t]) => `<li><a href="${h}"${h === file || (h === 'arthra.html' && file.startsWith('arthro-')) ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul>
    <div class="nav__call">${Object.values(PLACES).map((p) => `<a href="tel:${p.tel}"><span>${p.name}</span> ${p.show}</a>`).join('')}</div>
  </nav>
  <a class="btn top__cta" href="epikoinonia.html#rantevou">Κλείστε ραντεβού</a>
  <button class="burger" type="button" aria-expanded="false" aria-controls="nav"><span class="sr">Μενού</span><i></i><i></i></button>
</header>`;

const footer = `
<footer class="foot">
  <div class="wrap foot__grid">
    ${Object.values(PLACES).map((p) => `<address>
      <strong>${p.name}</strong>
      <a href="${p.map}" target="_blank" rel="noopener">${p.street}, ${p.corner}<br>${p.floor}, Τ.Κ. ${p.zip}</a>
      <a class="foot__tel" href="tel:${p.tel}">${p.show}</a>
    </address>`).join('')}
    <ul class="foot__nav">${NAV.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul>
    <ul class="foot__nav">
      <li><a href="mailto:${MAIL}">${MAIL}</a></li>
      <li><a href="${SOCIAL[0]}" target="_blank" rel="noopener">Facebook</a></li>
      <li><a href="${SOCIAL[2]}" target="_blank" rel="noopener">Instagram</a></li>
      <li><a href="${SOCIAL[1]}" target="_blank" rel="noopener">LinkedIn</a></li>
      <li><a href="aporrito.html">Προσωπικά δεδομένα</a></li>
    </ul>
  </div>
  <div class="foot__name" aria-hidden="true"><div data-foot-word>Τσολάκης</div></div>
  <p class="wrap foot__end">© ${new Date().getFullYear()} Κωνσταντίνος Ι. Τσολάκης, ειδικός ορθοδοντικός</p>
</footer>
<nav class="dock" data-dock aria-label="Γρήγορη επικοινωνία">
  <a href="tel:${PLACES.larisa.tel}">${phoneIcon}Λάρισα</a>
  <a href="tel:${PLACES.farsala.tel}">${phoneIcon}Φάρσαλα</a>
  <a class="dock__main" href="epikoinonia.html#rantevou">Ραντεβού</a>
</nav>`;

const form = `
<form class="form" action="send.php" method="post" data-form novalidate>
  <div class="field">
    <label for="f-name">Ονοματεπώνυμο</label>
    <input id="f-name" name="name" type="text" autocomplete="name" required maxlength="80">
    <p class="err" id="f-name-e" hidden>Γράψτε το όνομά σας.</p>
  </div>
  <div class="field">
    <label for="f-tel">Τηλέφωνο</label>
    <input id="f-tel" name="tel" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20">
    <p class="err" id="f-tel-e" hidden>Χρειαζόμαστε ένα τηλέφωνο με 10 ψηφία για να σας καλέσουμε.</p>
  </div>
  <fieldset class="field pick">
    <legend>Σε ποιο ιατρείο;</legend>
    <label><input type="radio" name="place" value="Λάρισα" checked><span>Λάρισα</span></label>
    <label><input type="radio" name="place" value="Φάρσαλα"><span>Φάρσαλα</span></label>
  </fieldset>
  <fieldset class="field pick">
    <legend>Για ποιον είναι το ραντεβού;</legend>
    <label><input type="radio" name="who" value="Παιδί"><span>Παιδί</span></label>
    <label><input type="radio" name="who" value="Έφηβος"><span>Έφηβος</span></label>
    <label><input type="radio" name="who" value="Ενήλικας" checked><span>Ενήλικας</span></label>
  </fieldset>
  <div class="field field--wide">
    <label for="f-msg">Πότε σας βολεύει; <span>Προαιρετικό</span></label>
    <textarea id="f-msg" name="msg" rows="2" maxlength="600"></textarea>
  </div>
  <p class="trap" aria-hidden="true"><label>Αφήστε το κενό <input name="website" tabindex="-1" autocomplete="off"></label></p>
  <div class="form__end">
    <button class="btn btn--big" type="submit">Ζητήστε ραντεβού</button>
    <p>Χρησιμοποιούμε τα στοιχεία μόνο για να σας καλέσουμε. <a href="aporrito.html">Προσωπικά δεδομένα</a></p>
  </div>
  <p class="form__msg" role="status" data-form-msg></p>
</form>`;

const booking = `
<section class="book" id="rantevou">
  <div class="wrap book__grid">
    <div class="book__call">
      <h2>Κλείστε ραντεβού</h2>
      ${Object.values(PLACES).map((p) => `<a class="bigtel" href="tel:${p.tel}"><span>${p.name}</span><b>${p.show}</b></a>`).join('')}
    </div>
    <div class="book__form">
      <p class="book__or">Ή αφήστε το τηλέφωνό σας και θα σας καλέσουμε εμείς.</p>
      ${form}
    </div>
  </div>
</section>`;

const partials = { booking, form, phoneIcon, mail: MAIL,
  larisaMap: PLACES.larisa.map, farsalaMap: PLACES.farsala.map };

const clinic = (p, id, img) => ({
  '@type': 'Dentist', '@id': `${SITE}/#${id}`, name: `Κωνσταντίνος Ι. Τσολάκης, Ορθοδοντικός ${p.name}`, url: `${SITE}/iatreia.html`,
  image: `${SITE}/assets/img/${img}.webp`, telephone: p.tel, email: MAIL, medicalSpecialty: 'Orthodontic',
  address: { '@type': 'PostalAddress', streetAddress: p.street, postalCode: p.zip, addressLocality: p.name, addressRegion: 'Θεσσαλία', addressCountry: 'GR' },
  hasMap: p.map, employee: { '@id': `${SITE}/#doctor` }, sameAs: [SOCIAL[0], SOCIAL[2]],
});
const baseSchema = [
  clinic(PLACES.larisa, 'larisa', 'larisa-edres'),
  clinic(PLACES.farsala, 'farsala', 'farsala-pinakas'),
  { '@type': 'Person', '@id': `${SITE}/#doctor`, name: 'Κωνσταντίνος Ι. Τσολάκης', jobTitle: 'Ειδικός ορθοδοντικός', image: `${SITE}/assets/img/tsolakis.webp`,
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Case Western Reserve University' }, worksFor: [{ '@id': `${SITE}/#larisa` }, { '@id': `${SITE}/#farsala` }], sameAs: [SOCIAL[1], SOCIAL[2]] },
];

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
cpSync(new URL('public/', root), dist, { recursive: true });

const ver = (p) => createHash('md5').update(readFileSync(new URL(`public/${p}`, root))).digest('hex').slice(0, 8);
const V = Object.fromEntries(['assets/css/site.css', 'assets/js/braces.js', 'assets/js/main.js'].map((p) => [p, `${p}?v=${ver(p)}`]));

const urls = [];
for (const file of readdirSync(src('pages')).filter((f) => f.endsWith('.html'))) {
  const raw = readFileSync(src(`pages/${file}`), 'utf8');
  const m = raw.match(/^<!--(\{[\s\S]*?\})-->/);
  const meta = JSON.parse(m[1]);
  const body = raw.slice(m[0].length).replace(/\{\{(\w+)\}\}/g, (all, k) => {
    if (!(k in partials)) throw new Error(`${file}: άγνωστο ${all}`);
    return partials[k];
  });
  const canonical = `${SITE}/${file === 'index.html' ? '' : file}`;
  const graph = [...baseSchema];
  if (file !== 'index.html' && !meta.noindex) {
    const crumbs = [['Αρχική', `${SITE}/`], ...(meta.parent ? [[meta.parent[1], `${SITE}/${meta.parent[0]}`]] : []), [meta.crumb || meta.title, canonical]];
    graph.push({ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  }
  if (meta.article) graph.push({ '@type': 'Article', headline: meta.crumb, description: meta.description, image: `${SITE}/assets/img/share.jpg`, datePublished: meta.article, author: { '@id': `${SITE}/#doctor` }, publisher: { '@id': `${SITE}/#larisa` }, inLanguage: 'el', mainEntityOfPage: canonical });
  const html = `<!DOCTYPE html>
<html lang="el">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta.title}</title>
<meta name="description" content="${meta.description}">
${meta.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
<meta property="og:type" content="website">
<meta property="og:locale" content="el_GR">
<meta property="og:site_name" content="Κωνσταντίνος Τσολάκης, Ορθοδοντικός">
<meta property="og:title" content="${meta.title}">
<meta property="og:description" content="${meta.description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE}/assets/img/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${meta.theme || '#FFFFFF'}">
<link rel="icon" href="assets/img/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/img/icon-180.png">
<link rel="preload" href="assets/fonts/tsolakis-display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/commissioner.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${V['assets/css/site.css']}">
<script>document.documentElement.classList.add('js')</script>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
</head>
<body class="${meta.body || ''}" style="--page:${meta.page || 'var(--paper)'}">
${header(file)}
<main id="main" tabindex="-1">
${body.trim()}
</main>
${footer}
<script src="assets/js/gsap.min.js" defer></script>
<script src="assets/js/ScrollTrigger.min.js" defer></script>
<script src="${V['assets/js/braces.js']}" defer></script>
<script src="${V['assets/js/main.js']}" defer></script>
</body>
</html>
`;
  writeFileSync(new URL(file, dist), html);
  if (!meta.noindex) urls.push(canonical);
}
writeFileSync(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(new URL('robots.txt', dist), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`dist/: ${urls.length} σελίδες στο sitemap`);
