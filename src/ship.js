// Phi thuyền 3D (mô hình ở ship-model.js): nhìn theo con trỏ, nghiêng cánh và quay đầu theo cuộn trang,
// kèm vệt sáng từ các ống phụt. app.js gọi Ship.set({...}) mỗi khi vị trí cuộn đổi.
const Ship = (() => {
  const cv = document.getElementById('gl'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const S = { hero: 1, ch: 0, vel: 0, boost: 0, acc: '#fff', wide: true };
  document.querySelectorAll('.pilot').forEach(e => { e.innerHTML = `<img src="${SHIP_IMG}" alt="">`; });
  const fallback = () => { cv.remove(); const d = document.createElement('div'); d.className = 'shipsvg'; d.innerHTML = `<img src="${SHIP_IMG}" alt="">`; document.body.append(d); return { set() {}, state: S, step() {} }; };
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
  const model = buildShip(), SW = 6.2, ship = new THREE.Group(), craft = model.group; ship.rotation.order = 'XYZ'; ship.add(craft); sc.add(ship);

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

  let W, H, vh, vw; const size = () => { W = innerWidth; H = innerHeight; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); vh = 2 * Math.tan(14 * Math.PI / 180) * 20; vw = vh * W / H; ribs.forEach(r => { r.hist.length = 0; }); };
  size(); addEventListener('resize', size);
  const mouse = { x: 0, y: 0 }; addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mouse.x = e.clientX / W * 2 - 1; mouse.y = 1 - e.clientY / H * 2; } });
  // Tư thế ở trang mở mỗi chương: x, y (tỉ lệ màn hình), cỡ, hướng mũi, độ thấy mặt trên, nghiêng cánh
  const pose = [[.24, .17, 1.4, -.62, .5, 0], [.37, .31, .8, -.5, .42, -.08], [.28, .12, 1, -.6, .42, .1], [.27, .2, 1, -.7, .55, -.12], [.36, .36, .78, -.45, .42, .1], [.27, .2, 1, -.62, .5, -.15], [.27, .27, .85, -.55, .45, .1]];
  const c = { x: .9, y: .1, s: .3, ry: 0, rx: 0, rz: 0, mx: 0, my: 0, v: 0, b: 0, face: 0 }, tint = new THREE.Color(), dir = new THREE.Vector3(), pt = new THREE.Vector3();
  let last = 0, run = 0;
  const frame = now => {
    const t = now / 1000, dt = Math.min(.05, Math.max(.001, t - last)); last = t;
    const i = clamp(S.ch, 0, 5.999), a = pose[i | 0], b = pose[(i | 0) + 1], P = a.map((k, j) => lerp(k, b[j], i % 1)), h = S.hero, w = S.wide;
    const unit = w ? Math.min(vw * .062, vh * .115) : Math.min(vw * .105, vh * .062), px1 = H / vh;
    // đang đọc: thu nhỏ về lề phải (máy tính) hoặc thanh tên chương (điện thoại)
    const rx = w ? .5 - Math.max(.085, 112 / W) : .5 - 46 / W, ry = w ? -.2 : .5 - 28 / H, rs = w ? .42 : 62 / (px1 * unit * .55 * SW), hx = w ? P[0] : 0, top = !w && Math.round(S.ch) === 1, hy = w ? P[1] : top ? .41 : .29, hs = w ? P[2] : top ? .8 : 1.25;
    const v = calm ? 0 : S.vel; c.v = D(c.v, v, 6, dt); c.b = D(c.b, S.boost, 4, dt); const sp = Math.min(1, Math.abs(c.v) + c.b), k = calm ? 60 : 5;
    c.x = D(c.x, lerp(rx, hx, h), k, dt); c.y = D(c.y, lerp(ry, hy, h), k, dt); c.s = D(c.s, lerp(rs, hs, h), k, dt); c.ry = D(c.ry, P[3], 4, dt); c.rx = D(c.rx, P[4], 4, dt); c.rz = D(c.rz, P[5], 4, dt); c.face = D(c.face, v < -.12 ? 1 : 0, 6, dt);
    c.mx = D(c.mx, calm || !w ? 0 : clamp(mouse.x - c.x * 2, -1.4, 1.4), 5, dt); c.my = D(c.my, calm || !w ? 0 : clamp(mouse.y - c.y * 2, -1.4, 1.4), 5, dt);
    const bob = calm ? 0 : Math.sin(t * 1.15) * .011, shake = c.b * .008 * Math.sin(t * 55), size = unit * c.s * .55;
    ship.position.set((c.x + c.mx * .012 + (sp - Math.abs(c.b) * .3) * .03 * Math.sign(c.v || 1)) * vw, (c.y + bob + c.my * .012 + shake) * vh, 0);
    ship.scale.setScalar(size);
    // ship: ngẩng để thấy mặt trên và nhìn theo con trỏ; craft: hướng mũi, quay đầu khi cuộn ngược, nghiêng cánh khi bay
    const part = i % 1, bank = Math.sin(part * Math.PI) * .75;
    ship.rotation.set(c.rx - c.my * .4 + (calm ? 0 : Math.sin(t * .8) * .04), 0, c.my * .14 + (calm ? 0 : Math.sin(t * .9) * .015) - c.v * .06);
    craft.rotation.set(c.rz + bank + c.v * .35 + c.mx * .16, lerp(c.ry, Math.PI - c.ry, c.face) - c.mx * .5, 0, 'YXZ'); ship.updateMatrixWorld(true);
    sun.position.set(ship.position.x + 5 * size, ship.position.y + 10 * size, 8 * size); sun.target.position.copy(ship.position); sun.target.updateMatrixWorld(); { const q = 4.6 * size, s = sun.shadow.camera; s.left = s.bottom = -q; s.right = s.top = q; s.near = .1; s.far = 26 * size; s.updateProjectionMatrix(); }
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
      r.m.geometry.attributes.position.needsUpdate = true; r.m.material.uniforms.k.value = (.62 + sp * .38) * fl; glows[j].material.uniforms.k.value = (.6 + sp * .4) * fl;
    });
    gl.render(sc, cam);
  };
  let auto = true; const loop = n => { if (auto) requestAnimationFrame(loop); if (!document.hidden) frame(n); }; requestAnimationFrame(loop);
  return { set(o) { Object.assign(S, o); }, state: S, step(n) { auto = false; frame(n); } };
})();
