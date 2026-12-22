// Mô hình 3D phi thuyền, dựng hoàn toàn bằng mã theo kiểu dáng ảnh mẫu: thân trắng, sọc cam, hai động cơ lớn, ống phụt xanh.
// Trục: mũi +X, trên +Y, cánh phải +Z. Trả về { group, jets } với jets là vị trí các ống phụt.
function buildShip() {
  const G = new THREE.Group(), T = THREE, PI = Math.PI;
  const ORANGE = '#ee5a12', WHITE = '#e3e6ea', DARK = '#23262c';
  let sd = 11; const R = (a = 0, b = 1) => a + (b - a) * ((sd = sd * 16807 % 2147483647) / 2147483647);
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  // Vỏ trắng có đường ghép tấm, vết xước, ô kỹ thuật
  const skin = (x, w, h, n) => {
    x.fillStyle = WHITE; x.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const a = R(0, w), b = R(0, h), p = R(w * .04, w * .16), q = R(h * .05, h * .16); x.fillStyle = `rgba(${R() > .5 ? '150,160,175' : '255,255,255'},${R(.05, .2)})`; x.fillRect(a, b, p, q); x.strokeStyle = 'rgba(50,58,70,.6)'; x.lineWidth = 1.6; x.strokeRect(a, b, p, q); }
    for (let i = 0; i < n * 2; i++) { x.fillStyle = `rgba(40,46,56,${R(.25, .7)})`; x.fillRect(R(0, w), R(0, h), R(3, 16), R(2, 5)); }
    for (let i = 0; i < n * 5; i++) { x.fillStyle = `rgba(70,76,86,${R(.03, .1)})`; x.fillRect(R(0, w), R(0, h), R(20, 130), R(1, 3)); }
  };
  const std = (color, metalness, roughness, o) => new T.MeshStandardMaterial({ color, metalness, roughness, ...o });
  const white = std(WHITE, .15, .42), dark = std(DARK, .55, .45), tail = std('#474c55', .3, .5), black = std('#0d0f13', .4, .5), orange = std(ORANGE, .1, .45), steel = std('#9aa1ab', .85, .32), blue = std('#28508f', .8, .3, { side: T.DoubleSide }), glass = std('#070d14', .75, .07), hot = new T.MeshBasicMaterial({ color: '#cfe6ff' });
  const add = (g, m, p = G) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const box = (l, h, d, m, x, y, z, p = G) => { const o = add(new T.BoxGeometry(l, h, d), m, p); o.position.set(x, y, z); return o; };

  /* Thân: nối các mặt cắt siêu elip */
  const sec = [[-2.55, .36, .2, .2, .02], [-2.3, .5, .28, .26, .02], [-1.4, .62, .36, .32, .02], [-.4, .62, .4, .33, .02], [.5, .55, .4, .31, .01], [1.2, .45, .33, .27, -.01], [2, .33, .235, .21, -.04], [2.8, .2, .14, .14, -.08], [3.35, .09, .065, .07, -.11], [3.62, .012, .01, .01, -.125]];
  const at = x => { let i = sec.findIndex(s => s[0] >= x); if (i < 1) i = i < 0 ? sec.length - 1 : 1; const a = sec[i - 1], b = sec[i], f = T.MathUtils.clamp((x - a[0]) / (b[0] - a[0]), 0, 1), s = f * f * (3 - 2 * f) * .35 + f * .65; return a.map((v, k) => v + (b[k] - v) * s); };
  const NX = 120, NA = 56, x0 = sec[0][0], xL = 3.62 - x0, pos = [], uv = [], ix = [], sg = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  const rim = (x, a) => { const [, w, ht, hb, y] = at(x), c = Math.cos(a), s = Math.sin(a); return [x, y + sg(s, .82) * (s > 0 ? ht : hb), sg(c, .72) * w]; };
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NA; j++) { pos.push(...rim(x0 + xL * i / NX, j / NA * 2 * PI)); uv.push(i / NX, j / NA); if (i && j) { const k = i * (NA + 1) + j, l = k - NA - 1; ix.push(l - 1, k - 1, l, l, k - 1, k); } }
  const hull = new T.BufferGeometry(); hull.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); hull.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); hull.setIndex(ix); hull.computeVertexNormals();
  { const n = hull.attributes.normal; for (let i = 0; i <= NX; i++) { const a = i * (NA + 1), b = a + NA, v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
  const HW = 2048, HH = 1024, hullTex = tex(HW, HH, x => {
    skin(x, HW, HH, 90); const U = v => (v - x0) / xL * HW, V = a => (1 - a / (2 * PI)) * HH;
    const poly = (c, pts) => { for (const s of [1, -1]) for (const o of [0, HH, -HH]) { x.fillStyle = c; x.beginPath(); pts.forEach(([p, a], i) => { const q = s > 0 ? a : PI - a; x[i ? 'lineTo' : 'moveTo'](U(p), V(q) + o); }); x.fill(); } };
    poly(ORANGE, [[3.3, 1.2], [1.95, 1.02], [2.15, .72], [3.35, .62]]); poly(DARK, [[2.5, 1.05], [2.02, .98], [2.12, .86], [2.5, .92]]);
    poly(ORANGE, [[.55, .55], [-.55, .46], [-.4, .28], [.7, .36]]);
    poly(DARK, [[1.55, .32], [1.22, .36], [1.22, .04], [1.55, .06]]); poly(DARK, [[2.72, .3], [2.55, .3], [2.55, .12], [2.72, .14]]); poly(DARK, [[2.35, -.1], [1.5, -.12], [1.5, -.36], [2.3, -.3]]);
    poly(DARK, [[-.75, 1.2], [-1.75, 1.18], [-1.75, .86], [-.6, .92]]); poly('#4a4f58', [[-1.95, 1.4], [-2.3, 1.4], [-2.3, .8], [-1.95, .8]]);
  });
  add(hull, std('#fff', .15, .42, { map: hullTex, side: T.DoubleSide })); const cap = add(new T.CircleGeometry(1, 40), dark); cap.scale.set(.36, .2, 1); cap.rotation.y = -PI / 2; cap.position.set(-2.55, .02, 0);

  /* Buồng lái */
  const cg = new T.SphereGeometry(1, 48, 24, 0, 2 * PI, 0, PI / 2), can = add(cg, glass); can.scale.set(.86, .33, .29); can.position.set(1.28, .2, 0); can.rotation.z = -.1;
  const frame = (x, k) => { const f = add(new T.TorusGeometry(1, .035, 8, 40, PI), k ? white : dark); f.rotation.y = PI / 2; const s = Math.sqrt(1 - ((x - 1.28) / .86) ** 2); f.scale.set(.292 * s, .335 * s, 1); f.position.set(x, .2 - (x - 1.28) * .1, 0); };
  frame(1.62, 1); frame(1.02, 1); frame(.72, 0); const sill = add(new T.TorusGeometry(1, .04, 8, 64), dark); sill.rotation.x = PI / 2; sill.rotation.y = .1; sill.scale.set(.87, .3, 1); sill.position.set(1.28, .2, 0);
  const spine = add(new T.CapsuleGeometry(.13, 1.9, 8, 20), white); spine.rotation.z = PI / 2; spine.scale.z = 1.25; spine.position.set(-.55, .4, 0); box(.5, .05, .2, dark, -.2, .52, 0); box(.32, .05, .2, dark, -.95, .52, 0);

  /* Cánh */
  const wingPts = [[1.45, .38], [.35, 1.05], [-.62, 2.42], [-1.28, 2.5], [-1.5, 1.6], [-1.95, .4]];
  const wingTex = tex(1024, 1024, x => { const X = v => (v + 2.2) / 4 * 1024, Y = v => (1 - v / 3) * 1024; skin(x, 1024, 1024, 60); const P = (c, a) => { x.fillStyle = c; x.beginPath(); a.forEach(([p, q], i) => x[i ? 'lineTo' : 'moveTo'](X(p), Y(q))); x.fill(); };
    P(ORANGE, [[.02, 1.5], [-.1, 1.68], [-1.36, 2.0], [-1.42, 1.78]]); P(DARK, [[-.05, 1.0], [-.15, 1.14], [-.85, 1.14], [-.85, 1.0]]); P(DARK, [[.75, .62], [.62, .72], [.28, .72], [.4, .6]]); P('#565c66', [[-1.95, .4], [-1.72, .4], [-1.32, 1.6], [-1.55, 1.6]]); P(ORANGE, [[1.2, .5], [1.05, .62], [.2, .56], [.3, .46]]); }); wingTex.repeat.set(1 / 4, 1 / 3); wingTex.offset.set(2.2 / 4, 0);
  const plate = (pts, d, m, b = .035) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 }); g.translate(0, 0, -d / 2); return new T.Mesh(g, m); };
  const wm = std('#fff', .15, .42, { map: wingTex }), side = s => { const g = new T.Group(); g.scale.z = s; G.add(g); return g; }, jets = [];
  const nacTex = tex(1024, 512, (x, w, h) => { skin(x, w, h, 40); x.fillStyle = ORANGE; x.fillRect(0, h * .2, w, h * .1); for (const u of [.06, .3, .56, .8]) { x.fillStyle = DARK; x.fillRect(w * u, h * .42, w * .055, h * .34); x.fillStyle = '#6a717c'; for (let i = 0; i < 6; i++) x.fillRect(w * u + 4, h * (.44 + i * .052), w * .055 - 8, h * .016); x.fillStyle = DARK; x.fillRect(w * (u + .1), h * .8, w * .03, h * .08); x.fillRect(w * (u + .145), h * .8, w * .03, h * .08); } });
  for (const s of [1, -1]) {
    const g = side(s), w = plate(wingPts, .07, wm); w.rotation.x = PI / 2 + .07; w.position.y = -.02; w.castShadow = w.receiveShadow = true; g.add(w);
    // đầu cánh gập xuống
    const tip = plate([[.36, 0], [.02, -.3], [-.72, -.36], [-.62, 0]], .06, tail, .025); tip.position.set(-.76, -.16, 2.5); tip.rotation.x = -.5; tip.castShadow = true; g.add(tip); const ts = plate([[.2, -.05], [.0, -.2], [-.5, -.22], [-.44, -.09]], .13, orange, .01); ts.position.copy(tip.position); ts.rotation.copy(tip.rotation); g.add(ts);
    // động cơ lớn
    const n = new T.Group(); n.position.set(-1.1, .16, 1.02); g.add(n); const lathe = (p, m) => { const q = new T.LatheGeometry(p.map(a => new T.Vector2(...a)), 56); q.rotateZ(-PI / 2); return add(q, m, n); };
    lathe([[.41, -.98], [.44, -.9], [.455, -.4], [.45, .2], [.42, .62], [.385, .8]], std('#fff', .15, .4, { map: nacTex }));
    lathe([[.28, .55], [.33, .8], [.355, 1.16], [.39, 1.2], [.415, 1.14], [.415, .78], [.38, .74]], black); lathe([[0, .72], [.1, .7], [.31, .62]], steel); const hub = add(new T.ConeGeometry(.12, .34, 24), steel, n); hub.rotation.z = -PI / 2; hub.position.x = .86;
    for (let i = 0; i < 14; i++) { const b = add(new T.BoxGeometry(.3, .03, .035), dark, n), a = i / 14 * 2 * PI; b.position.set(.97, Math.cos(a) * .415, Math.sin(a) * .415); b.rotation.x = a; }
    for (const [x, r, m] of [[-1.02, .4, black], [-1.12, .39, black], [-1.22, .375, black], [-1.33, .35, steel]]) { const o = add(new T.TorusGeometry(r, .042, 12, 56), m, n); o.rotation.y = PI / 2; o.position.x = x; } lathe([[.33, -1.4], [.38, -.96]], dark);
    lathe([[.27, -1.92], [.3, -1.9], [.335, -1.62], [.33, -1.34]], blue); lathe([[.27, -1.92], [.22, -1.55], [.16, -1.42]], blue); const core = add(new T.CircleGeometry(.2, 32), hot, n); core.rotation.y = -PI / 2; core.position.x = -1.5; core.castShadow = false; jets.push({ at: new T.Vector3(-1.1 - 1.86, .16, s * 1.02), r: .25 });
    box(1.5, .16, .55, white, -1.05, .06, .62, g); box(.7, .07, .3, dark, -1.0, .17, .56, g);
    // cánh đuôi
    const f = new T.Group(); f.position.set(-1.55, .52, 1.0); f.rotation.x = .42; g.add(f); const a = plate([[.72, 0], [-.35, .92], [-1.05, 1.0], [-.78, 0]], .05, tail, .025), b = plate([[-.02, .5], [-.2, .66], [-1.0, .82], [-.95, .62]], .115, orange, .008), c = plate([[.72, 0], [.5, .19], [-.83, .19], [-.78, 0]], .08, white, .012); for (const m of [a, b, c]) { m.castShadow = m.receiveShadow = true; f.add(m); }
    // cụm phụt nhỏ giữa thân
    const e = add(new T.CylinderGeometry(.13, .15, .3, 32, 1, true), blue, g); e.rotation.z = -PI / 2; e.position.set(-2.68, .04, .19); const ec = add(new T.CircleGeometry(.1, 24), hot, g); ec.rotation.y = -PI / 2; ec.position.set(-2.66, .04, .19); ec.castShadow = false; jets.push({ at: new T.Vector3(-2.82, .04, s * .19), r: .1 });
    box(.42, .14, .16, dark, -2.4, -.05, .5, g); box(.3, .1, .1, steel, -2.62, -.05, .5, g);
    // pháo và ăng ten
    const gun = add(new T.CylinderGeometry(.022, .03, .9, 12), dark, g); gun.rotation.z = PI / 2; gun.position.set(.72, -.12, 1.0); box(.4, .08, .1, white, .3, -.1, 1.0, g);
  }
  return { group: G, jets };
}
