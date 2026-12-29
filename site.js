const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Local time
const clock = $('[data-tz]');
if (clock) {
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: clock.dataset.tz, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const tick = () => clock.textContent = fmt.format(new Date());
  tick(); setInterval(tick, 1000);
}

// Menu
const menu = $('.menu');
$('[data-menu-open]').onclick = () => menu.showModal();
$('[data-menu-close]').onclick = () => menu.close();
addEventListener('pageshow', () => menu.close());

const press = (group, btn) => group.forEach(b => b.setAttribute('aria-pressed', b === btn));
const filters = $$('[data-filter]');

// Work page
const works = $('.works');
if (works) {
  filters.forEach(b => b.onclick = () => { press(filters, b); $$('li', works).forEach(li => li.hidden = b.dataset.filter !== 'All' && !li.dataset.cats.split('|').includes(b.dataset.filter)); });
  const views = $$('[data-view]');
  views.forEach(b => b.onclick = () => { press(views, b); works.classList.toggle('list', b.dataset.view === 'list'); });
}

// Contact form: writes an email draft, sends nothing by itself
const form = $('form[data-mail]');
if (form) form.onsubmit = e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(form));
  const body = `Name: ${d.name}\nBusiness: ${d.business || '-'}\nLooking for: ${d.need}\nBudget: ${d.budget || '-'}\n\n${d.goal}`;
  location.href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent('Project enquiry: ' + d.need)}&body=${encodeURIComponent(body)}`;
  $('.note', form).textContent = `Your draft should be open. If not, write to ${form.dataset.mail}.`;
};

// Home: bubbles orbit the featured project and push each other apart
const stage = $('[data-stage]');
if (stage) {
  const now = $('.now'), pause = $('[data-pause]');
  let W, H, S, big, paused = still, hover = null, filter = 'All', centre, last = 0, wait = 0;
  const B = $$('.bubble', stage).map((el, i, all) => {
    const a = i / (all.length - 1) * Math.PI * 2;
    return { el, a, size: +el.dataset.size, cats: el.dataset.cats.split('|'), x: Math.cos(a) * 400, y: Math.sin(a) * 400, r: 1, on: true };
  });
  centre = B[0]; centre.x = centre.y = 0;

  const measure = () => {
    W = stage.clientWidth; H = stage.clientHeight;
    S = innerWidth > 820 ? Math.min(H * .74, W - 480) : Math.min(W * .98, H * 1.02);
    big = S * .215;
    B.forEach(b => { b.el.style.width = b.el.style.height = big * 2 + 'px'; b.el.style.margin = `${-big}px 0 0 ${-big}px`; });
  };
  const show = b => {
    now.href = b.el.href; $('img', now).src = $('img', b.el).src; $('img', now).style.objectPosition = $('img', b.el).style.objectPosition;
    $('[data-n]', now).textContent = `[${b.el.dataset.i}]`; $('[data-t]', now).textContent = b.el.dataset.title; $('[data-s]', now).textContent = b.el.dataset.sub;
  };
  const feature = b => {
    if (b === centre) return show(b);
    // The old centre takes the new one's place in the ring
    [centre.x, centre.y, b.x, b.y] = [b.x, b.y, centre.x, centre.y];
    centre.el.style.zIndex = ''; b.el.style.zIndex = 1;
    centre = b; show(b);
  };
  const step = dt => {
    const fit = Math.min(1, 10 / Math.max(1, B.filter(b => b.on).length - 1));
    const spin = paused || hover ? 0 : .07 * dt, ease = Math.min(1, dt * 5);
    const c = Math.cos(spin), s = Math.sin(spin);
    for (const b of B) {
      const target = !b.on ? 0 : b === centre ? big : b.size * fit * S * (b === hover ? 1.12 : 1);
      b.r += (target - b.r) * ease;
      if (b === centre) { b.x += -b.x * ease; b.y += -b.y * ease; continue; }
      const x = b.x * c - b.y * s, y = b.x * s + b.y * c;
      b.x = x * (1 - dt * .8); b.y = y * (1 - dt * .8);
    }
    const gap = S * .012;
    for (let k = 0; k < 8; k++) for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const p = B[i], q = B[j]; if (!p.on || !q.on) continue;
      let dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || .01;
      const over = p.r + q.r + gap - d; if (over <= 0) continue;
      dx = dx / d * over; dy = dy / d * over;
      const m = p === centre ? 0 : q === centre ? 1 : .5;
      p.x -= dx * m; p.y -= dy * m; q.x += dx * (1 - m); q.y += dy * (1 - m);
    }
  };
  const draw = () => B.forEach(b => {
    b.dx = b.dx === undefined ? b.x : b.dx + (b.x - b.dx) * .16; b.dy = b.dy === undefined ? b.y : b.dy + (b.y - b.dy) * .16;
    b.el.style.transform = `translate(${b.dx.toFixed(2)}px,${b.dy.toFixed(2)}px) scale(${Math.max(0, b.r / big).toFixed(4)})`;
  });
  const settle = () => { for (let i = 0; i < 600; i++) step(1 / 60); B.forEach(b => { b.dx = b.x; b.dy = b.y; }); draw(); };
  const frame = t => { const dt = Math.min(.04, (t - last) / 1000); last = t;
    // Bring the next project to the centre every 7 seconds of running time
    if (!paused && !hover && !menu.open && (wait += dt) > 7) { wait = 0; const on = B.filter(b => b.on); feature(on[(on.indexOf(centre) + 1) % on.length]); }
    step(dt); draw(); requestAnimationFrame(frame);
  };

  measure(); settle();
  addEventListener('resize', () => { measure(); if (still) settle(); });
  if (!still) requestAnimationFrame(t => { last = t; frame(t); });

  B.forEach(b => {
    const enter = () => { hover = b; show(b); }, leave = () => { hover = null; };
    b.el.addEventListener('pointerenter', e => e.pointerType === 'mouse' && enter()); b.el.addEventListener('pointerleave', leave);
    b.el.addEventListener('focus', () => b.el.matches(':focus-visible') && enter()); b.el.addEventListener('blur', leave);
  });
  filters.forEach(f => f.onclick = () => {
    press(filters, f); wait = 0; filter = f.dataset.filter;
    B.forEach(b => { b.on = filter === 'All' || b.cats.includes(filter); b.el.classList.toggle('off', !b.on); b.el.tabIndex = b.on ? 0 : -1; });
    if (!centre.on) feature(B.find(b => b.on)); else show(centre);
    if (still) settle();
  });
  const label = () => { pause.textContent = paused ? 'Play motion' : 'Pause motion'; };
  pause.onclick = () => { paused = !paused; label(); };
  if (still) pause.hidden = true;
  // First visit only: count up as the pictures load, never longer than 2.5 seconds
  let seen = still; try { seen ||= sessionStorage.seen; sessionStorage.seen = 1; } catch {}
  if (!seen) {
    const root = document.documentElement, L = $('.loader'), imgs = $$('img', stage), t0 = performance.now(); let shown = 0;
    root.classList.add('loading');
    const id = setInterval(() => {
      const real = imgs.filter(i => i.complete).length / imgs.length * 100, late = performance.now() - t0 > 2500;
      shown = late ? 100 : Math.min(real, shown + 4);
      $('b', L).textContent = Math.round(shown); L.style.setProperty('--p', shown / 100);
      if (shown >= 100) { clearInterval(id); setTimeout(() => root.classList.remove('loading'), 150); }
    }, 25);
  }
}
