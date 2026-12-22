(() => {
  gsap.registerPlugin(ScrollTrigger);
  const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const root = document.documentElement, scroller = $('#scroller'), track = $('#track'), chs = $$('.ch'), links = $$('#tl a'), fill = $('#tl .fill'), tl = $('#tl');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = gsap.utils.clamp;
  const parts = chs.map(c => ({ c, bg: $('.bg', c), shade: $('.shade', c), inner: $('.inner', c), body: $('.body', c), acc: getComputedStyle(c).getPropertyValue('--acc').trim() }));
  const ease = gsap.parseEase('sine.inOut');
  const lenis = calm || !window.Lenis ? null : new Lenis({ lerp: .1, wheelMultiplier: 1 });
  if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }

  let horizontal = false, seg = [], now = -1, H = innerHeight, W = innerWidth, vel = 0;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* Trạng thái chung: ch = số chương dạng thập phân, read = phần đã đọc của chương */
  function mark(i, read, hero, ch) {
    const cols = [.6, 1, 1, 1, 1, 1, 1], narrow = innerWidth < 1024; if (narrow) cols[0] = 0;
    const sum = cols.reduce((a, b) => a + b), at = cols.slice(0, i).reduce((a, b) => a + b, 0);
    fill.style.transform = `scaleX(${(at + cols[i] * read) / sum})`;
    Ship.set({ hero, ch, acc: parts[i].acc, wide: !narrow });
    if (i !== now) { now = i; tl.style.setProperty('--now', i === 3 ? '#b9dbe4' : parts[i].acc); links.forEach((a, k) => { a.classList.toggle('on', k === i); a.classList.toggle('past', k < i); k === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); }); }
  }

  // Thanh tên chương trên điện thoại, cũng là chỗ đậu của phi thuyền khi đang đọc
  const bar = $('#bar'), names = chs.map(c => $('h1,h2', c).textContent);
  function chapterBar(i, y) { bar.classList.toggle('in', y < -innerHeight * .45); if (bar.dataset.i !== String(i)) { bar.dataset.i = i; bar.firstChild.textContent = names[i]; const s = getComputedStyle(chs[i]); bar.style.background = s.getPropertyValue('--bg'); bar.style.color = s.getPropertyValue('--ink'); } }

  /* Máy tính: lăn dọc -> đọc hết chương (cuộn trong) -> trượt ngang sang chương sau */
  function measure() {
    H = innerHeight; W = root.clientWidth; let y = 0;
    seg = parts.map((p, i) => { const over = Math.max(0, p.inner.offsetHeight - H), s = { read: y, over, hold: H * .12, go: y + over + H * .12, next: 0 }; y = s.next = s.go + (i < parts.length - 1 ? W * .95 : 0); return s; });
    scroller.style.height = seg.at(-1).go + H + 'px';
  }
  function draw(y) {
    let i = seg.findIndex(s => y < s.next); if (i < 0) i = seg.length - 1;
    const s = seg[i], f = i < seg.length - 1 ? ease(clamp(0, 1, (y - s.go) / (s.next - s.go))) : 0, x = i + f;
    track.style.transform = `translate3d(${-x * 100}%,0,0)`; // theo % để luôn khớp bề rộng khung, kể cả khi có thanh cuộn
    parts.forEach((p, k) => {
      if (Math.abs(k - x) >= 1) { p.inner.style.visibility = 'hidden'; return; }
      p.inner.style.visibility = ''; const d = clamp(0, seg[k].over, y - seg[k].read), dim = clamp(0, 1, d / (H * .7));
      gsap.set(p.inner, { y: -d }); gsap.set(p.bg, { x: (x - k) * W * .08 });
      p.shade.style.setProperty('--dim', dim);
    });
    const heroOf = k => 1 - clamp(0, 1, (y - seg[k].read) / (H * .55)), n = f > .5 ? i + 1 : i;
    let hero = f ? Math.max(ease(f), heroOf(i)) : heroOf(i);
    if (n === 0 && !f) hero = 1; // phi thuyền đứng cạnh lời dẫn suốt trang bìa
    mark(n, n > i ? 0 : clamp(0, 1, (y - s.read) / (s.go - s.read || 1)), hero, x);
  }

  /* Điện thoại, máy tính bảng: cuộn dọc tự nhiên */
  function drawV() {
    const h = innerHeight; let i = 0; const r = parts.map(p => p.c.getBoundingClientRect()); r.forEach((b, k) => { if (b.top < h * .5) i = k; });
    const b = r[i], read = clamp(0, 1, -b.top / Math.max(1, b.height - h)), hero = clamp(0, 1, 1 - Math.abs(b.top) / (h * .3));
    mark(i, read, hero, i); chapterBar(i, b.top);
  }
  const yOf = i => horizontal ? seg[i].read : parts[i].c.getBoundingClientRect().top + scrollY;
  function to(y, far = 1, done) { lenis ? lenis.scrollTo(y, { onComplete: done, duration: clamp(1.2, 3.4, 1.2 + far * .45), easing: gsap.parseEase('power2.inOut'), force: true }) : scrollTo(0, y); }
  // đồ họa có thể tải xong giữa đường bay làm bài dài thêm: tới nơi thì chỉnh lại cho đúng mốc
  const goTo = i => to(yOf(i), Math.abs(i - Math.max(0, now)), () => setTimeout(() => { const d = yOf(i) - scrollY; if (Math.abs(d) > 2 && Math.abs(d) < innerHeight) lenis.scrollTo(yOf(i), { immediate: true, force: true }); }, 180));

  const mm = gsap.matchMedia();
  mm.add('(min-width:1024px)', () => {
    horizontal = true; root.classList.add('hz'); measure();
    const st = ScrollTrigger.create({ trigger: scroller, start: 'top top', end: 'bottom bottom', onUpdate: s => draw(s.scroll()), onRefresh: s => draw(s.scroll()) });
    draw(scrollY);
    // ảnh tải xong làm bài dài thêm: giữ nguyên chỗ đang đọc
    let q; const ro = new ResizeObserver(() => { clearTimeout(q); q = setTimeout(() => { const y = scrollY; let i = seg.findIndex(s => y < s.next); if (i < 0) i = seg.length - 1; const a = seg[i], off = Math.min(y, a.go) - a.read, tr = a.next > a.go ? Math.max(0, y - a.go) / (a.next - a.go) : 0; measure(); const b = seg[i], ny = tr ? b.go + tr * (b.next - b.go) : b.read + Math.min(off, b.over + b.hold); lenis?.resize(); if (Math.abs(ny - y) > 2) lenis ? lenis.scrollTo(ny, { immediate: true, force: true }) : scrollTo(0, ny); ScrollTrigger.refresh(); draw(scrollY); }, 120); });
    parts.forEach(p => ro.observe(p.inner));
    return () => { ro.disconnect(); clearTimeout(q); st.kill(); horizontal = false; root.classList.remove('hz'); scroller.style.height = ''; gsap.set([track, ...parts.flatMap(p => [p.inner, p.bg])], { clearProps: 'all' }); parts.forEach(p => { p.shade.style.removeProperty('--dim'); }); };
  });
  mm.add('(max-width:1023.98px)', () => { const st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: drawV, onRefresh: drawV }); drawV(); return () => st.kill(); });

  /* Vận tốc cuộn -> phi thuyền tăng tốc, nghiêng cánh */
  let py = scrollY; gsap.ticker.add(() => { const y = scrollY, d = (y - py) / innerHeight; py = y; vel += (clamp(-1, 1, d * 14) - vel) * .15; const s = horizontal && seg.find(s => y < s.next), fly = s ? y > s.go : false; Ship.set({ vel: vel * (horizontal ? (fly ? 1 : .22) : .5) }); });

  /* Điều hướng */
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const i = chs.findIndex(c => '#' + c.id === a.getAttribute('href')); if (i < 0) return; e.preventDefault(); goTo(i); try { history.replaceState(null, '', a.getAttribute('href')); } catch (x) {} });
  addEventListener('keydown', e => { if (!horizontal || e.altKey || e.metaKey || e.ctrlKey || e.target.closest('input,textarea,.gal,dialog')) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); goTo(clamp(0, 6, now + d)); } });
  // Tab tới phần tử ngoài khung nhìn: đưa bài tới đúng chỗ
  document.addEventListener('focusin', e => { if (!horizontal || !e.target.matches(':focus-visible')) return; const i = parts.findIndex(p => p.inner.contains(e.target)); if (i < 0) return; const top = e.target.getBoundingClientRect().top - parts[i].inner.getBoundingClientRect().top; const y = seg[i].read + clamp(0, seg[i].over, top - H * .35); const r = e.target.getBoundingClientRect(); if (r.top < 40 || r.bottom > H - 90 || r.left < 0 || r.left > W) lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); });
  $('[data-hint]').onclick = () => to(horizontal ? seg[0].read + seg[0].over : $('.brief').getBoundingClientRect().top + scrollY);
  const start = chs.findIndex(c => '#' + c.id === location.hash); if (start > 0) requestAnimationFrame(() => { const y = yOf(start); lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); });

  /* Đếm ngược */
  let busy = false; $('#go').onclick = async () => {
    if (busy) return; busy = true; const c = $('#count'), wait = ms => new Promise(r => setTimeout(r, ms));
    for (const s of calm ? [] : ['3', '2', '1', 'Khởi hành!']) { c.className = s.length > 1 ? 'word' : ''; c.textContent = s; Ship.set({ boost: { 3: .15, 2: .35, 1: .6 }[s] || 1 }); gsap.fromTo(c, { scale: 1.35, opacity: 0 }, { scale: 1, opacity: 1, duration: .28, ease: 'power3.out' }); await wait(s.length > 1 ? 620 : 720); }
    gsap.to(c, { scale: 1.5, opacity: 0, duration: .4, onComplete() { c.textContent = ''; } }); goTo(1); await wait(1500); Ship.set({ boost: 0 }); busy = false;
  };

  /* Gallery */
  $$('.gal').forEach(g => { const ul = $('ul', g), li = $$('li', g), n = $('.count', g), [a, b] = $$('header button', g); let i = 0;
    const show = () => { const end = ul.scrollLeft + ul.clientWidth >= ul.scrollWidth - 4; i = 0; li.forEach((e, k) => { if (e.offsetLeft - li[0].offsetLeft <= ul.scrollLeft + ul.clientWidth * .3) i = k; }); if (end && ul.scrollLeft > 0) i = li.length - 1; n.textContent = `${i + 1}/${li.length}`; a.disabled = ul.scrollLeft < 4; b.disabled = end; };
    const move = d => { const max = ul.scrollWidth - ul.clientWidth, off = k => Math.min(max, li[k].offsetLeft - li[0].offsetLeft); let k = clamp(0, li.length - 1, i + d); if (d < 0) while (k > 0 && off(k) >= ul.scrollLeft - 2) k--; ul.scrollTo({ left: off(k), behavior: calm ? 'auto' : 'smooth' }); };
    a.onclick = () => move(-1); b.onclick = () => move(1); ul.addEventListener('scroll', show, { passive: true }); ul.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); move(d); } }); new ResizeObserver(show).observe(ul); show(); });

  /* Xem ảnh chi tiết toàn màn hình: đi qua mọi ảnh trong bài bằng nút, phím mũi tên, con lăn hoặc vuốt */
  const box = $('#box'), pics = $$('.fig img'), bi = $('img', box), LG = /^#lg=lightgallery&slide=(\d+)$/; let at = 0, back = '', lock = 0;
  const setHash = h => { try { history.replaceState(null, '', h || location.pathname + location.search); } catch (e) {} };
  const view = (k, dir = 0) => {
    at = k; const im = pics[k], c = im.closest('figure').querySelector('figcaption'); bi.src = im.currentSrc || im.src; bi.alt = im.alt; $('.note', box).innerHTML = c ? c.innerHTML : '';
    $('.num', box).innerHTML = `<b>${k + 1}</b> / ${pics.length}`; $('[data-p]', box).disabled = !k; $('[data-n]', box).disabled = k === pics.length - 1; setHash('#lg=lightgallery&slide=' + k);
    if (dir && !calm) bi.animate([{ transform: `translateY(${dir * 40}vh)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
  };
  const step = d => { if (pics[at + d]) view(at + d, d); };
  const openBox = k => { back = LG.test(location.hash) ? '' : location.hash; view(k); box.showModal(); box.focus(); lenis?.stop(); };
  document.addEventListener('click', e => { const k = pics.indexOf(e.target); if (k >= 0) openBox(k); });
  box.addEventListener('close', () => { lenis?.start(); setHash(back); });
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { if (!e.target.closest('img,.note,.ctl')) box.close(); return; } if ('x' in b.dataset) box.close(); else if ('i' in b.dataset) b.setAttribute('aria-pressed', !box.classList.toggle('plain')); else step('n' in b.dataset ? 1 : -1); });
  box.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); step(d); } });
  box.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); const t = performance.now(); if (Math.abs(e.deltaY) > 8 && t > lock) { lock = t + 550; step(Math.sign(e.deltaY)); } }, { passive: false });
  let tx = NaN, ty = 0; box.addEventListener('touchstart', e => { const t = e.touches; [tx, ty] = t.length === 1 && !e.target.closest('.note') ? [t[0].clientX, t[0].clientY] : [NaN, 0]; }, { passive: true });
  box.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty, d = Math.abs(dx) > Math.abs(dy) ? dx : dy; if ((visualViewport?.scale ?? 1) < 1.05 && Math.abs(dx) >= 0 && Math.abs(d) > 50) step(d < 0 ? 1 : -1); });
  { const m = location.hash.match(LG); if (m && pics[m[1]]) openBox(+m[1]); }

  /* Bình chọn: lưu tại trình duyệt, phát sự kiện "poll:vote" để nối hệ thống bình chọn thật */
  $$('.poll').forEach(f => { const k = f.dataset.poll, out = $('.said', f), say = v => { const o = f.querySelector(`input[value="${v}"]`); if (!o) return; o.checked = true; out.textContent = 'Đã ghi nhận lựa chọn của bạn. Bạn có thể chọn lại.'; }; const v = store.get('poll:' + k); if (v) say(v); f.addEventListener('change', e => { store.set('poll:' + k, e.target.value); say(e.target.value); f.dispatchEvent(new CustomEvent('poll:vote', { bubbles: true, detail: { poll: k, option: +e.target.value } })); }); });

  /* Bán nguyệt ghế quốc hội */
  const DATA = { s: { name: 'Thượng viện', n: 100, d: [47, 56], maj: 51, rows: 5 }, h: { name: 'Hạ viện', n: 435, d: [215, 260], maj: 218, rows: 11 } }, blue = '#4d8dff', red = '#f04a45';
  const paint = {}; for (const [k, o] of Object.entries(DATA)) {
    const e = $(`[data-house=${k}]`), r0 = 90, r1 = 190, rs = Array.from({ length: o.rows }, (_, i) => r0 + (r1 - r0) * i / (o.rows - 1)), sum = rs.reduce((a, b) => a + b); let left = o.n; const seats = [];
    rs.forEach((r, i) => { const m = i === rs.length - 1 ? left : Math.round(o.n * r / sum); left -= m; for (let j = 0; j < m; j++) { const a = Math.PI * (1 - j / (m - 1)); seats.push([a, 200 + r * Math.cos(a), 198 - r * Math.sin(a)]); } }); seats.sort((a, b) => b[0] - a[0]);
    e.innerHTML = `<h4>${o.name}</h4><svg viewBox="0 0 400 212" aria-hidden="true">${seats.map(([, x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k === 's' ? 8.4 : 3.9}" style="transition-delay:${calm ? 0 : Math.round(i / o.n * 500)}ms"/>`).join('')}<path d="M200 0v96" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 4"/></svg><div class="score"><div class="d"><b></b><span>Dân chủ</span></div><p class="maj">Đa số: ${o.maj} ghế</p><div class="r"><b></b><span>Cộng hòa</span></div></div>`;
    const cs = $$('circle', e), [bd, br] = $$('b', e), cur = { d: o.d[0] }; const txt = () => { const d = Math.round(cur.d); bd.textContent = d; br.textContent = o.n - d; };
    paint[k] = (t, quick) => { cs.forEach((c, i) => { c.style.fill = i < o.d[t] ? blue : red; }); gsap.to(cur, { d: o.d[t], duration: quick || calm ? 0 : 1, onUpdate: txt, onComplete: txt }); };
  }
  const bs = $$('.seg button'), show = (t, q) => { bs.forEach((b, i) => b.setAttribute('aria-pressed', i === t)); for (const k in paint) paint[k](t, q); }; show(0, true); let touched = false; bs.forEach((b, i) => { b.onclick = () => { touched = true; show(i); }; });
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); setTimeout(() => touched || show(1), 900); } }, { threshold: .6 }); io.observe($('.houses'));

  /* Đồ họa cầu Crimea: khung tự báo chiều cao; bản một tệp giải nén khi sắp tới */
  const gr = $$('.graphic iframe'); addEventListener('message', e => { const f = gr.find(f => f.contentWindow === e.source), h = e.data?.graphicHeight; if (f && h > 50 && h < 3000) f.style.height = h + 'px'; });
  const gio = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; gio.unobserve(e.target); const d = e.target.dataset.doc; if (d) e.target.srcdoc = new TextDecoder().decode(Uint8Array.from(atob(d), c => c.charCodeAt(0))); }), { rootMargin: '100% 100%' }); gr.forEach(f => gio.observe(f));

  /* YouTube: chỉ tải khi bấm */
  $('[data-yt]').onclick = e => { const b = e.currentTarget, f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`; f.title = 'Video YouTube'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin'; b.replaceWith(f); };

  /* Bình luận mô phỏng */
  const list = $('#clist'), all = store.get('cmt', []), put = c => { const l = document.createElement('li'), b = document.createElement('b'); b.textContent = c.name || 'Độc giả'; l.append(b, c.text); list.prepend(l); }; all.forEach(put);
  $('#cmt').onsubmit = e => { e.preventDefault(); const f = e.target, c = { name: f.elements.name.value.trim(), text: f.elements.text.value.trim() }; if (!c.text) return; all.push(c); store.set('cmt', all); put(c); f.elements.text.value = ''; };

  document.fonts?.ready.then(() => { if (horizontal) { measure(); ScrollTrigger.refresh(); } });
})();
