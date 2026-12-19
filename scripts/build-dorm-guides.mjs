// Builds one "dorm packing list" page per 4-year college into app/public/dorm/,
// plus app/public/dorm/index.html and app/public/sitemap.xml.
//
// Why: students and parents search Google for "<school> dorm packing list".
// Each page answers that, links every item to Amazon / Target (affiliate
// commission) and sends readers to ROOMIE to find a roommate at that school.
//
//   node scripts/build-dorm-guides.mjs            (runs automatically in `npm run build`)
//   SITE_URL=https://yourdomain.com node scripts/build-dorm-guides.mjs
//
// The output is generated, so it's in .gitignore.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'app', 'public');
const OUT = path.join(PUBLIC, 'dorm');
const SITE = (process.env.SITE_URL || 'https://roomie.app').replace(/\/$/, '');

// Keep in sync with app/src/lib/affiliate.ts.
const AMAZON_TAG = process.env.AMAZON_TAG || 'roomie-20'; // TODO: your real Amazon Associates tracking ID
const YEAR = Number(process.env.GUIDE_YEAR) || new Date().getFullYear() + (new Date().getMonth() >= 8 ? 1 : 0);

// Keep in sync with app/src/data/checklist.ts.
const GROUPS = [
  ['Bedding', 'Dorm beds are almost always Twin XL (80 inches long). Regular twin sheets won’t fit.', [
    ['Twin XL sheets (2 sets)', 'twin xl sheets'], ['Twin XL mattress topper', 'twin xl mattress topper'],
    ['Twin XL comforter', 'twin xl comforter'], ['Pillows', 'bed pillows 2 pack'], ['Mattress protector', 'twin xl mattress protector waterproof'],
  ]],
  ['Bathroom', 'Most freshman halls have shared bathrooms, so you carry everything to the shower.', [
    ['Shower caddy', 'shower caddy portable'], ['Shower shoes', 'shower sandals'], ['Towels', 'bath towel set'],
    ['Robe', 'bathrobe'], ['First aid kit', 'first aid kit'],
  ]],
  ['Desk and tech', 'Outlets are few and far from the bed.', [
    ['Surge protector', 'surge protector power strip'], ['Long phone charger (10 ft)', '10 ft phone charger'],
    ['Desk lamp', 'led desk lamp'], ['Headphones', 'noise cancelling headphones'], ['Portable charger', 'portable charger power bank'],
  ]],
  ['Clothes and laundry', 'Closets are small. Slim hangers fit about twice as many clothes.', [
    ['Slim hangers', 'slim velvet hangers'], ['Laundry hamper', 'laundry hamper collapsible'],
    ['Laundry pods', 'laundry detergent pods'], ['Drying rack', 'clothes drying rack foldable'],
  ]],
  ['Shared with your roommate (one per room)', 'Decide with your roommate who brings these so you don’t end up with two fridges.', [
    ['Mini fridge', 'dorm mini fridge with freezer'], ['Microwave', 'small microwave dorm'], ['Rug', '5x7 area rug'],
    ['Fan', 'tower fan quiet'], ['Trash can', 'trash can with lid small'], ['Small vacuum', 'cordless stick vacuum'],
    ['Under-bed storage', 'under bed storage bins'], ['Bed risers', 'bed risers'],
  ]],
];
const OFTEN_BANNED = ['Candles and incense', 'Space heaters', 'Extension cords (bring a surge protector)', 'Hot plates, toasters and air fryers', 'String lights that plug into the wall (at some schools)'];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const amazon = (q) => `https://www.amazon.com/s?k=${encodeURIComponent(q)}&tag=${encodeURIComponent(AMAZON_TAG)}`;
const target = (q) => `https://www.target.com/s?searchTerm=${encodeURIComponent(q)}`;
// A short name for headlines: the first alias that looks like a nickname (LSU, UT Austin).
const shortName = (name, aliases) => {
  const a = (aliases || '').split('|').map((x) => x.trim()).find((x) => x && x.length <= 14 && !/\s{2}/.test(x));
  return a || name;
};

const CSS = `:root{--bg:#0A0A0D;--card:#17151D;--line:#2E2A38;--text:#F5F3F7;--sub:#A39DAF;--purple:#8B3DFF;--gold:#F2C230}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.5}
main{max-width:640px;margin:0 auto;padding:28px 18px 56px}a{color:var(--gold)}
.logo{color:var(--gold);font-weight:900;letter-spacing:5px;font-size:20px;text-decoration:none}
h1{font-size:30px;line-height:1.2;margin:18px 0 6px}h2{font-size:20px;margin:30px 0 4px}.sub{color:var(--sub);margin:0 0 6px}
.tip{color:var(--sub);font-size:14px;margin:0 0 10px}
.item{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:8px;display:flex;align-items:center;gap:10px}
.item input{width:20px;height:20px;accent-color:var(--purple)}.item .n{flex:1;font-weight:600}.item.done .n{text-decoration:line-through;color:var(--sub)}
.item a{font-weight:700;text-decoration:none;white-space:nowrap;margin-left:8px}
.cta{display:block;text-align:center;background:var(--purple);color:#fff;padding:15px;border-radius:14px;font-weight:800;text-decoration:none;margin:26px 0 8px}
.box{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 18px;margin-top:10px}
ul{margin:6px 0;padding-left:20px}.note{color:var(--sub);font-size:13px;margin-top:26px}
input[type=search]{width:100%;padding:14px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--text);font-size:16px}
.schools a{display:block;padding:8px 2px;border-bottom:1px solid var(--line);text-decoration:none;color:var(--text)}.schools small{color:var(--sub)}`;

const CHECK_JS = `document.querySelectorAll('.item input').forEach(function(b){var k='roomie-dorm-'+b.dataset.k,r=b.closest('.item');b.checked=localStorage.getItem(k)==='1';r.classList.toggle('done',b.checked);b.addEventListener('change',function(){localStorage.setItem(k,b.checked?'1':'0');r.classList.toggle('done',b.checked)})});`;

function page(s) {
  const [id, name, city, state, web, aliases] = s;
  const short = shortName(name, aliases);
  const title = `${short} dorm packing list ${YEAR}: what to bring (and what's banned)`;
  const desc = `Everything to pack for a ${short} dorm in ${city}, ${state}: Twin XL bedding, shower caddy, what to split with your roommate, and items most dorms ban. Free checklist.`;
  const url = `${SITE}/dorm/${s.slug}.html`;
  let n = 0;
  const groups = GROUPS.map(([h, tip, items]) => `<h2>${esc(h)}</h2><p class="tip">${esc(tip)}</p>` + items.map(([label, q]) =>
    `<label class="item"><input type="checkbox" data-k="${n++}"><span class="n">${esc(label)}</span><a href="${esc(amazon(q))}" target="_blank" rel="sponsored noopener">Amazon</a><a href="${esc(target(q))}" target="_blank" rel="sponsored noopener">Target</a></label>`).join('')).join('');
  const faq = [
    [`What size are the beds in ${short} dorms?`, `Most college dorms, including most residence halls at ${short}, use Twin XL mattresses (about 39 × 80 inches). Buy Twin XL sheets and toppers. Check ${short}’s housing site for your hall to be sure.`],
    [`What can’t I bring to a ${short} dorm?`, `Most schools ban candles, space heaters, extension cords and cooking appliances with open coils. ${short} publishes its own list in its housing rules${web ? ` on ${web}` : ''}.`],
    [`How do I find a roommate for ${short}?`, `On ROOMIE you take a 10-question lifestyle quiz and swipe through incoming ${short} students who are looking for a roommate, sorted by how compatible you are.`],
  ];
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}">
<style>${CSS}</style><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script></head><body><main>
<a class="logo" href="/">ROOMIE</a>
<h1>${esc(short)} dorm packing list (${YEAR})</h1>
<p class="sub">${esc(name)} · ${esc(city)}, ${esc(state)}</p>
<p class="tip">Check things off as you buy them. Your checks stay on this phone.</p>
<a class="cta" href="/">Find your ${esc(short)} roommate on ROOMIE →</a>
${groups}
<h2>Don’t pack these</h2><div class="box"><p class="tip">Most dorms ban these. ${esc(short)}’s own housing rules have the final list${web ? `: <a href="https://${esc(web)}" rel="noopener">${esc(web)}</a>` : ''}.</p><ul>${OFTEN_BANNED.map((b) => `<li>${esc(b)}</li>`).join('')}</ul></div>
<h2>Questions</h2>${faq.map(([q, a]) => `<div class="box"><b>${esc(q)}</b><p class="tip" style="margin:6px 0 0">${esc(a)}</p></div>`).join('')}
<a class="cta" href="/">Still need a roommate? Swipe on ROOMIE →</a>
<p class="note">As an Amazon Associate ROOMIE earns from qualifying purchases. ROOMIE may earn a commission when you buy through these links, at no extra cost to you. ROOMIE is not affiliated with ${esc(name)}.</p>
<p class="note"><a href="/dorm/">Packing lists for other colleges</a></p>
</main><script>${CHECK_JS}</script></body></html>`;
}

function indexPage(schools) {
  const rows = schools.map((s) => `<a href="${s.slug}.html">${esc(s[1])} <small>${esc(s[2])}, ${esc(s[3])}</small></a>`).join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dorm packing lists for every US college (${YEAR}) · ROOMIE</title><meta name="description" content="Free dorm packing checklist for ${schools.length.toLocaleString('en-US')} US colleges: what to bring, what to split with your roommate and what's banned.">
<link rel="canonical" href="${SITE}/dorm/"><style>${CSS}</style></head><body><main>
<a class="logo" href="/">ROOMIE</a><h1>Dorm packing lists</h1><p class="sub">Pick your college for its checklist.</p>
<input type="search" id="q" placeholder="Search ${schools.length.toLocaleString('en-US')} colleges" autocomplete="off">
<div class="schools" id="list">${rows}</div></main>
<script>var q=document.getElementById('q'),as=[].slice.call(document.querySelectorAll('#list a'));q.addEventListener('input',function(){var v=q.value.toLowerCase();as.forEach(function(a){a.style.display=a.textContent.toLowerCase().indexOf(v)>-1?'':'none'})});</script></body></html>`;
}

const data = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'colleges.json'), 'utf8'));
const schools = data.rows.filter((r) => r[6] === 1);
const used = new Set();
for (const s of schools) {
  let slug = slugify(s[1]);
  if (used.has(slug)) slug = `${slug}-${slugify(s[3])}`;
  if (used.has(slug)) slug = `${slug}-${s[0]}`;
  used.add(slug);
  s.slug = slug;
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const s of schools) fs.writeFileSync(path.join(OUT, `${s.slug}.html`), page(s));
fs.writeFileSync(path.join(OUT, 'index.html'), indexPage(schools));

const today = new Date().toISOString().slice(0, 10);
const urls = [`${SITE}/`, `${SITE}/dorm/`, ...schools.map((s) => `${SITE}/dorm/${s.slug}.html`)];
fs.writeFileSync(path.join(PUBLIC, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(PUBLIC, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${schools.length} dorm packing pages -> app/public/dorm/ (site ${SITE}, Amazon tag ${AMAZON_TAG})`);
