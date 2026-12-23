/* Связка свотчей. Навести — свотч выходит вперёд, соседи расступаются; нажать — выбрать цвет (data-color у .body-stub), справа проявляется нужный корпус.
   Единица сцены = 100 px макета. */
const CDN = ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js', 'https://unpkg.com/three@0.170.0/build/three.module.min.js'];

const box = document.querySelector('.keys'), canvas = box.querySelector('canvas');
const stub = document.querySelector('.body-stub'), label = box.querySelector('.keys-name');
const buttons = [...box.querySelectorAll('.keys-list button')];
const nameOf = id => buttons.find(b => b.dataset.color === id).textContent;
let chosen = 'pink', hovered = null, focused = null, wake = () => {};

const bodyShots = [...stub.querySelectorAll('img')];
const show = id => {
  const next = bodyShots.find(i => i.dataset.color === id), now = bodyShots.find(i => i.classList.contains('now'));
  if (next === now) return;
  bodyShots.forEach(i => { i.classList.remove('was', 'now', 'wave'); i.setAttribute('aria-hidden', i !== next); });
  if (now) { now.classList.add('was'); void next.offsetWidth; next.classList.add('wave'); }
  next.classList.add('now');
};
const pick = id => {
  chosen = id; stub.dataset.color = id; show(id);
  buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.color === id));
  tell(); wake();
};
const tell = () => { label.textContent = nameOf(hovered || focused || chosen); };
buttons.forEach(b => {
  b.addEventListener('click', () => pick(b.dataset.color));
  b.addEventListener('focus', () => { focused = b.matches(':focus-visible') ? b.dataset.color : null; tell(); wake(); });
  b.addEventListener('blur', () => { focused = null; tell(); wake(); });
});
pick(chosen);

const load = async () => { for (const u of CDN) { try { return await import(u); } catch (e) { /* следующий адрес */ } } throw new Error('3D-библиотека не загрузилась'); };

const start = async () => {
  const T = await load();

  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.VSMShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(20, 275 / 514, 0.1, 60);
  camera.position.set(0, 0, 14.6);

  // студия для отражений: светлая комната, белые софтбоксы, чёрные флаги — без них хром на светлом не читается
  const studio = new T.Scene();
  const card = (color, power, w, h, x, y, z) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  studio.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: 0x8f9194, side: T.BackSide })));
  card('#ffffff', 9, 5, 9, -8, 4, 7); card('#ffffff', 5, 2, 12, 9, 1, 5); card('#ffffff', 7, 12, 3, 0, 10, 2); card('#ffffff', 2.5, 7, 4, 1, -9, 5);
  card('#ffffff', 3.4, 3.4, 9, -4.6, 2.2, 11); card('#ffffff', 1.7, 7, 2.2, 2.5, 3.4, 11.5);
  card('#060606', 1, 2.2, 14, 4.6, 0, 10); card('#0a0a0a', 1, 12, 1.6, 0, -4.4, 11); card('#0a0a0a', 1, 1.2, 9, -1.7, 1, 12);
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(studio, 0.015).texture;

  const sun = new T.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-1.5, 3, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512); sun.shadow.radius = 7; sun.shadow.blurSamples = 10; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 4.2, bottom: -4.2, near: 1, far: 14 });
  scene.add(sun);
  // непрозрачный фон цвета панели: без него прозрачному розовому нечего пропускать
  const back = new T.Mesh(new T.PlaneGeometry(12, 12), new T.MeshBasicMaterial({ color: getComputedStyle(box).backgroundColor, toneMapped: false }));
  back.position.z = -0.52; scene.add(back);
  const wall = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShadowMaterial({ opacity: 0.16 }));
  wall.position.z = -0.5; wall.receiveShadow = true; scene.add(wall);

  const phys = o => new T.MeshPhysicalMaterial(o);
  const chrome = phys({ color: 0xe9ebee, metalness: 1, roughness: 0.07 });
  const satin = phys({ color: 0xb9bcc0, metalness: 1, roughness: 0.3 });
  const mesh = (g, m, parent) => { const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; parent.add(x); return x; };

  // многоугольник со скруглёнными углами
  const rounded = (pts, r) => {
    const s = new T.Shape(), n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], q = Array.isArray(r) ? r[i] : r;
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const A = [p[0] + (a[0] - p[0]) / la * q, p[1] + (a[1] - p[1]) / la * q], B = [p[0] + (b[0] - p[0]) / lb * q, p[1] + (b[1] - p[1]) / lb * q];
      i ? s.lineTo(...A) : s.moveTo(...A);
      s.quadraticCurveTo(...p, ...B);
    });
    s.closePath(); return s;
  };
  const rect = (w, top, bottom, r) => rounded([[-w / 2, top], [w / 2, top], [w / 2, bottom], [-w / 2, bottom]], r);
  const solid = (shape, depth, bevel) => {
    const g = new T.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 40 });
    g.translate(0, 0, -(depth - bevel * 2) / 2); return g;
  };

  // грань чуть «подушкой»: на идеально плоской отражение всюду одинаковое и пластик мёртвый
  const pillow = (g, kx, ky, cy) => {
    const p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) if (Math.abs(n.getZ(i)) > 0.98) { v.set(p.getX(i) * kx, (p.getY(i) - cy) * ky, Math.sign(n.getZ(i))).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    return g;
  };

  const chain = new T.Group(); chain.position.y = 1.16; scene.add(chain);

  // карабин
  const hook = new T.Group(); hook.position.y = 1.42; chain.add(hook);
  const loop = [];
  for (let i = 0; i <= 6; i++) loop.push(new T.Vector3(-0.235, i * 0.085, 0));
  for (let i = 1; i < 24; i++) { const a = Math.PI - i / 24 * Math.PI; loop.push(new T.Vector3(Math.cos(a) * 0.235, 0.51 + Math.sin(a) * 0.235, 0)); }
  for (let i = 6; i >= 0; i--) loop.push(new T.Vector3(0.235, i * 0.085, 0));
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(loop), 120, 0.058, 20), chrome, hook);
  mesh(pillow(solid(rect(0.74, 0.04, -0.24, 0.045), 0.24, 0.025), 0.5, 0.8, -0.1), satin, hook);
  mesh(new T.TorusGeometry(0.052, 0.011, 12, 32), chrome, hook).position.set(-0.24, -0.1, 0.123);
  mesh(solid(rect(0.27, -0.22, -0.36, 0.03), 0.15, 0.02), chrome, hook);
  const ring = mesh(new T.TorusGeometry(0.235, 0.034, 20, 72), chrome, chain); ring.position.y = 0.86;

  const oval = (w, h) => { const s = new T.Shape(); for (let i = 0; i <= 80; i++) { const a = Math.PI / 2 - i / 80 * Math.PI * 2, c = Math.cos(a), n = Math.sin(a); const x = Math.sign(c) * Math.abs(c) ** 0.86 * w / 2, y = Math.sign(n) * Math.abs(n) ** 0.86 * h / 2 - h / 2; i ? s.lineTo(x, y) : s.moveTo(x, y); } return s; };
  // жук: холодный изумруд, на скосах к свету уходит в жёлто-коричневый; отлив ползёт, когда свотч поворачивается
  const beetle = phys({ color: 0x00594b, metalness: 0.8, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05 });
  beetle.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float sheen = smoothstep(0.12, 0.62, dot(normal.xy, vec2(0.62, -0.78)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.2, 0.03), sheen * 0.9);`);
  };
  const SWATCHES = [
    { id: 'pink', lean: -0.42, wire: 0.3, hole: 0.15, depth: 0.06, dome: [0.32, 0.2], shape: rounded([[0, 0.12], [0.68, -1.24], [-0.68, -1.24]], [0.2, 0.16, 0.16]),
      mat: phys({ color: 0xeb93ff, toneMapped: false, roughness: 0.08, transmission: 0.82, thickness: 0.12, ior: 1.45, clearcoat: 1, clearcoatRoughness: 0.05 }) },
    { id: 'chocolate', lean: -0.13, wire: 0.34, hole: 0.15, depth: 0.12, dome: [0.32, 0.1], shape: rect(0.62, 0, -2.95, 0.3),
      mat: phys({ color: 0x190502, roughness: 0.32, specularIntensity: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.1, envMapIntensity: 0.6 }) },
    { id: 'steel', lean: 0.14, wire: 0.32, hole: 0.13, depth: 0.075, dome: [0.32, 0.11], shape: rect(0.5, 0, -3.3, 0.07),
      mat: phys({ color: 0xd9dcdf, metalness: 1, roughness: 0.16 }) },
    { id: 'beetle', lean: 0.46, wire: 0.26, hole: 0.16, depth: 0.15, dome: [0.95, 0.7], shape: oval(0.96, 1.36), mat: beetle },
  ];
  const keys = SWATCHES.map((s, i) => {
    const pivot = new T.Group(); pivot.position.set((i - 1.5) * 0.045, 0.64, 0); chain.add(pivot);
    const L = s.wire, pts = [];
    for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 2; pts.push(new T.Vector3(Math.sin(a) * 0.055, -L / 2 + 0.02 + Math.cos(a) * (L / 2 + 0.05), Math.sin(a) * 0.1)); }
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 80, 0.011, 8), chrome, pivot);
    const plate = new T.Group(); plate.position.y = -L + s.hole; pivot.add(plate);
    const hole = new T.Path(); hole.absarc(0, -s.hole, 0.05, 0, Math.PI * 2, true); s.shape.holes.push(hole);
    const body = mesh(pillow(solid(s.shape, s.depth, 0.022), ...s.dome, (s.shape.getPoint(0.5).y) / 2), s.mat, plate); body.userData.id = s.id;
    return { ...s, pivot, plate, body, a: s.lean * 1.6, va: 0, y: 0, vy: 0, z: 0, i };
  });
  const bodies = keys.map(k => k.body);

  const ray = new T.Raycaster(), spot = new T.Vector2();
  let over = false, push = 0, look = 0, turn = 0, tilt = 0, lookY = 0, clock = 0, before = 0, frame = 0, seen = false, frames = 0;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const aim = e => {
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2;
    if (over) push += (x - spot.x) * 1.6;
    spot.set(x, y); look = x; lookY = y; over = true; wake();
  };
  const probe = () => {
    if (!over) return null;
    ray.setFromCamera(spot, camera);
    const hit = ray.intersectObjects(bodies, false)[0];
    return hit ? hit.object.userData.id : null;
  };
  canvas.addEventListener('pointermove', aim);
  canvas.addEventListener('pointerleave', () => { over = false; look = lookY = 0; hovered = null; tell(); canvas.style.cursor = ''; });
  canvas.addEventListener('click', e => {
    aim(e); const id = probe(); if (!id) return;
    pick(id); const k = keys.find(q => q.id === id); k.va += k.lean < 0 ? -1.6 : 1.6; k.vy += 5;
    if (e.pointerType && e.pointerType !== 'mouse') { over = false; look = lookY = 0; }   // палец убрали, связка успокаивается
  });

  const step = dt => {
    clock += dt;
    turn += (look * 0.42 - turn) * Math.min(1, dt * 4); tilt += (-lookY * 0.07 - tilt) * Math.min(1, dt * 4);
    const front = hovered || focused, f = keys.findIndex(k => k.id === front);
    for (const k of keys) {
      const part = f < 0 || k.i === f ? 0 : Math.sign(k.i - f) * (k.i % 3 ? 0.13 : 0.05) / Math.abs(k.i - f);
      const rest = k.lean + part + Math.sin(clock * 0.7 + k.i * 1.3) * 0.012;
      k.va += ((rest - k.a) * 34 - k.va * 3.2 + push * (9 + k.i * 1.5)) * dt; k.a += k.va * dt;
      const twist = k.lean * -0.35 + Math.sin(clock * 0.5 + k.i * 2) * 0.05;
      k.vy += ((twist - k.y) * 26 - k.vy * 3.4 + push * 12) * dt; k.y += k.vy * dt;
      const depth = k.id === front ? 0.62 : k.id === chosen ? 0.4 : 0.27 - k.i * 0.14;
      k.z += (depth - k.z) * Math.min(1, dt * 7);
    }
    push *= Math.exp(-dt * 9);
  };
  const render = () => {
    chain.rotation.set(tilt, turn, 0); ring.rotation.y = 0.5 + turn * 0.6;
    for (const k of keys) { k.pivot.rotation.z = k.a; k.plate.rotation.y = k.y; k.pivot.position.z = k.z; }
    renderer.render(scene, camera);
  };
  const tick = now => {
    frame = seen ? requestAnimationFrame(tick) : 0;
    const dt = Math.min(0.04, (now - before) / 1000 || 0); before = now;
    const id = probe();
    if (id !== hovered) { hovered = id; tell(); canvas.style.cursor = id ? 'pointer' : ''; }
    if (!still) { step(dt / 2); step(dt / 2); } else { for (const k of keys) { k.a = k.lean; k.y = 0; k.z = k.id === chosen ? 0.4 : 0.27 - k.i * 0.14; } }
    render(); frames++;
  };
  const fit = () => { camera.aspect = canvas.clientWidth / canvas.clientHeight; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); render(); };
  addEventListener('resize', fit);
  fit(); box.classList.add('ready');
  if (new URLSearchParams(location.search).has('check')) window.keysCheck = { keys, camera, T, canvas, renderer, render, state: () => ({ hovered, chosen, frames }) };
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen && !frame) { before = performance.now(); frame = requestAnimationFrame(tick); }
  }).observe(box);
};

// 3D грузим заранее, за пару экранов до блока
new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return;
  io.disconnect(); start().catch(err => console.warn('Связка показана списком:', err.message));
}, { rootMargin: '200% 0px' }).observe(box);
