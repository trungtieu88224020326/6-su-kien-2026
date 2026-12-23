// Phi thuyền 3D (mô hình ở ship-model.js): nhìn theo con trỏ, nghiêng cánh và quay đầu theo cuộn trang,
// kèm vệt sáng từ các ống phụt. app.js gọi Ship.set({...}) mỗi khi vị trí cuộn đổi.
const Ship = (() => {
  const cv = document.getElementById('gl'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const S = { hero: 1, ch: 0, vel: 0, boost: 0, dir: 1, acc: '#fff', wide: true, jump: false, top: 0 };
  const fallback = () => { cv.remove(); const d = document.createElement('div'); d.className = 'shipsvg'; d.innerHTML = `<img src="${SHIP_IMG}" alt="">`; document.body.append(d); return { set() {}, tick() {} }; };
  if (!window.THREE) return fallback();
  let gl; try { gl = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch (e) { return fallback(); }
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 200); cam.position.z = 20;
  const { lerp, clamp, damp: D } = THREE.MathUtils;

  // Ánh sáng, bóng đổ và môi trường phản chiếu
  if (THREE.ColorManagement) { THREE.ColorManagement.legacyMode = false; THREE.ColorManagement.enabled = true; }
  gl.outputEncoding = THREE.sRGBEncoding; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = .92; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  { const env = new THREE.Scene(); env.background = new THREE.Color('#262c38'); const pane = (c, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    pane('#ffffff', 3.2, 0, 9, 3, 12, 5); pane('#ffd9bf', 1.8, 9, 1, 6, 4, 8); pane('#9dbcff', 2, -9, 0, 3, 4, 9); pane('#ffffff', .7, 0, -2, 10, 14, 3); const pm = new THREE.PMREMGenerator(gl); sc.environment = pm.fromScene(env, .03).texture; }
  const sun = new THREE.DirectionalLight('#fff', 1.5), rim = new THREE.PointLight('#fff', 1.1, 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sc.add(sun, sun.target, rim);
  const model = buildShip(), SW = 6.2, ship = new THREE.Group(), craft = model.group; ship.rotation.order = 'ZXY'; ship.add(craft); sc.add(ship);

  // Vệt sáng: dải mềm nối các vị trí vừa đi qua của ống phụt
  const jets = model.jets;
  const blend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };
  const N = 36, ribs = jets.map(() => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(N * 6), q = new Float32Array(N * 4), ix = []; for (let i = 0; i < N; i++) { q.set([i / (N - 1), -1, i / (N - 1), 1], i * 4); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...blend, uniforms: { k: { value: 1 } }, vertexShader: 'attribute vec2 q;varying vec2 Q;void main(){Q=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 Q;void main(){float e=1.-Q.y*Q.y,f=pow(1.-Q.x,1.7)*smoothstep(0.,.03,Q.x);float core=pow(e,7.)*pow(1.-Q.x,2.5);vec3 c=mix(vec3(.25,.56,1.),vec3(.9,.97,1.),core);float a=(e*e*.42+core*.6)*f*k;gl_FragColor=vec4(c*a,a*.55);}' }));
    m.frustumCulled = false; m.renderOrder = 2; sc.add(m); return { m, p, hist: [] };
  });
  const glows = jets.map(({ at, r }) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...blend, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 u;void main(){float d=length(u),a=pow(max(1.-d,0.),2.4)*k;vec3 c=mix(vec3(.2,.5,1.),vec3(.92,.98,1.),smoothstep(.55,0.,d));gl_FragColor=vec4(c*a,a*.5);}' })); m.position.copy(at); m.renderOrder = 3; m.scale.setScalar(r * 5.4); sc.add(m); return m; });

  let W, H, vh, vw, foot = 62; const size = () => { foot = document.getElementById('tl')?.offsetHeight || 62; W = innerWidth; H = innerHeight; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); vh = 2 * Math.tan(14 * Math.PI / 180) * 20; vw = vh * W / H; ribs.forEach(r => { r.hist.length = 0; }); };
  size(); addEventListener('resize', size);
  const mouse = { x: 0, y: 0 }; addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mouse.x = e.clientX / W * 2 - 1; mouse.y = 1 - e.clientY / H * 2; } });
  // Tư thế ở trang mở mỗi chương: x, y (tỉ lệ màn hình), cỡ, hướng mũi, độ thấy mặt trên, nghiêng cánh
  const pose = [[.27, .19, 1.3, -.62, .5, 0], [.37, .31, .8, -.5, .42, -.08], [.28, .12, 1, -.6, .42, .1], [.27, .2, 1, -.7, .55, -.12], [.4, .31, .66, -.45, .42, .1], [.27, .2, 1, -.62, .5, -.15], [.27, .27, .85, -.55, .45, .1]];
  const c = { x: .9, y: .1, s: .3, ry: 0, rx: 0, rz: 0, mx: 0, my: 0, v: 0, b: 0, face: 0, g: 0, room: 200, out: false, gone: false, enter: false, push: 0 }, tint = new THREE.Color(), dir = new THREE.Vector3(), pt = new THREE.Vector3();
  // Cảnh đáp ở phần kết: bay vụt khỏi khung hình, vòng lại từ bên trái, hạ càng, chạm đường băng rồi lăn tới khi dừng
  const gals = [...document.querySelectorAll('.xl')], strip = document.querySelector('.strip'), LD = { on: false, t: 0, x0: 0, y0: 0 }, OUT = .9, IN = 3.6, TD = .6, SLOPE = Math.atan(Math.tan(.42) * Math.sin(.26));
  const flat = (w, h, frag) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...blend, depthTest: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 u;void main(){float a=pow(max(1.-length(u),0.),1.5)*k;' + frag + '}' })); m.visible = false; m.scale.set(w, h, 1); sc.add(m); return m; };
  const shade = flat(1, 1, 'gl_FragColor=vec4(0.,0.,0.,a);'); shade.renderOrder = -2; shade.material.depthTest = true;
  const dust = Array.from({ length: 18 }, () => { const m = flat(1, 1, 'gl_FragColor=vec4(vec3(.72,.76,.86)*a,a);'); m.renderOrder = 4; return m; });
  const landX = q => lerp(-.78, 0, 1 - (1 - q) ** 2.3);
  let last = 0, run = 0;
  const frame = now => {
    const t = now / 1000, dt = Math.min(.05, Math.max(.001, t - last)); last = t;
    const i = clamp(S.ch, 0, 5.999), a = pose[i | 0], b = pose[(i | 0) + 1], P = a.map((k, j) => lerp(k, b[j], i % 1)), w = S.wide, n = S.ch | 0, f = S.ch - n, h = f ? Math.max(n ? 0 : S.hero, THREE.MathUtils.smoothstep(f, 0, .5)) : n ? 0 : S.hero;
    const unit = w ? Math.min(vw * .062, vh * .115) : Math.min(vw * .105, vh * .062), px1 = H / vh;
    // đang đọc: thu nhỏ về lề phải (máy tính) hoặc thanh tên chương (điện thoại)
    // khối rộng 1100px (slide ảnh, đồ họa) đi ngang tầm tàu: tàu thu vào phần lề còn trống để không che nội dung
    const one = px1 * unit * .55 * SW, side = Math.max(.085, 112 / W), low = H - foot - 14 - one * .42 * .24; // low: cao độ bay khi đang đọc, ngay trên dòng thời gian
    const wall = w ? gals.map(g => g.getBoundingClientRect()).find(r => r.left > 0 && r.right < W && r.top < low + 170 && r.bottom > low - 170) : null; if (wall) c.room = W - wall.right; c.g = D(c.g, wall ? 1 - h : 0, 7, dt);
    const rx = w ? .5 - lerp(side, Math.min(side, c.room * .48 / W), c.g) : .5 - 46 / W, ry = w ? .5 - low / H : .5 - (28 + S.top) / H, rs = w ? lerp(.42, Math.min(.42, (c.room - 22) / one), c.g) : 62 / one, hx = w ? P[0] : 0, top = !w && [1, 4].includes(Math.round(S.ch)), hy = w ? P[1] : top ? .41 : .29, hs = w ? P[2] : top ? .8 : 1.25;
    const box = strip && S.ch > 5.4 ? strip.getBoundingClientRect() : null;
    if (!LD.on && box && box.bottom < H - 24) Object.assign(LD, { on: true, t: calm ? 99 : c.gone ? OUT : 0, x0: c.x, y0: c.y }); else if (LD.on && (!box || box.top > H * .95)) { c.out = c.gone = c.enter = false; LD.on = false; ribs.forEach(r => { r.hist.length = 0; }); }
    const lands = LD.on, v = calm || lands ? 0 : S.vel; c.v = D(c.v, v, 6, dt); c.b = D(c.b, S.boost, 4, dt); const sp = Math.min(1, Math.abs(c.v) + c.b), k = calm ? 60 : 5;
    // Chuyển chương: tàu bay vụt khỏi khung hình theo chiều cuộn, nhường ảnh mở chương; đọc tiếp thì bay vào từ phía đối diện
    const away = !lands && S.ch > 0 && (f ? f > .5 : S.hero > .3) || S.jump && c.out && S.ch > .5, tx = lerp(rx, hx, h), edge = .52 + .7 * SW * unit * c.s * .55 / vw;
    if (away) { if (!c.out) { c.out = true; c.enter = false; c.push = .25; } c.push += dt * 2.6; c.x += (S.dir < 0 ? -1 : 1) * c.push * dt; if (calm || Math.abs(c.x) > edge) c.gone = true; }
    else {
      if (c.out) { c.out = false; if (c.gone) { c.gone = false; c.enter = true; c.x = calm ? tx : S.dir < 0 ? edge : -edge; c.y = lerp(ry, hy, h); c.s = lerp(rs, hs, h); ribs.forEach(r => { r.hist.length = 0; }); } }
      c.x = D(c.x, tx, c.enter ? 2.6 : k, dt); if (Math.abs(c.x - tx) < .02) c.enter = false;
    }
    if (lands) c.gone = false;
    c.y = D(c.y, lerp(ry, hy, h), k, dt); c.s = D(c.s, lerp(rs, hs, h), k, dt); c.ry = D(c.ry, P[3], 4, dt); c.rx = D(c.rx, P[4], 4, dt); c.rz = D(c.rz, P[5], 4, dt); c.face = D(c.face, S.dir < 0 ? 1 : 0, 5, dt); // giữ hướng bay gần nhất, không tự quay đầu khi ngừng cuộn
    c.mx = D(c.mx, calm || !w ? 0 : clamp(mouse.x - c.x * 2, -1.4, 1.4), 5, dt); c.my = D(c.my, calm || !w ? 0 : clamp(mouse.y - c.y * 2, -1.4, 1.4), 5, dt);
    const UP = .10, look = c.mx * .3, h0 = clamp(c.ry - look, -.7, .1), h1 = clamp(-c.ry - look, -.1, .6), lean = h => Math.atan(Math.tan(h) * Math.sin(c.rx - c.my * .4)), rise = UP - lean(h0); // UP: góc chếch mũi lên so với phương ngang (radian); h0, h1: hướng mũi khi bay tới và khi bay ngược
    let tilt = lerp(rise, -UP - lean(h1), c.face), air = 1, fire = 1, gear = 0, ground = 0, q = 0; const len = Math.min(w ? W * .26 : W * .48, 380);
    if (lands) {
      const old = LD.t; LD.t += dt; const e = clamp(LD.t / OUT, 0, 1), px = len / (px1 * SW) / (unit * .55); q = clamp((LD.t - OUT) / IN, 0, 1); ground = (.5 - (box.top + box.height * .5) / H) * vh; c.mx = c.my = 0; c.face = 0; tilt = rise;
      if (LD.t < OUT) { c.x = lerp(LD.x0, .95, e ** 2.4); c.y = LD.y0 + .16 * e ** 2; }
      else {
        if (old < OUT) ribs.forEach(r => { r.hist.length = 0; });
        const down = 1 - clamp(q / TD, 0, 1), sm = (a, b) => THREE.MathUtils.smoothstep(q, a, b); air = down; fire = 1 - sm(.2, TD); gear = sm(.12, .42);
        c.s = px; c.ry = -.42; c.rx = .26; c.rz = 0; c.x = landX(q); c.y = (ground + .8 * Math.cos(.26) * unit * px * .55) / vh + (w ? .42 : .3) * down ** 1.7;
        tilt = SLOPE + lerp(.2, 0, sm(TD, TD + .2)) * (q < TD ? sm(0, .15) * .5 + .5 : 1); // ngóc mũi khi tiếp đất, rồi hạ mũi
      }
    }
    // đường băng đã vào khung hình: phi thuyền không bao giờ xuống thấp hơn mặt đường, kể cả khi người đọc cuộn vọt tới
    if (box && box.top < H) { const size = unit * c.s * .55, air = !lands || LD.t < OUT, road = (.5 - (box.top + box.height * (air ? 0 : .5)) / H) * vh; c.y = Math.max(c.y, (road + (air ? .42 * SW : .8 * Math.cos(.26)) * size) / vh); }
    model.gear(gear);
    const bob = calm ? 0 : air * Math.sin(t * 1.15) * .011, shake = c.b * .008 * Math.sin(t * 55), size = unit * c.s * .55;
    ship.position.set((c.x + (c.mx * .012 + (sp - Math.abs(c.b) * .3) * .03 * Math.sign(c.v || 1)) * (1 - c.g)) * vw, (c.y + bob + c.my * .012 + shake) * vh, 0);
    ship.scale.setScalar(size);
    // ship: ngẩng để thấy mặt trên và nhìn theo con trỏ; craft: hướng mũi, quay đầu khi cuộn ngược, nghiêng cánh khi bay
    const part = i % 1, bank = Math.sin(part * Math.PI) * .75;
    ship.rotation.set(c.rx - c.my * .4 + (calm ? 0 : air * Math.sin(t * .8) * .04), 0, tilt + c.my * .06 * (1 - 2 * c.face) + (calm ? 0 : air * Math.sin(t * .9) * .015) - c.v * .06);
    craft.rotation.set(c.rz + bank + c.v * .35 + c.mx * .16, lands ? c.ry : lerp(h0, Math.PI + h1, c.face), 0, 'YXZ'); ship.updateMatrixWorld(true);
    sun.position.set(ship.position.x + 5 * size, ship.position.y + 10 * size, 8 * size); sun.target.position.copy(ship.position); sun.target.updateMatrixWorld(); { const q = 4.6 * size, s = sun.shadow.camera; s.left = s.bottom = -q; s.right = s.top = q; s.near = .1; s.far = 26 * size; s.updateProjectionMatrix(); }
    // bóng đổ trên đường băng và bụi khi bánh chạm đất
    const run2 = lands && LD.t > OUT; shade.visible = run2; if (run2) { shade.position.set(c.x * vw - .1 * size, ground + .12 * size, -4 * size); shade.scale.set(SW * size * (1.15 + air * .5), size * (1.1 + air * .5), 1); shade.material.uniforms.k.value = .85 * (1 - air * .85); }
    dust.forEach((m, j) => { const f = j / dust.length, a = (LD.t - OUT - TD * IN - f * .5) / 1.5, on = run2 && !calm && a > 0 && a < 1; m.visible = on; if (on) { m.position.set(landX(TD + f * .5 / IN) * vw - (.6 + a * (.6 + f)) * size, ground + (.05 + a * .55 * (.4 + (j * 7 % 5) / 5)) * size, 1); m.scale.setScalar(size * (.35 + a * 1.5)); m.material.uniforms.k.value = .5 * (1 - a) ** 1.4; } });
    rim.position.set(ship.position.x - 5 * size, ship.position.y - 3 * size, 5 * size); rim.color.lerp(tint.set(S.acc), .08);
    // hướng phụt ngược trục thân tàu, tính theo không gian ba chiều
    dir.set(-1, 0, 0).transformDirection(craft.matrixWorld); const L = SW * size; run += dt * L * (1.15 + sp * 9);
    const fl = calm ? 1 : 1 + Math.sin(t * 31) * .05 + Math.sin(t * 17) * .04, dl = Math.hypot(dir.x, dir.y) || 1, nx = dir.y / dl, ny = -dir.x / dl;
    ribs.forEach((r, j) => {
      pt.copy(jets[j].at).applyMatrix4(craft.matrixWorld); glows[j].position.copy(pt).addScaledVector(dir, .05 * size); glows[j].scale.setScalar(jets[j].r * 5 * size); r.hist.unshift([pt.x, pt.y, run, t, pt.z]); while (r.hist.length > 2 && t - r.hist[r.hist.length - 1][3] > .62) r.hist.pop();
      const n = r.hist.length - 1; for (let q = 0; q < N; q++) {
        const f = q / (N - 1) * n, A = r.hist[f | 0], B = r.hist[Math.min(n, (f | 0) + 1)], m = f % 1, back = run - lerp(A[2], B[2], m), x = lerp(A[0], B[0], m) + dir.x * back, y = lerp(A[1], B[1], m) + dir.y * back, wd = jets[j].r * size * (1 - .72 * q / (N - 1)) * (1 + sp * .25), o = q * 6; let z;
        z = Math.min(lerp(A[4], B[4], m) + dir.z * back, 9); r.p[o] = x + nx * wd; r.p[o + 1] = y + ny * wd; r.p[o + 2] = z; r.p[o + 3] = x - nx * wd; r.p[o + 4] = y - ny * wd; r.p[o + 5] = z;
      }
      r.m.geometry.attributes.position.needsUpdate = true; r.m.material.uniforms.k.value = (.62 + sp * .38) * fl * fire; glows[j].material.uniforms.k.value = (.6 + sp * .4) * fl * fire;
    });
    ship.visible = !c.gone; ribs.forEach((r, j) => { r.m.visible = glows[j].visible = !c.gone; }); gl.render(sc, cam);
  };
    return { set(o) { Object.assign(S, o); }, tick() { if (!document.hidden) frame(performance.now()); } };
})();
