/* Lease on Life — open-world engine + game state */
(() => {
'use strict';
const KIT = window.OPEN_WORLD_KIT, D = window.LOL_DATA;
if (!KIT || !D || !window.THREE) { document.body.innerHTML = '<p style="color:#fff;padding:40px;font-family:sans-serif">Assets or Three.js failed to load. Serve this folder over http and check your connection.</p>'; return; }
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const assetBySlug = new Map(KIT.assets.map(a => [a.slug, a]));
const prebuildBySlug = new Map(KIT.prebuilds.map(p => [p.slug, p]));
const SAVE_KEY = 'lease-on-life-save-v1';

/* =================== STATE =================== */
const state = {
  chapter: 0,               // 0 = not started
  money: 6000, stress: 20, community: 30,
  completed: [],            // encounter ids
  insights: [],             // insight ids
  journal: [],              // {title, choice, note, effects}
  chapterReflections: { ch1: [], ch2: [], final: [] },
  buildPlacements: [], buildDone: false, buildSubmitted: null,
};
function save() { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
function load() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.chapter) { Object.assign(state, s); return true; } } catch {}
  return false;
}

/* =================== HUD =================== */
function toast(msg, ms=2600) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.add('hidden'), ms); }
function fmtMoney(v) { return (v < 0 ? '-' : '') + '$' + Math.abs(Math.round(v)).toLocaleString(); }
function updateHUD() {
  $('#m-money').textContent = fmtMoney(state.money);
  $('#m-stress').textContent = state.stress;
  $('#m-community').textContent = state.community;
  $('#bar-money').style.width = Math.max(3, Math.min(100, (state.money + 4000) / 24000 * 100)) + '%';
  $('#bar-stress').style.width = Math.min(100, state.stress) + '%';
  $('#bar-community').style.width = Math.min(100, state.community) + '%';
  $('#insight-count').textContent = state.insights.length;
  $('#chapter-chip').textContent = state.chapter === 1 ? 'Ch. 1 — Sophomore Year' : 'Ch. 2 — After Graduation';
}
function applyEffects(fx) {
  state.money += fx.money || 0;
  state.stress = Math.max(0, Math.min(100, state.stress + (fx.stress || 0)));
  state.community = Math.max(0, Math.min(100, state.community + (fx.community || 0)));
  updateHUD(); save();
}
function setObjective(txt) { $('#objective-text').textContent = txt; }
function chapterEncounters(ch) { return D.ENCOUNTERS.filter(e => e.chapter === ch); }
function remaining(ch) { return chapterEncounters(ch).filter(e => !state.completed.includes(e.id)); }

/* =================== 3D WORLD =================== */
let renderer, scene, camera, worldRoot, buildRoot, beaconRoot, player;
let theta = 0.9, phi = 0.52, camDist = 11;
const keys = {}, clock = new THREE.Clock();
const materialCache = new Map();
let palette = 'city-day';

function material(k) {
  const key = palette + '|' + k;
  if (materialCache.has(key)) return materialCache.get(key);
  const v = KIT.palettes[palette]?.[k] || KIT.palettes['city-day']?.[k] || '#888888';
  const m = new THREE.MeshStandardMaterial({
    color: v, roughness: k.includes('glass') ? .25 : .85,
    metalness: (k.includes('metal') || k === 'steel') ? .3 : .02,
    transparent: k.includes('glass'), opacity: k.includes('glass') ? .85 : 1,
    emissive: ['neon','window_lit','flame','ember','screen'].includes(k) ? v : '#000000',
    emissiveIntensity: k === 'neon' ? 1.4 : ((k === 'window_lit' || k === 'screen') ? .55 : 0),
  });
  materialCache.set(key, m); return m;
}
function geometry(p) {
  const q = p.params;
  switch (p.kind) {
    case 'box': return new THREE.BoxGeometry(...(q.params_size || q.size));
    case 'cylinder': return new THREE.CylinderGeometry(q.radius, q.radius, q.height, q.segments || 12);
    case 'cone': return new THREE.ConeGeometry(q.radius, q.height, q.segments || 8);
    case 'sphere': return new THREE.IcosahedronGeometry(q.radius, q.subdivisions || 1);
    case 'torus': return new THREE.TorusGeometry(q.major, q.minor, q.minor_segments || 6, q.major_segments || 16);
    case 'wedge': {
      let [x,y,z] = q.params_size || q.size,
        v = new Float32Array([-x/2,-y/2,-z/2, x/2,-y/2,-z/2, x/2,-y/2,z/2, -x/2,-y/2,z/2, -x/2,y/2,-z/2, x/2,y/2,-z/2]),
        g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(v,3));
      g.setIndex([0,1,2,0,2,3,0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0]);
      g.computeVertexNormals(); return g;
    }
  }
}
function buildAsset(slug, id) {
  const a = assetBySlug.get(slug); if (!a) return null;
  const g = new THREE.Group(); g.userData.instanceId = id;
  a.primitives.forEach(p => {
    const m = new THREE.Mesh(geometry(p), material(p.material));
    m.position.fromArray(p.position); m.rotation.set(...p.rotation);
    m.scale.fromArray(p.scale || [1,1,1]);
    m.castShadow = m.receiveShadow = true;
    if (id != null) m.userData.instanceId = id;
    g.add(m);
  });
  return g;
}
function placePrebuild(slug, offset, rotY=0) {
  const pb = prebuildBySlug.get(slug); if (!pb) return;
  const holder = new THREE.Group();
  holder.position.fromArray(offset); holder.rotation.y = rotY;
  (pb.placements || []).forEach(pl => {
    const g = buildAsset(pl.asset); if (!g) return;
    g.position.fromArray(pl.position || [0,0,0]);
    if (pl.rotation) g.rotation.y = Array.isArray(pl.rotation) ? pl.rotation[1] : pl.rotation;
    if (pl.scale) g.scale.setScalar(Array.isArray(pl.scale) ? pl.scale[0] : pl.scale);
    holder.add(g);
  });
  worldRoot.add(holder);
}
function buildWorld() {
  [...D.WORLD.campus, ...D.WORLD.town].forEach(d => placePrebuild(d.prebuild, d.at, d.rot || 0));
  D.WORLD.extras.forEach(([slug, pos, rot, sc]) => {
    const g = buildAsset(slug); if (!g) return;
    g.position.fromArray(pos); g.rotation.y = rot || 0; g.scale.setScalar(sc || 1);
    worldRoot.add(g);
  });
}
function makePlayer() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.28, .7, 4, 10), new THREE.MeshStandardMaterial({ color: 0xc9402f, roughness: .6 }));
  body.position.y = .82; body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xd8b08a, roughness: .7 }));
  head.position.y = 1.55; head.castShadow = true;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .1, 12), new THREE.MeshStandardMaterial({ color: 0x14343b }));
  cap.position.y = 1.68;
  g.add(body, head, cap);
  g.position.set(-10, 0, -2);
  return g;
}
function makeBeacon(enc) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.9, .07, 8, 28), new THREE.MeshStandardMaterial({ color: 0xc9402f, emissive: 0xc9402f, emissiveIntensity: .8 }));
  ring.rotation.x = Math.PI/2; ring.position.y = .1;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(.05, .09, 4.2, 8), new THREE.MeshStandardMaterial({ color: 0xc99743, emissive: 0xc99743, emissiveIntensity: .9, transparent: true, opacity: .55 }));
  pillar.position.y = 2.1;
  g.add(ring, pillar);
  g.position.fromArray(enc.pos);
  g.userData.encId = enc.id;
  return g;
}
function refreshBeacons() {
  while (beaconRoot.children.length) beaconRoot.remove(beaconRoot.children[0]);
  if (mode !== 'explore') return;
  remaining(state.chapter).forEach(e => beaconRoot.add(makeBeacon(e)));
  if (state.chapter === 2 && !state.buildDone && remaining(2).length <= 3) {
    const b = makeBeacon({ pos: D.BUILD.pos, id: '__build' });
    b.children[0].material = new THREE.MeshStandardMaterial({ color: 0x0b6e66, emissive: 0x0b6e66, emissiveIntensity: .9 });
    beaconRoot.add(b);
  }
}
function initThree() {
  const canvas = $('#world-canvas');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xdce8e4, 55, 150);
  scene.background = new THREE.Color(0xbfd9e2);
  camera = new THREE.PerspectiveCamera(52, 1, .1, 400);
  scene.add(new THREE.HemisphereLight(0xe8f2f0, 0x6b6152, 1.35));
  const sun = new THREE.DirectionalLight(0xfff1d7, 2.1);
  sun.position.set(30, 48, 26); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, far: 160 });
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0xa9bb8e, roughness: 1 }));
  ground.rotation.x = -Math.PI/2; ground.position.y = -.04; ground.receiveShadow = true;
  scene.add(ground);
  worldRoot = new THREE.Group(); buildRoot = new THREE.Group(); beaconRoot = new THREE.Group();
  scene.add(worldRoot, buildRoot, beaconRoot);
  buildWorld();
  player = makePlayer(); scene.add(player);
  bindInput();
  animate();
}
function setNightMood(on) {
  // chapter 2 = warm late-afternoon palette shift
  palette = on ? 'city-warm' : 'city-day';
  scene.background = new THREE.Color(on ? 0xe8c9a0 : 0xbfd9e2);
  scene.fog.color.set(on ? 0xe8cfaa : 0xdce8e4);
}

/* --- input / movement --- */
let dragging = false, lastPtr = [0,0], mode = 'title'; // title | explore | encounter | build | overlay
function bindInput() {
  addEventListener('keydown', e => {
    if (['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) return;
    keys[e.key.toLowerCase()] = true;
    if (e.key.toLowerCase() === 'e' && nearEnc && mode === 'explore') openEncounter(nearEnc);
    if (e.key.toLowerCase() === 'j' && (mode === 'explore')) togglePanel('journal');
    if (e.key.toLowerCase() === 'm' && (mode === 'explore')) togglePanel('map');
    if (mode === 'build' && buildSelectedId) {
      const map = { arrowleft:'left', arrowright:'right', arrowup:'forward', arrowdown:'back', delete:'delete', backspace:'delete', r:'rotate-right' };
      const k = e.key.toLowerCase();
      if (map[k]) { e.preventDefault(); buildTransform(map[k]); }
    }
  });
  addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
  const c = renderer.domElement;
  c.addEventListener('pointerdown', e => { dragging = true; c._moved = false; lastPtr = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastPtr[0], dy = e.clientY - lastPtr[1];
    if (Math.abs(dx) + Math.abs(dy) > 3) c._moved = true;
    theta -= dx * .006; phi = Math.max(.12, Math.min(1.35, phi + dy * .006));
    lastPtr = [e.clientX, e.clientY];
  });
  c.addEventListener('pointerup', e => { dragging = false; if (!c._moved) pick(e); });
  c.addEventListener('wheel', e => { e.preventDefault(); camDist = Math.max(5, Math.min(30, camDist * Math.exp(e.deltaY * .001))); }, { passive: false });
}
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function pick(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  ray.setFromCamera(ptr, camera);
  if (mode === 'explore') {
    const hit = ray.intersectObjects(beaconRoot.children, true)[0];
    if (hit) {
      let o = hit.object; while (o && !o.userData.encId) o = o.parent;
      if (o) { const enc = D.ENCOUNTERS.find(x => x.id === o.userData.encId); if (enc) openEncounter(enc); else if (o.userData.encId === '__build') startBuild(); }
    }
  } else if (mode === 'build') {
    const hit = ray.intersectObjects(buildRoot.children, true)[0];
    buildSelect(hit ? hit.object.userData.instanceId : null);
  }
}
let nearEnc = null;
function movePlayer(dt) {
  window.__t = (window.__t || 0) + 1;
  if (mode !== 'explore') return;
  const speed = (keys['shift'] ? 11 : 6.2) * dt;
  let mx = 0, mz = 0;
  if (keys['w'] || keys['arrowup']) mz -= 1;
  if (keys['s'] || keys['arrowdown']) mz += 1;
  if (keys['a'] || keys['arrowleft']) mx -= 1;
  if (keys['d'] || keys['arrowright']) mx += 1;
  if (mx || mz) {
    const len = Math.hypot(mx, mz); mx /= len; mz /= len;
    const sin = Math.sin(theta), cos = Math.cos(theta);
    const dx = (mx * cos - mz * sin) * speed, dz = (mz * cos + mx * sin) * speed;
    player.position.x = Math.max(-70, Math.min(75, player.position.x + dx));
    player.position.z = Math.max(-50, Math.min(60, player.position.z + dz));
    player.rotation.y = Math.atan2(dx, dz);
  }
  // proximity check
  nearEnc = null;
  let best = 4.5;
  remaining(state.chapter).forEach(e => {
    const d = Math.hypot(player.position.x - e.pos[0], player.position.z - e.pos[2]);
    if (d < best) { best = d; nearEnc = e; }
  });
  if (!nearEnc && state.chapter === 2 && !state.buildDone && remaining(2).length <= 3) {
    const d = Math.hypot(player.position.x - D.BUILD.pos[0], player.position.z - D.BUILD.pos[2]);
    if (d < 5) nearEnc = { __isBuild: true, title: D.BUILD.title };
  }
  const hint = $('#interact-hint');
  if (nearEnc) { hint.classList.remove('hidden'); hint.innerHTML = `Press <b>E</b> — ${nearEnc.title}`; }
  else hint.classList.add('hidden');
}
function resize() {
  const c = renderer.domElement, w = c.clientWidth, h = c.clientHeight;
  if (c.width !== w || c.height !== h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
}
function animate() {
  requestAnimationFrame(animate);
  resize();
  const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
  movePlayer(dt);
  beaconRoot.children.forEach((b, i) => { b.children[0].rotation.z = t * 1.2 + i; b.children[0].position.y = .12 + Math.sin(t * 2 + i) * .06; });
  const focus = mode === 'build' ? new THREE.Vector3(D.BUILD.pos[0], 1, D.BUILD.pos[2]) : player.position.clone().add(new THREE.Vector3(0, 1.4, 0));
  const dist = mode === 'build' ? 24 : camDist, ph = mode === 'build' ? .85 : phi;
  const cp = Math.cos(ph);
  camera.position.set(focus.x + dist * cp * Math.sin(theta), focus.y + dist * Math.sin(ph), focus.z + dist * cp * Math.cos(theta));
  camera.lookAt(focus);
  renderer.render(scene, camera);
}

/* =================== ENCOUNTERS =================== */
let activeEnc = null, pendingEntry = null, interiorGroup = null;
function openEncounter(enc) {
  if (enc.__isBuild) { startBuild(); return; }
  activeEnc = enc; mode = 'encounter';
  if (enc.interior && D.INTERIORS[enc.interior]) {
    // stage the matching interior prebuild near the player as a diorama backdrop
    interiorGroup = new THREE.Group();
    const pb = prebuildBySlug.get('uni-' + (enc.interior === 'dorm' ? 'dorm-room-suite' : enc.interior + '-interior')) || prebuildBySlug.get('uni-dorm-room-suite');
    if (pb) (pb.placements || []).forEach(pl => {
      const g = buildAsset(pl.asset); if (!g) return;
      g.position.fromArray(pl.position || [0,0,0]);
      if (pl.rotation) g.rotation.y = Array.isArray(pl.rotation) ? pl.rotation[1] : pl.rotation;
      interiorGroup.add(g);
    });
    interiorGroup.position.set(player.position.x, 30, player.position.z); // out of sight; panel covers screen anyway
    scene.add(interiorGroup);
  }
  $('#enc-place').textContent = enc.place;
  $('#enc-title').textContent = enc.icon + '  ' + enc.title;
  $('#enc-intro').textContent = enc.intro;
  $('#enc-prompt').textContent = enc.prompt;
  const box = $('#enc-choices'); box.innerHTML = '';
  enc.choices.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'choice';
    b.innerHTML = `<b>${c.label}</b><span>${c.detail}</span>`;
    b.onclick = () => chooseOption(i);
    box.append(b);
  });
  $('#enc-choices').classList.remove('hidden');
  $('#enc-prompt').classList.remove('hidden');
  $('#enc-outcome').classList.add('hidden');
  $('#encounter').classList.remove('hidden');
}
function chooseOption(i) {
  const enc = activeEnc, c = enc.choices[i];
  applyEffects(c.effects);
  $('#enc-choices').classList.add('hidden');
  $('#enc-prompt').classList.add('hidden');
  const out = $('#enc-outcome'); out.classList.remove('hidden');
  $('#enc-outcome-text').textContent = c.outcome;
  const fx = $('#enc-effects'); fx.innerHTML = '';
  const chips = [
    ['money', c.effects.money, v => fmtMoney(v)],
    ['stress', c.effects.stress, v => (v>0?'+':'') + v + ' stress'],
    ['community', c.effects.community, v => (v>0?'+':'') + v + ' community'],
  ];
  chips.forEach(([k, v, f]) => {
    if (!v) return;
    const good = (k === 'money' && v > 0) || (k === 'stress' && v < 0) || (k === 'community' && v > 0);
    const el = document.createElement('span');
    el.className = 'fx ' + (good ? 'pos' : 'neg');
    el.textContent = f(v);
    fx.append(el);
  });
  if (!fx.children.length) { const el = document.createElement('span'); el.className='fx neu'; el.textContent='no direct cost — knowledge gained'; fx.append(el); }
  const ib = $('#enc-insight');
  if (c.insight && !state.insights.includes(c.insight)) {
    state.insights.push(c.insight);
    const card = D.INSIGHTS[c.insight];
    ib.innerHTML = `<h4>${card.title}</h4><p>${card.body}</p>`;
    ib.classList.remove('hidden');
  } else ib.classList.add('hidden');
  $('#enc-reflect-q').textContent = enc.reflection;
  $('#enc-reflect').value = '';
  pendingEntry = { title: enc.title, place: enc.place, choice: c.label, question: enc.reflection, effects: c.effects };
  updateHUD(); save();
}
$('#enc-done').onclick = () => {
  if (!activeEnc) return;
  pendingEntry.note = $('#enc-reflect').value.trim();
  state.journal.push(pendingEntry);
  state.completed.push(activeEnc.id);
  if (interiorGroup) { scene.remove(interiorGroup); interiorGroup = null; }
  $('#encounter').classList.add('hidden');
  activeEnc = null; pendingEntry = null; mode = 'explore';
  save(); refreshBeacons(); updateObjectiveText();
  checkChapterEnd();
};
function updateObjectiveText() {
  const left = remaining(state.chapter);
  if (state.chapter === 2 && !state.buildDone && left.length <= 3) {
    setObjective(`${left.length} encounter${left.length===1?'':'s'} remaining — and the teal beacon marks the design competition at the Corner Lot.`);
  } else if (left.length) {
    setObjective(`${left.length} beacon${left.length===1?'':'s'} left in this chapter. Next up: ${left[0].title} (${left[0].place}).`);
  } else {
    setObjective('Chapter complete.');
  }
}

/* =================== BUILD MODE =================== */
let buildSelectedId = null, buildNextId = 1;
const BASE_BUILD_COST = 0.6;
function buildCostFor(a) {
  const t = (a.title + ' ' + a.category).toLowerCase();
  if (t.match(/stadium/)) return 3.5;
  if (t.match(/skyscraper|tower|highrise/)) return 2.6;
  if (t.match(/apartment|dormitory|hotel|parking garage|library|student union|dining hall|lecture/)) return 1.6;
  if (t.match(/house|brownstone|townhouse|building|store|hall|chapel|office|tavern|inn|bakery|diner|cafe/)) return 0.9;
  if (t.match(/bus|shuttle|road|intersection|roundabout|bridge|sidewalk|path/)) return 0.35;
  if (t.match(/park|tree|garden|fountain|pond|green|flower|hedge|lawn|landscap/)) return 0.2;
  if (t.match(/bench|sign|lamp|bin|rack|table|chair|kiosk|cart|planter|hydrant/)) return 0.08;
  return 0.3;
}
function buildGoalsFor(a) {
  const t = (a.title + ' ' + a.category).toLowerCase();
  const g = { homes: 0, afford: 0, community: 0, green: 0 };
  if (t.match(/apartment|dorm|house|brownstone|townhouse|residen|hotel/)) {
    g.homes += t.match(/highrise|apartment block|dormitory/) ? 4 : (t.match(/tower|skyscraper/) ? 3 : 2);
    g.afford += t.match(/luxury|hotel|tower|skyscraper/) ? 0 : (t.match(/dorm|apartment|townhouse|brownstone/) ? 3 : 1);
  }
  if (t.match(/store|cafe|diner|market|bakery|shop|commercial|tavern/)) g.community += 2;
  if (t.match(/library|classroom|civic|chapel|community|union|kiosk|plaza|bench|table/)) g.community += 2;
  if (t.match(/park|tree|garden|fountain|pond|green|flower|hedge|lawn|landscap/)) g.green += 3;
  if (t.match(/parking|gas station|garbage/)) { g.green -= 2; g.community -= 1; }
  return g;
}
function buildUsed() { return BASE_BUILD_COST + state.buildPlacements.reduce((s, p) => s + buildCostFor(assetBySlug.get(p.asset)), 0); }
function buildScores() {
  const s = { homes: 0, afford: 0, community: 0, green: 0 };
  state.buildPlacements.forEach(p => {
    const g = buildGoalsFor(assetBySlug.get(p.asset));
    Object.keys(s).forEach(k => s[k] += g[k]);
  });
  return s;
}
function startBuild() {
  mode = 'build';
  refreshBeacons();
  $('#build-ui').classList.remove('hidden');
  $('#objective').classList.add('hidden');
  $('#interact-hint').classList.add('hidden');
  // marker pad for the lot
  renderBuildCatalog('');
  rebuildBuildRoot();
  updateBuildHUD();
  toast('Design mode — drag to orbit the lot, add pieces from the tray below.');
}
function rebuildBuildRoot() {
  while (buildRoot.children.length) buildRoot.remove(buildRoot.children[0]);
  state.buildPlacements.forEach(p => {
    const g = buildAsset(p.asset, p.id); if (!g) return;
    g.position.set(D.BUILD.pos[0] + p.position[0], p.position[1], D.BUILD.pos[2] + p.position[2]);
    g.rotation.y = p.rotation || 0;
    buildRoot.add(g);
  });
}
function updateBuildHUD() {
  const used = buildUsed(), total = D.BUILD.budget;
  $('#build-budget-text').textContent = `$${used.toFixed(1)}M of $${total.toFixed(1)}M`;
  $('#build-bar').style.width = Math.min(100, used / total * 100) + '%';
  const sc = buildScores();
  $('#build-goals').innerHTML = D.BUILD.goals.map(g =>
    `<div class="goal" title="${g.hint}"><b>${Math.max(0, sc[g.id])}</b>${g.label}</div>`).join('');
}
function renderBuildCatalog(q) {
  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = KIT.assets.filter(a => {
    const hay = `${a.title} ${a.category} ${a.pack}`.toLowerCase();
    return !terms.length || terms.some(t => hay.includes(t));
  }).slice(0, 60);
  $('#build-strip').innerHTML = list.map(a =>
    `<article class="mini-asset"><span style="font-size:.6rem;color:var(--ink-soft)">${a.pack} · ${a.category}</span><strong>${a.title}</strong><button data-add="${a.slug}">Add · $${buildCostFor(a).toFixed(2)}M</button></article>`).join('');
  $$('#build-strip [data-add]').forEach(b => b.onclick = () => buildAdd(b.dataset.add));
}
function buildAdd(slug) {
  const a = assetBySlug.get(slug); if (!a) return;
  if (buildUsed() + buildCostFor(a) > D.BUILD.budget + .001) { toast('Over budget — remove something first, or choose a cheaper piece.'); return; }
  const n = state.buildPlacements.length;
  const p = { id: buildNextId++, asset: slug, position: [(n % 6 - 2.5) * 2, 0, (Math.floor(n / 6) % 5 - 2) * 2], rotation: 0 };
  state.buildPlacements.push(p);
  const g = buildAsset(slug, p.id);
  g.position.set(D.BUILD.pos[0] + p.position[0], 0, D.BUILD.pos[2] + p.position[2]);
  buildRoot.add(g);
  buildSelect(p.id);
  updateBuildHUD(); save();
}
let buildHelper = null;
function buildSelect(id) {
  buildSelectedId = id;
  if (buildHelper) { scene.remove(buildHelper); buildHelper = null; }
  if (!id) { $('#build-selected').textContent = 'Click a placed piece to select it'; return; }
  const p = state.buildPlacements.find(x => x.id === id), obj = buildRoot.children.find(o => o.userData.instanceId === id);
  if (!p || !obj) return;
  buildHelper = new THREE.BoxHelper(obj, 0xc9402f); scene.add(buildHelper);
  const a = assetBySlug.get(p.asset);
  $('#build-selected').textContent = `${a.title} — $${buildCostFor(a).toFixed(2)}M`;
}
function buildTransform(action) {
  const p = state.buildPlacements.find(x => x.id === buildSelectedId);
  const obj = buildRoot.children.find(o => o.userData.instanceId === buildSelectedId);
  if (!p || !obj) return;
  const step = .8;
  switch (action) {
    case 'left': p.position[0] -= step; break;
    case 'right': p.position[0] += step; break;
    case 'forward': p.position[2] -= step; break;
    case 'back': p.position[2] += step; break;
    case 'rotate-left': p.rotation -= Math.PI/8; break;
    case 'rotate-right': p.rotation += Math.PI/8; break;
    case 'duplicate': {
      const a = assetBySlug.get(p.asset);
      if (buildUsed() + buildCostFor(a) > D.BUILD.budget + .001) { toast('Over budget.'); return; }
      const q = { ...p, id: buildNextId++, position: [p.position[0] + 1.5, 0, p.position[2] + 1.5] };
      state.buildPlacements.push(q);
      const g = buildAsset(q.asset, q.id);
      g.position.set(D.BUILD.pos[0] + q.position[0], 0, D.BUILD.pos[2] + q.position[2]);
      g.rotation.y = q.rotation; buildRoot.add(g);
      buildSelect(q.id); updateBuildHUD(); save(); return;
    }
    case 'delete':
      state.buildPlacements = state.buildPlacements.filter(x => x.id !== buildSelectedId);
      buildRoot.remove(obj); buildSelect(null); updateBuildHUD(); save(); return;
  }
  obj.position.set(D.BUILD.pos[0] + p.position[0], 0, D.BUILD.pos[2] + p.position[2]);
  obj.rotation.y = p.rotation;
  if (buildHelper) buildHelper.update();
  save();
}
$('#build-search').oninput = e => renderBuildCatalog(e.target.value);
$$('#build-tools button').forEach(b => b.onclick = () => buildTransform(b.dataset.t));
$('#build-finish').onclick = () => {
  if (!state.buildPlacements.length) { toast('Place at least a few pieces before submitting.'); return; }
  const sc = buildScores();
  state.buildDone = true;
  state.buildSubmitted = { scores: sc, budget: buildUsed(), pieces: state.buildPlacements.length };
  $('#build-ui').classList.add('hidden');
  $('#objective').classList.remove('hidden');
  if (buildHelper) { scene.remove(buildHelper); buildHelper = null; }
  mode = 'explore';
  // narrative verdict
  const strengths = D.BUILD.goals.filter(g => sc[g.id] >= 6).map(g => g.label.toLowerCase());
  const weak = D.BUILD.goals.filter(g => sc[g.id] < 3).map(g => g.label.toLowerCase());
  let verdict = `The jury reviews your proposal — ${state.buildPlacements.length} elements, $${buildUsed().toFixed(1)}M of $12M. `;
  verdict += strengths.length ? `They praise its ${strengths.join(' and ')}. ` : 'They find it cautious — no dimension stands out. ';
  verdict += weak.length ? `The dissent notes it underdelivers on ${weak.join(' and ')} — every design is also a decision about who it leaves out.` : 'Remarkably, no group at the hearing feels forgotten. That almost never happens.';
  state.journal.push({ title: 'The Corner Lot — Design Submission', place: D.BUILD.place, choice: `${state.buildPlacements.length} pieces · $${buildUsed().toFixed(1)}M · homes ${sc.homes} / affordability ${sc.afford} / community ${sc.community} / green ${sc.green}`, question: D.BUILD.reflection, note: '', verdict });
  save(); refreshBeacons(); updateObjectiveText();
  showVerdict(verdict);
};
function showVerdict(text) {
  $('#break-kicker').textContent = 'Design competition — jury result';
  $('#break-title').textContent = 'The Corner Lot';
  $('#break-body').innerHTML = `<p>${text}</p><p style="margin-top:10px"><em>${D.BUILD.reflection}</em></p>`;
  $('#break-reflections').innerHTML = `<label><textarea id="verdict-note" rows="3" placeholder="Your answer — it joins the journal."></textarea></label>`;
  $('#break-continue').textContent = 'Back to the world';
  $('#break-continue').onclick = () => {
    const note = $('#verdict-note')?.value.trim();
    if (note) { const j = state.journal.find(x => x.title.startsWith('The Corner Lot')); if (j) j.note = note; }
    $('#chapter-break').classList.add('hidden'); mode = 'explore'; save();
    checkChapterEnd();
  };
  mode = 'overlay';
  $('#chapter-break').classList.remove('hidden');
}

/* =================== CHAPTERS =================== */
function startChapter(ch) {
  state.chapter = ch;
  mode = 'explore';
  $('#title-screen').classList.remove('show'); $('#title-screen').classList.add('hidden');
  $('#game').classList.remove('hidden');
  if (ch === 2) {
    setNightMood(true);
    materialCache.clear();
    // rebuild world with warm palette
    while (worldRoot.children.length) worldRoot.remove(worldRoot.children[0]);
    buildWorld();
    player.position.set(30, 0, -4);
    setObjective('Two years later. Start at the coffee shop downtown — your offer letter is waiting.');
  } else {
    player.position.set(-10, 0, -2);
    setObjective('Find the Housing Office on campus — follow the glowing beacons. (WASD to walk, drag to look.)');
  }
  refreshBeacons(); updateHUD(); save();
}
function checkChapterEnd() {
  if (state.chapter === 1 && remaining(1).length === 0) showChapterBreak(1);
  if (state.chapter === 2 && remaining(2).length === 0 && state.buildDone) showFinale();
}
function statRow() {
  return `<div class="stat-row">
    <span class="fx ${state.money >= 0 ? 'pos' : 'neg'}">Savings ${fmtMoney(state.money)}</span>
    <span class="fx ${state.stress > 60 ? 'neg' : 'neu'}">Stress ${state.stress}/100</span>
    <span class="fx ${state.community >= 50 ? 'pos' : 'neu'}">Community ${state.community}/100</span>
    <span class="fx neu">Insights ${state.insights.length}/${Object.keys(D.INSIGHTS).length}</span></div>`;
}
function reflectionInputs(list, prefix) {
  return list.map((q, i) => `<label><span>${q}</span><textarea id="${prefix}-${i}" rows="3"></textarea></label>`).join('');
}
function collectReflections(list, prefix) {
  return list.map((q, i) => ({ question: q, answer: ($('#' + prefix + '-' + i)?.value || '').trim() }));
}
function showChapterBreak(ch) {
  mode = 'overlay';
  $('#break-kicker').textContent = 'End of Chapter 1';
  $('#break-title').textContent = 'Sophomore Year, Settled';
  $('#break-body').innerHTML = `<p>The academic year closes. Boxes get carried down stairwells; the town exhales its students; somewhere a landlord photographs an empty room. Here is where your year landed:</p>${statRow()}<p>Before time jumps forward, write two honest sentences. Future-you will read them.</p>`;
  $('#break-reflections').innerHTML = reflectionInputs(D.REFLECTIONS.ch1, 'r1');
  $('#break-continue').textContent = 'Skip ahead — Graduation, two years later →';
  $('#break-continue').onclick = () => {
    state.chapterReflections.ch1 = collectReflections(D.REFLECTIONS.ch1, 'r1');
    $('#chapter-break').classList.add('hidden');
    // graduation dividend: whatever you saved carries forward + first paycheck buffer
    state.money += 2500; state.stress = Math.max(10, state.stress - 15);
    startChapter(2);
    toast('Chapter 2 — the same town, a different door. Your savings carried over.');
  };
  $('#chapter-break').classList.remove('hidden');
}
function showFinale() {
  mode = 'overlay';
  const s = state;
  let profile;
  if (s.community >= 60 && s.money >= 0) profile = ['The Rooted Neighbor', 'You treated housing as an address for a life, not just a line item — and mostly kept the finances standing while you did it. The porch conversation stuck.'];
  else if (s.money >= 8000 && s.stress <= 55) profile = ['The Quiet Strategist', 'You ran the numbers early, protected the margin, and let compounding do the boring heroic work. Watch that the spreadsheet doesn\'t become the whole story.'];
  else if (s.stress >= 65) profile = ['The Survivor', 'The system charged you in the currency it always charges people without cushions: stress. You made it through — and you now know exactly which levers you\'ll pull differently next time.'];
  else profile = ['The Balancer', 'No meter maxed, none collapsed. That is not indecision — housing is a portfolio of trade-offs, and you traded consciously. Most people never notice they\'re trading at all.'];
  $('#break-kicker').textContent = 'Epilogue — Five Years Out';
  $('#break-title').textContent = profile[0];
  $('#break-body').innerHTML = `<p>${profile[1]}</p>${statRow()}<p>You finished with <b>${s.insights.length} of ${Object.keys(D.INSIGHTS).length}</b> insight cards${s.buildSubmitted ? ` and a design proposal the city jury actually read` : ''}. Two final questions, then your journal is ready to export.</p>`;
  $('#break-reflections').innerHTML = reflectionInputs(D.REFLECTIONS.final, 'rf');
  $('#break-continue').textContent = 'Finish & open journal';
  $('#break-continue').onclick = () => {
    state.chapterReflections.final = collectReflections(D.REFLECTIONS.final, 'rf');
    $('#chapter-break').classList.add('hidden');
    save();
    togglePanel('journal');
    setObjective('Game complete. Export your journal — or keep wandering the town.');
    mode = 'explore';
  };
  $('#chapter-break').classList.remove('hidden');
}

/* =================== PANELS =================== */
function togglePanel(id) {
  const el = $('#' + id);
  const opening = el.classList.contains('hidden');
  ['journal','insights','map'].forEach(x => $('#' + x).classList.add('hidden'));
  if (opening) {
    el.classList.remove('hidden');
    mode = 'overlay';
    if (id === 'journal') renderJournal();
    if (id === 'insights') renderInsights();
    if (id === 'map') renderMap();
  } else mode = 'explore';
}
$$('[data-close]').forEach(b => b.onclick = () => { $('#' + b.dataset.close).classList.add('hidden'); mode = 'explore'; });
$('#btn-journal').onclick = () => togglePanel('journal');
$('#btn-insights').onclick = () => togglePanel('insights');
$('#btn-map').onclick = () => togglePanel('map');

function renderJournal() {
  const box = $('#journal-entries');
  if (!state.journal.length) { box.innerHTML = '<p style="color:var(--ink-soft);padding:20px 0">Nothing yet — your choices and reflections will collect here.</p>'; return; }
  box.innerHTML = state.journal.map(j => `
    <div class="j-entry">
      <h4>${j.title} <span style="font-weight:400;color:var(--ink-soft);font-size:.8rem">— ${j.place}</span></h4>
      <p class="j-choice">You chose: ${j.choice}</p>
      ${j.verdict ? `<p class="j-note">${j.verdict}</p>` : ''}
      <p style="font-size:.8rem;color:var(--red);font-weight:600;margin-top:6px">${j.question}</p>
      <p class="j-note">${j.note ? escapeHtml(j.note) : '<span style="opacity:.5">(no reflection written)</span>'}</p>
    </div>`).join('');
}
function renderInsights() {
  $('#insight-grid').innerHTML = Object.entries(D.INSIGHTS).map(([id, c]) =>
    state.insights.includes(id)
      ? `<div class="i-card"><h4>${c.title}</h4><p>${c.body}</p></div>`
      : `<div class="i-card locked"><h4>???</h4><p>Keep exploring — some choices reveal concepts others don't.</p></div>`
  ).join('');
}
function renderMap() {
  const c = $('#map-canvas'), ctx = c.getContext('2d');
  const W = c.width, H = c.height;
  const toX = x => (x + 75) / 155 * W, toY = z => (z + 55) / 120 * H;
  ctx.fillStyle = '#f6f0e2'; ctx.fillRect(0, 0, W, H);
  // districts
  ctx.fillStyle = 'rgba(11,110,102,.10)'; ctx.fillRect(toX(-70), toY(-45), toX(-4) - toX(-70), toY(40) - toY(-45));
  ctx.fillStyle = 'rgba(201,64,47,.08)'; ctx.fillRect(toX(0), toY(-45), toX(70) - toX(0), toY(45) - toY(-45));
  ctx.fillStyle = '#3d5a60'; ctx.font = '700 13px Inter,sans-serif';
  ctx.fillText('CAMPUS', toX(-60), toY(-38)); ctx.fillText('TOWN', toX(45), toY(-38));
  const encs = state.chapter ? chapterEncounters(state.chapter) : [];
  encs.forEach(e => {
    const done = state.completed.includes(e.id);
    ctx.beginPath(); ctx.arc(toX(e.pos[0]), toY(e.pos[2]), 7, 0, 7);
    ctx.fillStyle = done ? '#6f8f66' : '#c9402f'; ctx.fill();
    ctx.fillStyle = '#14343b'; ctx.font = '11px Inter,sans-serif';
    ctx.fillText(e.title, toX(e.pos[0]) + 11, toY(e.pos[2]) + 4);
  });
  if (state.chapter === 2 && !state.buildDone) {
    ctx.beginPath(); ctx.arc(toX(D.BUILD.pos[0]), toY(D.BUILD.pos[2]), 7, 0, 7);
    ctx.fillStyle = '#0b6e66'; ctx.fill();
    ctx.fillStyle = '#14343b'; ctx.fillText('Corner Lot (design)', toX(D.BUILD.pos[0]) + 11, toY(D.BUILD.pos[2]) + 4);
  }
  ctx.beginPath(); ctx.arc(toX(player.position.x), toY(player.position.z), 6, 0, 7);
  ctx.fillStyle = '#c99743'; ctx.fill(); ctx.strokeStyle = '#14343b'; ctx.stroke();
}

/* =================== EXPORT =================== */
function escapeHtml(v) { return String(v).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function exportJournal() {
  const ins = state.insights.map(id => D.INSIGHTS[id]);
  const refl = [...(state.chapterReflections.ch1||[]), ...(state.chapterReflections.final||[])].filter(r => r.answer);
  const html = `<!doctype html><meta charset="utf-8"><title>Lease on Life — Housing Journal</title>
<style>body{font-family:Georgia,serif;max-width:820px;margin:48px auto;padding:0 20px;line-height:1.6;color:#14343b}
h1{font-size:2.2rem;border-bottom:4px solid #c9402f;padding-bottom:10px}h2{color:#c9402f;margin-top:2rem}
.meta{display:flex;gap:14px;flex-wrap:wrap;font-family:Arial,sans-serif;font-size:.85rem}
.meta span{border:1px solid #14343b;border-radius:999px;padding:5px 14px}
.entry{border-left:4px solid #0b6e66;padding-left:16px;margin:1.3rem 0}
.entry h3{margin:0 0 4px;font-size:1.05rem}.choice{font-family:Arial,sans-serif;font-size:.85rem;color:#0b6e66;font-weight:700}
.q{font-family:Arial,sans-serif;font-size:.8rem;color:#c9402f;font-weight:700;margin:8px 0 2px}
.note{font-style:italic}.card{background:#f1ece0;border-radius:10px;padding:14px 18px;margin:.7rem 0}
.card b{color:#9b2f22}@media print{body{margin:20px auto}}</style>
<h1>Lease on Life — Housing Journal</h1>
<p>Exported ${new Date().toLocaleDateString()} · an educational game about campus and post-graduation housing</p>
<div class="meta"><span>Savings: ${fmtMoney(state.money)}</span><span>Stress: ${state.stress}/100</span><span>Community: ${state.community}/100</span><span>Insights: ${state.insights.length}/${Object.keys(D.INSIGHTS).length}</span></div>
<h2>Decisions & reflections</h2>
${state.journal.map(j => `<div class="entry"><h3>${escapeHtml(j.title)} — ${escapeHtml(j.place)}</h3><p class="choice">Chose: ${escapeHtml(j.choice)}</p>${j.verdict?`<p class="note">${escapeHtml(j.verdict)}</p>`:''}<p class="q">${escapeHtml(j.question)}</p><p class="note">${j.note?escapeHtml(j.note):'(no reflection written)'}</p></div>`).join('')}
${refl.length ? `<h2>Chapter reflections</h2>${refl.map(r=>`<div class="entry"><p class="q">${escapeHtml(r.question)}</p><p class="note">${escapeHtml(r.answer)}</p></div>`).join('')}` : ''}
<h2>Insight cards collected</h2>
${ins.map(c=>`<div class="card"><b>${c.title}.</b> ${c.body}</div>`).join('') || '<p>None collected.</p>'}
<p style="margin-top:2.5rem;font-size:.8rem;color:#3d5a60">Generated locally by Lease on Life. No data left your browser.</p>`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  a.download = 'lease-on-life-journal.html'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
$('#btn-export').onclick = exportJournal;
$('#btn-print').onclick = () => { const w = window.open('', '_blank'); if (!w) { toast('Popup blocked — use Export instead.'); return; } exportJournal(); toast('Journal downloaded — open it and print from there.'); w.close(); };

/* =================== BOOT =================== */
initThree();
updateHUD();
window.__lol = { state, get player(){return player;}, openEncounter, startBuild, get mode(){return mode;}, get nearEnc(){return nearEnc;}, get ticks(){return window.__t||0;} };
if (load()) {
  $('#btn-continue').classList.remove('hidden');
  $('#btn-continue').onclick = () => {
    $('#title-screen').classList.remove('show'); $('#title-screen').classList.add('hidden');
    $('#game').classList.remove('hidden');
    const ch = state.chapter || 1;
    if (ch === 2) { setNightMood(true); materialCache.clear(); while (worldRoot.children.length) worldRoot.remove(worldRoot.children[0]); buildWorld(); }
    mode = 'explore'; refreshBeacons(); updateHUD(); updateObjectiveText();
  };
}
$('#btn-start').onclick = () => {
  if (state.chapter) { // restart fresh
    localStorage.removeItem(SAVE_KEY);
    Object.assign(state, { chapter: 0, money: 6000, stress: 20, community: 30, completed: [], insights: [], journal: [], chapterReflections: { ch1: [], ch2: [], final: [] }, buildPlacements: [], buildDone: false, buildSubmitted: null });
  }
  startChapter(1);
};
})();
