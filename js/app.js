(function () {
'use strict';
const C = CONFIG, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const RM = false, body = document.body;
document.documentElement.classList.add('js');
$('#main').inert = true; $('#top').inert = true;
const pad = n => String(n).padStart(2, '0'), get = (o, p) => p.split('.').reduce((a, k) => a && a[k], o);

/* ---------- language ---------- */
const h12 = ((C.time.hour + 11) % 12) + 1, t12 = `${h12}:${pad(C.time.minute)}`;
const vars = { time: `${t12} ${C.time.hour >= 12 ? 'PM' : 'AM'}`, t12, bride: C.bride, groom: C.groom, groomFull: C.groomFull,
  venue: C.venueName, venueName: C.venueName, hostNames: C.host.names, hostAddress: C.host.address, groomLine: C.groomFamily.line, brideLine: C.brideFamily.line, bridePlace: C.brideFamily.place, hijri: C.hijri, venueAddress: C.venueAddress };
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : vars[k] !== undefined ? vars[k] : m));
let lang = 'en';
try { const q = new URLSearchParams(location.search).get('lang'); lang = TR[q] ? q : (TR[localStorage.getItem('lang')] ? localStorage.getItem('lang') : 'en'); } catch (e) {}
const t = (k, v) => fill((TR[lang] && TR[lang][k]) || TR.en[k] || '', v);

/* ---------- links & calendar (rebuilt on language change) ---------- */
const DAY = `${C.date.year}${pad(C.date.month)}${pad(C.date.day)}`, NEXT = (() => { const d = new Date(Date.UTC(C.date.year, C.date.month - 1, C.date.day + 1)); return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`; })();
const loc = `${C.venueName}, ${C.venueAddress}`, pin = `${C.coordinates.lat},${C.coordinates.lng}`;
const esc = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
function links() {
  const title = t('calTitle'), desc = t('calDesc');
  $('#gcal').href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${DAY}/${NEXT}&location=${encodeURIComponent(loc)}&details=${encodeURIComponent(desc)}`;
  $('#gmaps').href = C.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${pin}`;
  $('#amaps').href = C.appleMapsUrl || `https://maps.apple.com/?ll=${pin}&q=${encodeURIComponent(C.venueName)}`;
}
$('#ics').addEventListener('click', () => {
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invitation//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:nikah-${DAY}@invitation`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`, `DTSTART;VALUE=DATE:${DAY}`, `DTEND;VALUE=DATE:${NEXT}`,
    `SUMMARY:${esc(t('calTitle'))}`, `LOCATION:${esc(loc)}`, `DESCRIPTION:${esc(t('calDesc'))}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'nikah.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
});
$('#copyAddr').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(loc); } catch (e) { const i = document.createElement('input'); i.value = loc; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); }
  $('#copyMsg').textContent = t('copied'); setTimeout(() => $('#copyMsg').textContent = '', 2500);
});

function render() {
  document.documentElement.lang = lang;
  $$('[data-i]').forEach(el => el.textContent = t(el.dataset.i));
  $$('[data-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.aria)));
  $$('[data-i-title]').forEach(el => el.title = t(el.dataset.iTitle));
    $$('#langbar button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  document.title = t('calTitle');
  links(); tick(); musicLabel();
  try { localStorage.setItem('lang', lang); } catch (e) {}
}
$$('#langbar button').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; render(); }));

/* ---------- countdown (India time) ---------- */
const target = new Date(`${C.date.year}-${pad(C.date.month)}-${pad(C.date.day)}T${pad(C.time.hour)}:${pad(C.time.minute)}:00+05:30`).getTime();
function tick() {
  const d = Math.max(0, target - Date.now()), v = [Math.floor(d / 864e5), Math.floor(d / 36e5) % 24, Math.floor(d / 6e4) % 60, Math.floor(d / 1e3) % 60];
  $$('#count b').forEach((el, i) => { const n = pad(v[i]); if (el.textContent !== n) { el.textContent = n; if (i === 3) { el.classList.remove('tk'); void el.offsetWidth; el.classList.add('tk'); } } });
  $('#count').hidden = d === 0; $('#done').hidden = d !== 0;
}
setInterval(tick, 1000);

/* ---------- music ---------- */
const bgm = $('#bgm'), mb = $('#musicBtn');
function musicLabel() { mb.classList.toggle('playing', !bgm.paused); const l = t(bgm.paused ? 'musicOn' : 'musicOff'); mb.setAttribute('aria-label', l); mb.title = l; mb.setAttribute('aria-pressed', !bgm.paused); }
if (C.music) { bgm.src = C.music; bgm.volume = 0.6; mb.hidden = false; }
bgm.addEventListener('error', () => { mb.hidden = true; });
bgm.addEventListener('play', musicLabel); bgm.addEventListener('pause', musicLabel);
mb.addEventListener('click', () => bgm.paused ? bgm.play().catch(() => {}) : bgm.pause());

/* ---------- curtain ---------- */
$('#openBtn').addEventListener('click', () => {
  const c = $('#curtain'); if (c.classList.contains('open')) return;
  if (C.music) bgm.play().catch(() => {});
  if (!RM) {
    for (let k = 0; k < 3; k++) { const r = document.createElement('i'); r.className = 'shock'; r.style.setProperty('--d', k * .22 + 's'); c.appendChild(r); }
    const pc = ['#E9A9B0', '#C0303F', '#F2D793', '#FFF1E0', '#B8323F', '#E8C27A'];
    for (let i = 0; i < 46; i++) { const p = document.createElement('i'); p.className = 'pet'; const an = Math.random() * 6.283, d = 140 + Math.random() * Math.max(innerWidth, innerHeight) * .7, z = 9 + Math.random() * 12;
      p.style.cssText = `width:${z}px;height:${z * 1.4}px;background:${pc[i % pc.length]};--dx:${Math.cos(an) * d}px;--dy:${Math.sin(an) * d + 120}px;--r:${(Math.random() - .5) * 900}deg;--t:${2.2 + Math.random() * 1.4}s;--d:${Math.random() * .5}s`; c.appendChild(p); }
    if (navigator.vibrate) navigator.vibrate(30);
  }
  if (!RM) for (let i = 0; i < 34; i++) { const d = document.createElement('i'); d.className = 'dust'; const a = Math.random() * 6.283, r = 70 + Math.random() * 200, z = 2 + Math.random() * 4;
    d.style.setProperty('--dx', Math.cos(a) * r + 'px'); d.style.setProperty('--dy', Math.sin(a) * r + 'px'); d.style.width = d.style.height = z + 'px'; d.style.animationDelay = Math.random() * .3 + 's'; c.appendChild(d); }
  c.classList.add('open'); body.classList.add('opened'); body.classList.remove('locked');
  $('#main').inert = false; $('#top').inert = false; c.setAttribute('aria-hidden', 'true');
  setTimeout(() => { c.classList.add('done'); body.classList.add('settled'); const h = $('#home h1'); if (h) h.focus({ preventScroll: true }); }, RM ? 50 : 4600);
});

if (C.contactPhone) { $('#contact').hidden = false; $('#tel').href = 'tel:' + C.contactPhone; }

/* ---------- animated flowers (SVG) ---------- */
const bez = (t, p) => { const u = 1 - t; return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); };
const der = (t, p) => { const u = 1 - t; return [0, 1].map(i => 3 * u * u * (p[1][i] - p[0][i]) + 6 * u * t * (p[2][i] - p[1][i]) + 3 * t * t * (p[3][i] - p[2][i])); };
const leaf = (x, y, a, L) => `<path d="M0 0C${L * .3} ${-L * .34} ${L * .75} ${-L * .3} ${L} 0C${L * .75} ${L * .3} ${L * .3} ${L * .34} 0 0z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)})" fill="#A63A48" opacity=".82"/>`;
const blossom = (x, y, r, d) => { let p = ''; for (let i = 0; i < 5; i++) p += `<ellipse cy="${-r * .62}" rx="${r * .42}" ry="${r * .62}" transform="rotate(${i * 72})"/>`;
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="bl" style="animation-delay:${d}s"><g fill="#F7E6DA" stroke="#D8B08C" stroke-width=".7">${p}</g><circle r="${r * .22}" fill="#C5A46D"/><circle r="${r * .09}" fill="#8F6F3C"/></g></g>`; };
function vineSVG() {
  const P = [[6, 0], [78, 64], [8, 190], [118, 300]]; let s = `<svg viewBox="-12 -10 176 330" aria-hidden="true"><path d="M6 0C78 64 8 190 118 300" fill="none" stroke="#8F7A4A" stroke-width="1.5"/>`;
  [.1, .2, .32, .44, .56, .68, .8, .9].forEach((tt, i) => { const [x, y] = bez(tt, P), [dx, dy] = der(tt, P), a = Math.atan2(dy, dx) * 180 / Math.PI; s += leaf(x, y, a + (i % 2 ? 52 : -52), 16 - i * .6); });
  [[.27, 15], [.52, 18], [.76, 14], [.97, 10]].forEach(([tt, r], i) => { const [x, y] = bez(tt, P); s += blossom(x, y, r, i * 1.1); });
  return s + '</svg>';
}
const floraSVG = () => `<svg viewBox="0 0 200 30" aria-hidden="true"><path d="M4 15H82M118 15H196" stroke="#C5A46D" stroke-width="1" fill="none"/>${leaf(86, 15, 180, 12)}${leaf(114, 15, 0, 12)}${blossom(100, 15, 11, 0)}</svg>`;
$$('[data-vine]').forEach(el => el.innerHTML = vineSVG()); $$('[data-flora]').forEach(el => el.innerHTML = floraSVG());

$$('.frame > *').forEach((el, i) => el.style.setProperty('--n', i));
$$('[data-orbs]').forEach(el => { for (let i = 0; i < 9; i++) { const o = document.createElement('i'); o.className = 'orb'; const s = 30 + Math.random() * 70;
  o.style.cssText = `left:${Math.random() * 95}%;top:${Math.random() * 95}%;width:${s}px;height:${s}px;--t:${10 + Math.random() * 10}s;--d:${-Math.random() * 10}s;--mx:${(Math.random() - .5) * 80}px;--my:${-20 - Math.random() * 60}px`; el.appendChild(o); } });

/* ---------- scroll behaviour ---------- */
const prog = $('#progress'), top = $('#top');
let rq = 0; addEventListener('scroll', () => { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; const h = document.documentElement; prog.style.width = (scrollY / Math.max(1, h.scrollHeight - innerHeight) * 100) + '%'; top.classList.toggle('sc', scrollY > 40); }); }, { passive: true });
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));
  const mo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !$('#mapFrame').src) $('#mapFrame').src = `https://www.google.com/maps?q=${pin}&z=16&output=embed`; }), { rootMargin: '300px' }); mo.observe($('#venue'));
} else { $$('.reveal').forEach(el => el.classList.add('in')); }

/* ---------- falling petals, mini blossoms & gold sparkles (canvas) ---------- */
(function () {
  const cv = $('#fx'); if (RM) { cv.remove(); return; }
  const cx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 1.5), small = innerWidth < 640, rnd = (a, b) => a + Math.random() * (b - a);
  let W, H; const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }; addEventListener('resize', size); size();
  const cols = ['#F4DCCB', '#EBC8AC', '#E0BF92'], P = [], S = [];
  for (let i = 0; i < (small ? 12 : 22); i++) P.push({ x: rnd(0, W), y: rnd(-H, H), s: rnd(3.5, 6.5), vy: rnd(.3, .75), vx: rnd(-.15, .25), r: rnd(0, 6.3), vr: rnd(-.02, .02), ph: rnd(0, 6.3), c: cols[i % 3], a: rnd(.35, .7), f: i % 4 === 0 });
  for (let i = 0; i < (small ? 22 : 40); i++) S.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(.6, 1.6), ph: rnd(0, 6.3), sp: rnd(.01, .03), vy: rnd(-.08, -.02) });
  const BC = [['#C0303F', '#E9C46A'], ['#F2D793', '#B8323F'], ['#FFF3E0', '#D9708A'], ['#E8907A', '#F6D58E'], ['#9E1B32', '#F2D793']], BF = [];
  for (let i = 0; i < (small ? 4 : 7); i++) BF.push({ x: rnd(0, W), y: rnd(0, H), s: rnd(5, 8.5), h: rnd(0, 6.283), sp: rnd(.5, 1.1), ph: rnd(0, 6.3), fl: rnd(.3, .45), w: rnd(0, 100), c: BC[i % BC.length] });
  function butterfly(b) {
    const f = Math.abs(Math.sin(b.ph)) * .9 + .1, s = b.s;
    cx.save(); cx.translate(b.x, b.y); cx.rotate(b.h + Math.PI / 2); cx.globalAlpha = .92;
    for (const side of [1, -1]) {
      cx.save(); cx.scale(side * f, 1);
      cx.fillStyle = b.c[0]; cx.beginPath(); cx.moveTo(0, -s * .1); cx.bezierCurveTo(s * .5, -s * 1.5, s * 1.9, -s * 1.1, s * 1.45, -s * .05); cx.bezierCurveTo(s * 1.1, s * .25, s * .4, s * .1, 0, 0); cx.fill();
      cx.fillStyle = b.c[1]; cx.beginPath(); cx.moveTo(0, 0); cx.bezierCurveTo(s * 1.1, s * .1, s * 1.4, s * 1.0, s * .65, s * 1.1); cx.bezierCurveTo(s * .3, s * 1.1, s * .1, s * .6, 0, s * .25); cx.fill();
      cx.fillStyle = 'rgba(255,255,255,.55)'; cx.beginPath(); cx.arc(s * 1.05, -s * .55, s * .16, 0, 6.283); cx.fill(); cx.beginPath(); cx.arc(s * .7, s * .62, s * .1, 0, 6.283); cx.fill();
      cx.restore();
    }
    cx.fillStyle = '#3a1a14'; cx.beginPath(); cx.ellipse(0, s * .1, s * .09, s * .62, 0, 0, 6.283); cx.fill();
    cx.strokeStyle = '#3a1a14'; cx.lineWidth = .7; cx.beginPath(); cx.moveTo(0, -s * .5); cx.quadraticCurveTo(-s * .25, -s * .95, -s * .5, -s * .95); cx.moveTo(0, -s * .5); cx.quadraticCurveTo(s * .25, -s * .95, s * .5, -s * .95); cx.stroke();
    cx.restore();
  }
  (function frame() {
    if (!document.hidden) {
      cx.clearRect(0, 0, W, H);
      for (const p of P) {
        p.y += p.vy; p.x += p.vx + Math.sin(p.ph += .02) * .35; p.r += p.vr; if (p.y > H + 20) { p.y = -20; p.x = rnd(0, W); }
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = p.a; cx.fillStyle = p.c; cx.beginPath();
        if (p.f) for (let k = 0; k < 5; k++) { cx.moveTo(0, 0); cx.ellipse(0, -p.s * .7, p.s * .38, p.s * .7, 0, 0, 6.283); cx.rotate(1.2566); } else cx.ellipse(0, 0, p.s * .45, p.s, 0, 0, 6.283);
        cx.fill(); cx.restore();
      }
      for (const s of S) {
        s.ph += s.sp; s.y += s.vy; if (s.y < -5) { s.y = H + 5; s.x = rnd(0, W); } const k = (Math.sin(s.ph) + 1) / 2;
        cx.fillStyle = '#E4C987'; cx.globalAlpha = .15 + .6 * k; cx.beginPath(); cx.arc(s.x, s.y, s.r * (.6 + k), 0, 6.283); cx.fill(); cx.globalAlpha = .12 * k; cx.beginPath(); cx.arc(s.x, s.y, s.r * 4, 0, 6.283); cx.fill();
      }
      cx.globalAlpha = 1;
      for (const b of BF) {
        b.w += .02; b.h += Math.sin(b.w * 1.3) * .045 + Math.sin(b.w * .37) * .02; b.ph += b.fl * (1 + .4 * Math.sin(b.w));
        b.x += Math.cos(b.h) * b.sp; b.y += Math.sin(b.h) * b.sp - .12;
        if (b.x < -30) b.x = W + 20; if (b.x > W + 30) b.x = -20; if (b.y < -30) b.y = H + 20; if (b.y > H + 30) b.y = -20;
        butterfly(b);
      }
    }
    requestAnimationFrame(frame);
  })();
})();

render();
})();
