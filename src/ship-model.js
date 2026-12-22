// Mô hình 3D tàu con thoi, dựng hoàn toàn bằng mã theo ảnh mẫu: thân trắng, bụng và mũi đen, mép cánh xám,
// cánh đuôi đứng, ba động cơ chính, hai cụm động cơ phụ, cụm phụt điều hướng ở mũi.
// Trục: mũi +X, trên +Y, cánh phải +Z. Trả về { group, jets, gear }: jets là vị trí các ống phụt, gear(0..1) thu và thả càng đáp.
function buildShip() {
  const T = THREE, G = new T.Group(), PI = Math.PI, clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp;
  const WHITE = '#eceeed', BLACK = '#1b1d21', GREY = '#7d868f', LINE = 'rgba(70,78,88,.42)';
  let sd = 11; const R = (a = 0, b = 1) => a + (b - a) * ((sd = sd * 16807 % 2147483647) / 2147483647);
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  const std = (color, metalness, roughness, o) => new T.MeshStandardMaterial({ color, metalness, roughness, ...o });
  const white = std(WHITE, .02, .55), black = std(BLACK, .1, .62), grey = std(GREY, .15, .5), bell = std('#33363c', .65, .42, { side: T.DoubleSide }), glass = std('#1c2530', .5, .12), hot = new T.MeshBasicMaterial({ color: '#cfe6ff' });
  const add = (g, m, p = G) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  // Lớp gạch chịu nhiệt: lưới mảnh và vài ô ngả màu
  const tiles = (x, w, h, step, n) => {
    x.fillStyle = WHITE; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(90,98,108,.13)'; x.lineWidth = 1;
    for (let a = step; a < w; a += step) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a, h); x.stroke(); } for (let b = step; b < h; b += step) { x.beginPath(); x.moveTo(0, b); x.lineTo(w, b); x.stroke(); }
    for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${R() > .5 ? '128,136,146' : '255,255,255'},${R(.04, .16)})`; x.fillRect((R(0, w) / step | 0) * step, (R(0, h) / step | 0) * step, step * (1 + R(0, 4) | 0), step * (1 + R(0, 2) | 0)); }
  };

  /* Thân: nối các mặt cắt [x, nửa bề rộng, cao trên, cao dưới, trục y] */
  const sec = [[-2.06, .47, .47, .4, 0], [-1.7, .47, .5, .42, 0], [-1, .46, .52, .42, 0], [1.3, .46, .52, .42, 0], [1.72, .455, .53, .42, 0], [1.95, .445, .5, .42, 0], [2.15, .425, .4, .41, 0], [2.36, .39, .27, .4, 0], [2.6, .335, .2, .375, -.01], [2.84, .28, .17, .325, -.04], [3.04, .215, .15, .25, -.09], [3.18, .15, .112, .165, -.13], [3.25, .08, .064, .085, -.15], [3.268, .004, .004, .004, -.152]];
  const at = x => { let i = sec.findIndex(s => s[0] >= x); if (i < 1) i = i < 0 ? sec.length - 1 : 1; const q = k => sec[clamp(k, 0, sec.length - 1)], a = q(i - 1), b = q(i), p = q(i - 2), n = q(i + 1), d = b[0] - a[0], f = clamp((x - a[0]) / d, 0, 1);
    // nội suy đơn điệu để mũi và khoang lái cong mượt
    return a.map((v, k) => { if (!k) return x; const m = (b[k] - v) / d, l = a === p ? m : (v - p[k]) / (a[0] - p[0]), r = b === n ? m : (n[k] - b[k]) / (n[0] - b[0]), t = (u, w) => u * w <= 0 ? 0 : 2 * u * w / (u + w), ta = t(l, m), tb = t(m, r), f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * v + (f3 - 2 * f2 + f) * d * ta + (3 * f2 - 2 * f3) * b[k] + (f3 - f2) * d * tb; }); };
  const pw = (v, e) => Math.sign(v) * Math.abs(v) ** e, exps = s => s > 0 ? [.92, .8] : [.5, .5];
  const skin = (x, a, out = 0) => { const [, w, ht, hb, y] = at(x), c = Math.cos(a), s = Math.sin(a), [es, ec] = exps(s); return [x, y + pw(s, es) * ((s > 0 ? ht : hb) + out), pw(c, ec) * (w + out)]; };
  const angOf = (x, y) => { const [, , ht, hb, y0] = at(x), d = y - y0; return d >= 0 ? Math.asin(clamp(d / ht, 0, 1) ** (1 / .92)) : -Math.asin(clamp(-d / hb, 0, 1) ** 2); };
  const x0 = sec[0][0], xL = 3.268 - x0, NX = 170, NA = 72, pos = [], uv = [], ix = [];
  for (let i = 0; i <= NX; i++) { const u = i / NX < .6 ? i / NX : 1 - (1 - i / NX) ** 1.35 * .4 / .4 ** 1.35, x = x0 + xL * u; for (let j = 0; j <= NA; j++) { pos.push(...skin(x, j / NA * 2 * PI - PI / 2)); uv.push(u, j / NA); if (i && j) { const k = i * (NA + 1) + j, l = k - NA - 1; ix.push(l - 1, k - 1, l, l, k - 1, k); } } }
  const hull = new T.BufferGeometry(); hull.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); hull.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); hull.setIndex(ix); hull.computeVertexNormals();
  const HW = 4096, HH = 1024, map = tex(HW, HH, x => {
    tiles(x, HW, HH, 16, 900);
    const U = v => (v - x0) / xL * HW, V = a => (1 - (a + PI / 2) / (2 * PI)) * HH;
    // đa giác theo (x, y) của mặt bên, tự lặp cho cả hai bên thân
    const path = (pts, close = true) => { for (const s of [1, -1]) { x.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (!close && i === pts.length - 1) return; for (let k = 0; k <= 14; k++) { const X = lerp(p[0], q[0], k / 14), a = angOf(X, lerp(p[1], q[1], k / 14)); x[i || k ? 'lineTo' : 'moveTo'](U(X), V(s > 0 ? a : PI - a)); } }); if (close) x.fill(); else x.stroke(); } };
    const line = (pts, w = 2.5, c = LINE) => { x.strokeStyle = c; x.lineWidth = w; path(pts, false); };
    // cửa khoang hàng và đường ghép
    for (const X of [-1.02, -.44, .14, .72, 1.3]) line([[X, .12], [X, .54]], 3, 'rgba(60,68,78,.5)'); line([[-1.02, .12], [1.3, .12]], 3, 'rgba(60,68,78,.55)'); line([[-1.02, .5399], [1.3, .5399]], 2.5);
    for (const X of [-1.5, 1.62]) line([[X, -.2], [X, .54]]); line([[-2, -.12], [-1.1, -.12]]); line([[1.3, -.1], [2.1, -.1]]);
    for (const [a, b, w, h] of [[.55, -.04, .2, .13], [.95, -.02, .16, .12], [-1.45, .06, .2, .16], [-1.8, .1, .14, .14], [1.42, -.06, .15, .2]]) line([[a, b], [a + w, b], [a + w, b + h], [a, b + h], [a, b]], 2, 'rgba(70,78,88,.38)');
    x.fillStyle = '#25282d'; for (let i = 0; i < 9; i++) { const X = -.95 + i * .27; path([[X, .1], [X + .065, .1], [X + .065, .145], [X, .145]]); if (i % 2) path([[X - .1, -.03], [X - .03, -.03], [X - .03, -.008], [X - .1, -.008]]); }
    // bụng đen, dải đen ở sườn trước và mũi
    x.fillStyle = BLACK; for (const o of [[HH, V(-.62)], [0, V(PI + .62)]]) x.fillRect(0, Math.min(...o), HW, Math.abs(o[1] - o[0]));
    path([[.9, -.42], [.9, -.4], [1.3, -.37], [1.3, -.34], [1.55, -.34], [1.55, -.29], [1.76, -.29], [1.76, -.22], [1.88, -.22], [1.88, -.05], [1.93, -.05], [1.93, .02], [2.17, .02], [2.17, -.05], [2.24, -.05], [2.24, -.12], [2.5, -.12], [2.62, -.1], [2.7, .02], [2.76, .16], [3.268, .1], [3.268, -.3], [2.6, -.42]]);
    { const a = U(2.76), g = U(3.13); x.fillStyle = BLACK; x.fillRect(a, 0, HW - a, HH); x.fillStyle = '#868e96'; x.fillRect(g, 0, HW - g, HH); x.fillStyle = '#4a5058'; x.fillRect(g - 5, 0, 7, HH); }
    path([[-2.06, -.42], [-2.06, -.14], [-1.86, -.2], [-1.62, -.33], [-1.5, -.42]]);
    // lưới gạch trên vùng đen
    x.strokeStyle = 'rgba(150,160,172,.13)'; x.lineWidth = 1; for (let a = U(1.3); a < U(3.12); a += 18) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a, HH); x.stroke(); } 
    // cửa tròn bên sườn (viền đen, nền trắng) và cụm phụt điều hướng ở mũi
    const dot = (X, Y, r, c) => { x.fillStyle = c; path(Array.from({ length: 14 }, (_, i) => [X + r * Math.cos(i / 7 * PI), Y + r * Math.sin(i / 7 * PI)])); };
    x.fillStyle = WHITE; path([[1.95, -.16], [1.95, -.05], [2, -.05], [2, -.015], [2.11, -.015], [2.11, -.05], [2.16, -.05], [2.16, -.16], [2.11, -.16], [2.11, -.195], [2, -.195], [2, -.16]]);
    dot(2.055, -.105, .047, '#0e1013'); dot(2.055, -.105, .022, '#3b4149'); x.fillStyle = '#b9a75a'; path([[2.09, -.06], [2.13, -.03], [2.14, -.045], [2.1, -.075]]); path([[1.72, -.13], [1.76, -.13], [1.76, -.09], [1.72, -.09]]); x.fillStyle = '#25282d'; path([[1.8, -.15], [1.835, -.15], [1.835, -.07], [1.8, -.07]]);
    for (const [X, Y] of [[2.7, -.05], [2.775, -.06], [2.7, -.13], [2.775, -.14]]) { dot(X, Y, .034, '#4b525b'); dot(X, Y, .026, '#050607'); }
    // ống phụt trên mũi: hai hàng bầu dục đối xứng qua sống mũi
    const oval = (X, a, rx, ra, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(U(X), V(a), rx / xL * HW, ra / (2 * PI) * HH, 0, 0, 2 * PI); x.fill(); };
    x.fillStyle = BLACK; x.fillRect(U(2.6), V(PI / 2 + .5), .085 / xL * HW, 1 / (2 * PI) * HH);
    for (const k of [-1, 0, 1]) { oval(2.642, PI / 2 + k * .3, .026, .1, '#4b525b'); oval(2.642, PI / 2 + k * .3, .019, .075, '#050607'); oval(2.87, PI / 2 + k * .42, .05, .15, '#4b525b'); oval(2.87, PI / 2 + k * .42, .04, .12, '#050607'); }
    dot(2.46, .04, .03, '#8b939c'); dot(2.46, .04, .02, '#cfd4d8'); dot(2.52, -.03, .026, '#8b939c'); dot(2.52, -.03, .017, '#d9dcdf');
    // vết sờn trên gạch đen
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(190,198,206,${R(.03, .13)})`; x.fillRect(U(R(2.3, 3.1)), R(0, 1) > .5 ? R(V(-.05), HH) : R(0, V(PI + .05)), R(3, 22), R(1, 4)); }
    // cửa kính khoang lái: ba tấm mỗi bên và hai cửa nhỏ trên nóc
    const pane = pts => { for (const s of [1, -1]) for (const [c, k] of [['#17191d', 1.2], ['#46525f', .92]]) { const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length; x.fillStyle = c; x.beginPath(); pts.forEach(([p, a], i) => { const X = cx + (p - cx) * k, A = cy + (a - cy) * k, q = s > 0 ? A : PI - A; x[i ? 'lineTo' : 'moveTo'](U(X), V(q)); }); x.fill(); } };
    pane([[2.17, 1.52], [2.37, 1.51], [2.34, 1.12], [2.155, 1.2]]); pane([[2.145, 1.12], [2.325, 1.02], [2.25, .66], [2.1, .8]]); pane([[2.075, .73], [2.22, .57], [2.12, .36], [1.98, .5]]); pane([[1.8, 1.48], [1.9, 1.48], [1.9, 1.24], [1.8, 1.24]]);
  });
  add(hull, std('#fff', .03, .52, { map })); { const s = new T.Shape(); for (let i = 0; i < 48; i++) { const p = skin(x0, i / 24 * PI); s[i ? 'lineTo' : 'moveTo'](-p[2], p[1]); } const c = add(new T.ShapeGeometry(s), std('#2a2d32', .2, .6)); c.rotation.y = -PI / 2; c.position.x = x0; }

  /* Mặt cánh: nối các biên dạng [sải, mép trước, mép sau, dày]; put đổi (x, độ dày, sải) sang tọa độ thật */
  const foil = (st, put, up, down, bx) => { const NC = 26, NS = 44; for (const face of [1, -1]) { const p = [], u = [], d = [], [xa, xb, sa, sb] = bx;
      for (let i = 0; i <= NS; i++) { const S = st[0][0] + (st.at(-1)[0] - st[0][0]) * i / NS; let k = st.findIndex(e => e[0] >= S - 1e-6); if (k < 1) k = 1; const f = (S - st[k - 1][0]) / (st[k][0] - st[k - 1][0]), [, le, te, th] = st[k - 1].map((v, q) => lerp(v, st[k][q], f));
        for (let j = 0; j <= NC; j++) { const c = (j / NC) ** 1.7, t = th * 2.6 * Math.sqrt(c) * (1 - c) + .004, X = lerp(le, te, c); p.push(...put(X, face * t, S)); u.push((X - xa) / (xb - xa), (S - sa) / (sb - sa)); if (i && j) { const a = i * (NC + 1) + j, b = a - NC - 1; d.push(b - 1, a - 1, b, b, a - 1, a); } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(d); g.computeVertexNormals();
      add(g, face > 0 ? up : down); } };
  // vẽ vân cánh theo tọa độ (x, sải)
  const paint = (w, h, [xa, xb, sa, sb], fn) => tex(w, h, x => { tiles(x, w, h, 14, 260); const P = ([a, b]) => [(a - xa) / (xb - xa) * w, (1 - (b - sa) / (sb - sa)) * h], k = w / (xb - xa); fn((pts, c, lw) => { x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...P(p))); if (lw) { x.strokeStyle = c; x.lineWidth = lw * k; x.lineJoin = 'round'; x.stroke(); } else { x.fillStyle = c; x.fill(); } }); });
  const two = (c, o) => { const m = std(c, .03, .55, { side: T.DoubleSide, ...o }); return m; };
  const wing = [[.36, 1.62, -1.86, .05], [.52, 1.02, -1.85, .055], [.7, .34, -1.83, .055], [.82, -.02, -1.82, .052], [.95, -.24, -1.8, .048], [1.5, -.8, -1.72, .034], [1.98, -1.27, -1.65, .02], [2.06, -1.4, -1.63, .012]], wb = [-1.95, 1.7, .3, 2.1];
  const le = wing.map(s => [s[1], s[0]]), wingMap = paint(1536, 768, wb, d => {
    d([[-1.42, .5], [-1.36, 2.02]], 'rgba(40,46,54,.75)', .014); d([[-1.6, .5], [-1.5, 2.02]], 'rgba(70,78,88,.5)', .008); d([[-1.42, 1.24], [-1.9, 1.24]], '#2a2d32', .018); for (const z of [.7, 1, 1.5, 1.8]) d([[-1.4, z], [-1.62, z]], 'rgba(40,46,54,.6)', .012);
    d([[-1.88, .3], [-1.83, .95], [-1.63, 2.1]], BLACK, .05); d([[-.7, .5], [-.7, 1.32]], LINE, .007); d([[-.2, .5], [-.2, .9]], LINE, .007);
    d(le, BLACK, .15); d(le.slice(3), GREY, .24); for (let i = 0; i < 20; i++) { const z = .86 + i * .062, x = z < .95 ? lerp(-.02, -.24, (z - .82) / .13) : -.24 - (z - .95) * 1; d([[x + .02, z], [x - .13, z - .1]], 'rgba(30,34,40,.5)', .008); } });
  const wtop = two('#fff', { map: wingMap }), wbot = two(BLACK); for (const s of [1, -1]) foil(wing, (x, t, z) => [x, -.315 + (t > 0 ? t : t * .8) + (z - .4) * .035, z * s], wtop, wbot, wb);

  /* Cánh đuôi đứng */
  const fin = [[.4, -.86, -2.02, .06], [.62, -1.06, -2.08, .055], [1.2, -1.58, -2.34, .04], [1.72, -2.05, -2.57, .026], [1.8, -2.17, -2.6, .012]], fb = [-2.7, -.8, .35, 1.85];
  const finMap = paint(1024, 1024, fb, d => { d(fin.map(s => [s[1], s[0]]), BLACK, .11); d([[-2.62, 1.8], [-2.05, 1.8]], BLACK, .05); d(fin.map(s => [s[2], s[0]]), BLACK, .05); d([[-1.72, .62], [-2.22, 1.7], [-2.6, 1.7]], BLACK, .04); d([[-1.72, .62], [-2.1, .62]], BLACK, .04); d([[-1.95, 1.15], [-2.35, 1.15]], LINE, .01); });
  const fm = two('#fff', { map: finMap }); foil(fin, (x, t, y) => [x, y, t], fm, fm, fb);

  /* Động cơ */
  const jets = [], lathe = (pts, m, seg = 40) => { const o = add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg), m); o.rotation.z = PI / 2; return o; };
  const nozzle = (x, y, z, r, l, tilt) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.z = tilt; G.add(g); const e = lathe([[r * .42, 0], [r * .62, l * .22], [r * .82, l * .55], [r * .96, l * .85], [r, l]], bell); g.add(e); for (let i = 1; i < 6; i++) { const f = i / 5.2, q = add(new T.TorusGeometry(r * (.55 + .47 * f ** .7), r * .035, 8, 40), bell, g); q.rotation.y = PI / 2; q.position.x = -l * f; } const h = add(new T.CircleGeometry(r * .62, 28), hot, g); h.rotation.y = -PI / 2; h.position.x = -l * .45; h.castShadow = false; g.updateMatrix(); jets.push({ at: new T.Vector3(-l * 1.02, 0, 0).applyMatrix4(g.matrix), r }); };
  nozzle(-2.04, .3, 0, .17, .44, -.12); nozzle(-2.04, -.06, .235, .17, .42, -.04); nozzle(-2.04, -.06, -.235, .17, .42, -.04);
  for (const s of [1, -1]) {
    // cụm động cơ phụ hai bên gốc đuôi
    const pod = new T.SphereGeometry(1, 40, 28), P = pod.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), k = x < 0 ? .78 + .22 * Math.sqrt(1 - x * x) : 1, y = P.getY(i), z = P.getZ(i), q = Math.hypot(y, z) || 1, r = x < 0 ? Math.min(1, Math.sqrt(1 - Math.min(1, x * x) ** 4)) * lerp(1, .86, -x) : q; P.setXYZ(i, x, y / q * r, z / q * r); } pod.computeVertexNormals();
    const o = add(pod, white); o.scale.set(.66, .235, .225); o.position.set(-1.6, .4, s * .3); o.rotation.z = -.05;
    const b = add(new T.TorusGeometry(.222, .017, 8, 40), black); b.rotation.y = PI / 2; b.position.set(-1.4, .4, s * .3);
    const e = add(new T.CylinderGeometry(.075, .085, .2, 28), white); e.rotation.z = PI / 2; e.position.set(-2.2, .3, s * .42); for (let i = 0; i < 3; i++) { const q = add(new T.CylinderGeometry(.018, .018, .012, 14), black); q.rotation.x = PI / 2; q.position.set(-2.14 - i * .055, .3, s * .502); }
    nozzle(-2.2, .46, s * .3, .085, .2, -.1); jets.pop();
    // cụm nối ở sườn đuôi
    const c = add(new T.BoxGeometry(.2, .16, .02), std('#c9cdd0', .1, .6)); c.position.set(-1.86, .02, s * .475); for (let i = 0; i < 6; i++) { const q = add(new T.CylinderGeometry(.013, .013, .03, 10), black); q.rotation.x = PI / 2; q.position.set(-1.92 + i % 3 * .06, .055 - (i / 3 | 0) * .07, s * .48); }
  }
  // cánh tà bụng phía sau
  const flap = add(new T.BoxGeometry(.44, .05, .84), black); flap.position.set(-2.2, -.385, 0); flap.rotation.z = -.06;
  /* Càng đáp: một càng mũi, hai càng chính, mỗi càng hai bánh và cửa khoang */
  const tyre = std('#141518', .1, .8), legs = [[2.3, -.4, 0, .1], [-.62, -.35, .62, .13], [-.62, -.35, -.62, .13]].map(([x, y, z, r]) => {
    const g = new T.Group(); g.position.set(x, y, z); G.add(g); const h = -.8 - y; // đáy bánh ở y = -.8
    const leg = add(new T.CylinderGeometry(.028, .028, -h - r, 14), grey, g); leg.position.y = (h + r) / 2;
    for (const s of [1, -1]) { const w = add(new T.CylinderGeometry(r, r, .06, 28), tyre, g); w.rotation.x = PI / 2; w.position.set(0, h + r, s * .065); const hub = add(new T.CylinderGeometry(r * .5, r * .5, .066, 20), grey, g); hub.rotation.x = PI / 2; hub.position.copy(w.position); const d = add(new T.BoxGeometry(.4, .2, .015), black, g); d.position.set(-.04, -.1, s * .15); }
    return g; });
  const gear = k => legs.forEach(g => { g.visible = k > .01; g.scale.setScalar(Math.max(k, .01)); }); gear(0);
  return { group: G, jets, gear };
}
