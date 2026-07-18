/* Lease on Life — City Mode: Maple Falls, The Ten-Year Plan
   A housing-economics city builder on the Open World Campus Kit. */
(() => {
'use strict';
const KIT = window.OPEN_WORLD_KIT;
if (!KIT || !window.THREE) { document.body.innerHTML = '<p style="color:#fff;padding:40px;font-family:sans-serif">Assets or Three.js failed to load. Serve over http and check your connection.</p>'; return; }
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const assetBySlug = new Map(KIT.assets.map(a => [a.slug, a]));
const prebuildBySlug = new Map(KIT.prebuilds.map(p => [p.slug, p]));
const SAVE_KEY = 'lease-on-life-city-v1';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* =================== CATALOG =================== */
// cost in $M · homes = household capacity · beds = student beds · jobs · liv = livability pts
// green = green pts · family = counts as family neighborhood housing · upkeep $/mo
const CATALOG = [
  { tab:'Housing', slug:'plaster-cottage',    name:'Cottage',            cost:.35, homes:2,  family:1, liv:1, upkeep:40 },
  { tab:'Housing', slug:'brick-townhouse',    name:'Townhouse',          cost:.55, homes:4,  family:1, liv:1, upkeep:60 },
  { tab:'Housing', slug:'brownstone',         name:'Brownstone',         cost:.95, homes:8,  family:1, liv:1, upkeep:90 },
  { tab:'Housing', slug:'apartment-block',    name:'Apartment Block',    cost:1.8, homes:24, upkeep:180 },
  { tab:'Housing', slug:'highrise-apartment', name:'Highrise Apts',      cost:3.4, homes:56, liv:-1, upkeep:320 },
  { tab:'Housing', slug:'uni-dormitory',      name:'Dorm (partnership)', cost:2.6, beds:60,  upkeep:200, note:'Campus pays half the upkeep; houses students directly.' },
  { tab:'Commerce', slug:'corner-store',   name:'Corner Store',  cost:.4,  jobs:5,  liv:1, upkeep:30 },
  { tab:'Commerce', slug:'cafe-terrace',   name:'Café Terrace',  cost:.5,  jobs:6,  liv:2, upkeep:40 },
  { tab:'Commerce', slug:'diner',          name:'Diner',         cost:.55, jobs:7,  liv:1, upkeep:40 },
  { tab:'Commerce', slug:'small-office',   name:'Small Office',  cost:1.0, jobs:18, upkeep:80 },
  { tab:'Commerce', slug:'hotel',          name:'Hotel',         cost:2.2, jobs:26, upkeep:160 },
  { tab:'Commerce', slug:'office-tower',   name:'Office Tower',  cost:2.9, jobs:70, liv:-1, upkeep:260 },
  { tab:'Civic', slug:'civic-hall',             name:'Community Center', cost:1.6, liv:6, calm:8,  upkeep:260 },
  { tab:'Civic', slug:'uni-library',            name:'Branch Library',   cost:1.4, liv:5, calm:5,  upkeep:220 },
  { tab:'Civic', slug:'uni-classroom-building', name:'School',           cost:1.8, liv:4, calm:6,  upkeep:280 },
  { tab:'Civic', slug:'subway-entrance',        name:'Transit Station',  cost:1.2, liv:3, upkeep:200, note:'Shrinks the commute penalty of far-flung housing.' },
  { tab:'Civic', slug:'bus-shelter',            name:'Bus Shelter',      cost:.15, liv:1, upkeep:20 },
  { tab:'Green', slug:'park-lawn',     name:'Park Lawn',        cost:.25, green:3, liv:2, calm:2, upkeep:30 },
  { tab:'Green', slug:'village-green', name:'Village Green',    cost:.4,  green:3, liv:3, calm:3, upkeep:40 },
  { tab:'Green', slug:'park-fountain', name:'Fountain Plaza',   cost:.5,  green:2, liv:3, calm:2, upkeep:50 },
  { tab:'Green', slug:'park-tree',     name:'Grove',            cost:.1,  green:1, liv:1, upkeep:5 },
  { tab:'Green', slug:'garden-plot',   name:'Community Garden', cost:.2,  green:2, liv:1, calm:3, upkeep:10 },
  { tab:'Roads', slug:'__road',        name:'Road',  cost:.08, upkeep:12, note:'Buildings only function with a road on an adjacent tile. Drag to paint.' },
  { tab:'Roads', slug:'plaza-paving',  name:'Plaza', cost:.3, liv:1, upkeep:15 },
];
const catBySlug = new Map(CATALOG.map(c => [c.slug, c]));
const TABS = ['Housing','Commerce','Civic','Green','Roads'];

/* =================== SCENARIOS =================== */
const SCENARIOS = [
  { id:'boom', name:'Enrollment Boom', diff:'The classic squeeze',
    desc:'The university grows every single fall for a decade and builds nothing itself. Keep rent sane and the town whole.',
    treasury:20e6, enroll:3000, campusBeds:2950, baseHH:30, rent:900, growth:150,
    goals:[
      { id:'burden',  icon:'🔥', label:'Cost-burden below 45%', test:s=>s.burden<45, detail:'Share of renters paying over 30% of income.' },
      { id:'tension', icon:'🏘', label:'Town–gown tension below 50', test:s=>s.tension<50, detail:'Keep student demand from swamping family streets.' },
      { id:'pop',     icon:'👥', label:'House 800+ residents', test:s=>s.pop>=800, detail:'Grow the town, not just the waitlist.' },
      { id:'money',   icon:'💰', label:'Treasury above $0', test:s=>s.money>0, detail:'A bankrupt plan helps no one.' },
    ]},
  { id:'priced', name:'Priced Out', diff:'Start behind',
    desc:'You inherit a shortage: rent is already $1,400 and rising. Claw affordability back without flattening what people love.',
    treasury:14e6, enroll:3400, campusBeds:3200, baseHH:34, rent:1400, growth:100,
    goals:[
      { id:'rent',   icon:'🏷', label:'Median rent at or below $1,100', test:s=>s.rent<=1100, detail:'Supply is the only lasting discount.' },
      { id:'burden', icon:'🔥', label:'Cost-burden at or below 40%', test:s=>s.burden<=40, detail:'The headline number your residents feel.' },
      { id:'liv',    icon:'🌳', label:'Livability 40+', test:s=>s.livability>=40, detail:'Affordability that feels like a place worth living.' },
      { id:'money',  icon:'💰', label:'Treasury above $0', test:s=>s.money>0, detail:'No bailouts coming.' },
    ]},
  { id:'green', name:'Green Growth', diff:'Density done gently',
    desc:'A flush budget and one mandate: grow the town while making it greener and calmer than you found it.',
    treasury:24e6, enroll:3000, campusBeds:3000, baseHH:28, rent:950, growth:120,
    goals:[
      { id:'liv',    icon:'🌳', label:'Livability 60+', test:s=>s.livability>=60, detail:'Parks, civic rooms, and gathering places.' },
      { id:'green',  icon:'🌿', label:'20+ green spaces', test:s=>s.greenCount>=20, detail:'Lawns, greens, groves, gardens, fountains.' },
      { id:'burden', icon:'🔥', label:'Cost-burden below 45%', test:s=>s.burden<45, detail:'Green for everyone, not just those who can pay.' },
      { id:'tension',icon:'🏘', label:'Tension below 40', test:s=>s.tension<40, detail:'Growth that neighbors can live beside.' },
    ]},
  { id:'sandbox', name:'Sandbox', diff:'No pressure',
    desc:'All tools, generous budget, no review board. Test ideas, break things, find out what the sliders really do.',
    treasury:60e6, enroll:3000, campusBeds:3000, baseHH:30, rent:950, growth:120, goals:[] },
];

/* =================== ADVISOR BRIEFINGS =================== */
// Fires either at a fixed month index or when cond(stats) is true. One at a time, queued.
const BRIEFINGS = [
  { id:'welcome', at:1, title:'Welcome to the corner office', body:'The mayor leaves you a note: "The university grows every September. Where its students sleep is officially not their problem — which makes it entirely yours." Every building needs a road connection to function. Your treasury pays for construction and upkeep; occupied homes and jobs pay taxes back.',
    concept:'<b>Housing is a system.</b> In this simulation — as in real college towns — rent is set by the balance of people who need a home and homes that exist. Everything else is commentary.',
    ask:'Write one sentence: what is your plan for the first two years?' },
  { id:'first-sept', at:2, title:'September is coming', body:'Enrollment rises every fall. The campus has fixed beds; everyone who doesn\'t fit will look for rooms in town — two students per home, outbidding families who budgeted for one income each. You can house them deliberately (dorms, apartments near campus) or let the market improvise.',
    concept:'<b>Studentification</b> happens by default, not by malice: each individual student just needs a room. Planning decides whether that demand lands on purpose-built housing or on someone\'s childhood street.' },
  { id:'vacancy', cond:s=>s.monthIdx>6 && s.vacancy<.03 && s.homes>0, title:'The zero-vacancy trap', body:'Vacancy has fallen under 3%. Every listing gets a bidding war; landlords can raise rents without losing a single tenant. Renters absorb it, because the alternative is a 40-minute commute.',
    concept:'<b>Vacancy is renters\' leverage.</b> Healthy markets run 5–8% empty. It looks like waste on a spreadsheet; it is actually the only thing that makes a landlord return a phone call.',
    ask:'What will you build — and where — to loosen this market?' },
  { id:'burden-high', cond:s=>s.burden>55, title:'Cost-burden warning', body:'More than half your renters now spend over 30% of income on housing. You will see it indirectly first: fewer café receipts, teachers commuting from two towns over, students working 25-hour weeks.',
    concept:'<b>The 30% rule at city scale.</b> One cost-burdened household is a budgeting problem. A cost-burdened majority is a labor, retention, and downtown-vitality problem.' },
  { id:'tension-high', cond:s=>s.tension>60, title:'Packed public comment', body:'Tonight\'s council meeting overflows. Long-time residents describe couches on porches, parking wars, and August moving trucks. Students describe paying $800 for a share of a bedroom. Both are telling the truth.',
    concept:'<b>Town–gown tension</b> falls two ways: build student housing that absorbs demand (dorms, apartments near campus), or civic infrastructure that knits neighborhoods together (schools, libraries, gardens). Best: both.',
    ask:'Whose story moved you more — and what will you change on the map because of it?' },
  { id:'policy-zoning', at:30, title:'Council proposal: inclusionary zoning', body:'A councilmember proposes requiring 15% below-market units in new apartment buildings. Developers warn construction will slow; tenant groups counter that growth without affordability is displacement on a delay.',
    concept:'<b>Inclusionary zoning</b> trades some construction pace for guaranteed affordable units. Cities argue about the exchange rate endlessly — you get to test it.',
    choices:[
      { label:'Adopt it', detail:'New housing costs +15% to build; rent pressure eases; tension −8.', fx:st=>{ st.policies.push('Inclusionary zoning'); st.costMod*=1.15; st.rentMod*=0.93; st.tension=clamp(st.tension-8,0,100);} },
      { label:'Reject it', detail:'Construction stays cheap; the market decides who gets housed.', fx:st=>{ st.policies.push('Rejected inclusionary zoning'); } },
    ]},
  { id:'policy-permit', at:54, title:'Council proposal: permit streamlining', body:'Housing permits currently take 14 months of hearings. A reform would approve code-compliant projects by right. Opponents fear losing the public\'s voice; supporters note the public\'s voice is currently a 14-month surcharge that renters pay.',
    concept:'<b>Process is a price.</b> Every month of delay is financed and passed to tenants. The question is what the delay buys — review, or just veto power for whoever attends hearings.',
    choices:[
      { label:'Streamline permits', detail:'All construction −15% cost; tension +5 (neighbors feel unheard).', fx:st=>{ st.policies.push('Permit streamlining'); st.costMod*=0.85; st.tension=clamp(st.tension+5,0,100);} },
      { label:'Keep full hearings', detail:'Costs stay high; neighborhood groups stay invested.', fx:st=>{ st.policies.push('Kept full hearings'); st.tension=clamp(st.tension-3,0,100);} },
    ]},
  { id:'policy-tenant', at:78, title:'Council proposal: tenant protections', body:'Relocation assistance, longer notice periods, and a cap on junk fees. Landlord groups predict investors will flee; organizers reply that a market this tight could lose a few.',
    concept:'<b>Protections shape volatility, not price levels.</b> They rarely lower average rent — supply does that — but they change who absorbs shocks when the market swings.',
    choices:[
      { label:'Adopt protections', detail:'Rent climbs 5% slower; tension −10.', fx:st=>{ st.policies.push('Tenant protections'); st.rentMod*=0.95; st.tension=clamp(st.tension-10,0,100);} },
      { label:'Vote it down', detail:'Status quo; the market stays frictionless for owners.', fx:st=>{ st.policies.push('Rejected tenant protections'); } },
    ]},
  { id:'midterm', at:60, title:'The five-year look-back', body:'Half the decade is gone. Open the Trends panel and read your own city: what happened to rent each September? Did your building keep pace, run ahead, or fall behind?',
    concept:'<b>Cities are slow experiments.</b> The rent you see today is mostly decisions from two or three years ago. Whatever you fix now pays off around Year 7.',
    ask:'Name one decision you would take back, and one you would double.' },
  { id:'dorm-note', cond:s=>s.monthIdx>18 && s.dormBeds===0 && s.overflow>250, title:'The dorm question', body:'Over 400 students are competing for rooms in town, and you have built no dedicated student housing. Every apartment they win is an apartment a worker loses.',
    concept:'<b>Targeted supply.</b> A dorm bed removes a whole student from the general market — the highest-leverage affordability move a college town has.' },
];

/* =================== STATE =================== */
const GRID = 22, TILE = 4, HALF = GRID*TILE/2;
let ST = null;   // live game state
function freshState(scn) {
  return {
    scenario: scn.id, money: scn.treasury, enroll: scn.enroll,
    rent: scn.rent, tension: 18, monthIdx: 0,
    tiles: Array(GRID*GRID).fill(null),  // {slug, rot} | {slug:'__road'}
    policies: [], costMod: 1, rentMod: 1,
    notes: [],          // {title, choice, note}
    history: [],        // {rent, burden, pop, tension}
    firedBriefings: [], reportDone: false, sandboxContinue: false,
  };
}
function scn() { return SCENARIOS.find(s => s.id === ST.scenario); }
const save = () => localStorage.setItem(SAVE_KEY, JSON.stringify(ST));

/* =================== DERIVED STATS =================== */
function computeStats() {
  const s = scn();
  let homes=0, familyHomes=0, beds=0, jobs=0, liv=0, calm=0, green=0, greenCount=0, upkeep=0, roads=0;
  ST.tiles.forEach((t,i) => {
    if (!t) return;
    const c = catBySlug.get(t.slug); if (!c) return;
    if (t.slug === '__road') { roads++; upkeep += c.upkeep; return; }
    if (!isConnected(i)) return;               // unconnected buildings do nothing
    homes += c.homes||0; if (c.family) familyHomes += c.homes||0;
    beds += c.beds||0; jobs += c.jobs||0;
    liv += c.liv||0; calm += c.calm||0;
    if (c.green) { green += c.green; greenCount++; }
    upkeep += (c.upkeep||0) * (t.slug==='uni-dormitory' ? .5 : 1);
  });
  const campusBeds = s.campusBeds + beds;
  const overflow = Math.max(0, ST.enroll - campusBeds);
  const studentHH = overflow / 3;                       // students triple up in shared homes
  const workerHH = s.baseHH + jobs * 0.55;
  const demand = workerHH + studentHH;
  const occupied = Math.min(demand, homes);
  const vacancy = homes > 0 ? clamp(1 - occupied/homes, 0, 1) : 0;
  const pop = Math.round(occupied * 2.1);
  const pressure = homes > 0 ? demand / homes : 2.2;
  const livability = clamp(Math.round(28 + liv*2.2 - Math.max(0, occupied/45 - green*0.5)), 0, 100);
  return { homes, familyHomes, beds, dormBeds: beds, jobs, liv, calm, green, greenCount, upkeep, roads,
    campusBeds, overflow, studentHH, workerHH, demand, occupied, vacancy, pop, pressure, livability,
    rent: ST.rent, burden: burdenFrom(ST.rent), tension: ST.tension, money: ST.money, monthIdx: ST.monthIdx };
}
const burdenFrom = rent => clamp(Math.round((rent - 700) / 10), 4, 96);

/* =================== SIM TICK (one month) =================== */
function tick() {
  ST.monthIdx++;
  const s = scn(), st = computeStats();
  // September: enrollment grows
  const month = (7 + ST.monthIdx) % 12;                // start Aug (idx7)
  if (month === 8) { ST.enroll += s.growth; toast(`September — enrollment rises to ${ST.enroll.toLocaleString()}.`); }
  // rent drifts toward pressure target
  const target = clamp(900 * Math.pow(Math.max(.35, st.pressure), 1.25), 480, 2400) * ST.rentMod;
  ST.rent = Math.round(ST.rent + (target - ST.rent) * 0.05);
  // tension drifts toward its target
  // tension: unmet demand (people hunting a scarce market) + student share of housing, cooled by civic calm
  const shortage = Math.max(0, st.demand - st.homes) / Math.max(1, st.demand);
  const tTarget = clamp(shortage * 220 + (st.studentHH / Math.max(1, st.homes)) * 30 - Math.min(28, st.calm * 1.2), 0, 100);
  ST.tension = clamp(ST.tension + (tTarget - ST.tension) * 0.05, 0, 100);
  // treasury
  const revenue = st.occupied * 750 + st.jobs * 500;
  ST.money += revenue - st.upkeep;
  // history + UI
  ST.history.push({ rent: ST.rent, burden: burdenFrom(ST.rent), pop: st.pop, tension: Math.round(ST.tension) });
  updateHUD();
  // briefings
  checkBriefings(computeStats());
  // end of decade
  if (ST.monthIdx >= 120 && !ST.reportDone && ST.scenario !== 'sandbox' && !ST.sandboxContinue) showReport();
  if (ST.monthIdx % 3 === 0) save();
}

/* =================== HUD =================== */
const fmtM = v => (v<0?'-':'') + '$' + (Math.abs(v)/1e6).toFixed(1) + 'M';
function updateHUD() {
  const st = computeStats();
  $('#s-money').textContent = fmtM(ST.money);
  $('#s-money').parentElement.classList.toggle('warn', ST.money < 2e6);
  $('#s-pop').textContent = `${st.pop.toLocaleString()} / ${Math.round(st.homes*2.1).toLocaleString()}`;
  $('#s-students').textContent = `${ST.enroll.toLocaleString()}${st.overflow>0 ? ` (+${Math.round(st.overflow)} in town)` : ''}`;
  $('#s-rent').textContent = '$' + ST.rent.toLocaleString();
  $('#s-burden').textContent = st.burden + '%';
  $('#s-vacancy').textContent = st.homes ? Math.round(st.vacancy*100) + '%' : '—';
  $('#s-tension').textContent = Math.round(ST.tension);
  $('#s-livability').textContent = st.livability;
  const month = (7 + ST.monthIdx) % 12, year = Math.floor((7 + ST.monthIdx) / 12) + (month>=7?1:0);
  // simpler: compute year from monthIdx directly
  const y = Math.floor(ST.monthIdx / 12) + 1;
  const MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  $('#s-date').textContent = `${MN[month]} · Year ${Math.min(10, y)}${ST.monthIdx>=120?' +':''}`;
  $('#year-fill').style.width = clamp(ST.monthIdx/120*100, 0, 100) + '%';
}
function toast(msg, ms=3200) { const t=$('#toast'); t.textContent=msg; t.classList.remove('hidden'); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.add('hidden'), ms); }

/* =================== 3D =================== */
let renderer, scene, camera, tileRoot, ghost, hoverMark, warnRoot;
let theta = .82, phi = .78, dist = 62;
const target = new THREE.Vector3(0, 0, 6);
const materialCache = new Map();
function material(k) {
  if (materialCache.has(k)) return materialCache.get(k);
  const v = KIT.palettes['city-day']?.[k] || '#888888';
  const m = new THREE.MeshStandardMaterial({ color:v, roughness:k.includes('glass')?.25:.85,
    metalness:(k.includes('metal')||k==='steel')?.3:.02, transparent:k.includes('glass'), opacity:k.includes('glass')?.85:1,
    emissive:['neon','window_lit','screen'].includes(k)?v:'#000000', emissiveIntensity:k==='neon'?1.2:((k==='window_lit'||k==='screen')?.5:0) });
  materialCache.set(k, m); return m;
}
function geometry(p) {
  const q = p.params;
  switch (p.kind) {
    case 'box': return new THREE.BoxGeometry(...(q.params_size||q.size));
    case 'cylinder': return new THREE.CylinderGeometry(q.radius,q.radius,q.height,q.segments||12);
    case 'cone': return new THREE.ConeGeometry(q.radius,q.height,q.segments||8);
    case 'sphere': return new THREE.IcosahedronGeometry(q.radius,q.subdivisions||1);
    case 'torus': return new THREE.TorusGeometry(q.major,q.minor,q.minor_segments||6,q.major_segments||16);
    case 'wedge': { let [x,y,z]=q.params_size||q.size,
      v=new Float32Array([-x/2,-y/2,-z/2,x/2,-y/2,-z/2,x/2,-y/2,z/2,-x/2,-y/2,z/2,-x/2,y/2,-z/2,x/2,y/2,-z/2]),
      g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(v,3));
      g.setIndex([0,1,2,0,2,3,0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0]);g.computeVertexNormals();return g; }
  }
}
function buildAsset(slug) {
  const a = assetBySlug.get(slug); if (!a) return null;
  const g = new THREE.Group();
  a.primitives.forEach(p => { const m=new THREE.Mesh(geometry(p),material(p.material));
    m.position.fromArray(p.position); m.rotation.set(...p.rotation); m.scale.fromArray(p.scale||[1,1,1]);
    m.castShadow=m.receiveShadow=true; g.add(m); });
  return g;
}
function placePrebuild(slug, offset, rotY=0, parent) {
  const pb = prebuildBySlug.get(slug); if (!pb) return;
  const holder = new THREE.Group(); holder.position.fromArray(offset); holder.rotation.y = rotY;
  (pb.placements||[]).forEach(pl => { const g = buildAsset(pl.asset); if (!g) return;
    g.position.fromArray(pl.position||[0,0,0]);
    if (pl.rotation) g.rotation.y = Array.isArray(pl.rotation)?pl.rotation[1]:pl.rotation;
    holder.add(g); });
  (parent||scene).add(holder);
}
const tileCenter = i => { const x = i % GRID, z = Math.floor(i / GRID);
  return [ x*TILE - HALF + TILE/2, z*TILE - HALF + TILE/2 ]; };
const tileAt = (wx, wz) => { const x = Math.floor((wx + HALF) / TILE), z = Math.floor((wz + HALF) / TILE);
  return (x<0||z<0||x>=GRID||z>=GRID) ? -1 : z*GRID + x; };
const neighbors = i => { const x=i%GRID, z=Math.floor(i/GRID), out=[];
  if (x>0) out.push(i-1); if (x<GRID-1) out.push(i+1); if (z>0) out.push(i-GRID); if (z<GRID-1) out.push(i+GRID); return out; };
const isRoad = i => ST.tiles[i]?.slug === '__road';
const isConnected = i => neighbors(i).some(isRoad);

/* --- road auto-variant --- */
function roadVariant(i) {
  const x=i%GRID, z=Math.floor(i/GRID);
  const n = z>0 && isRoad(i-GRID), s = z<GRID-1 && isRoad(i+GRID);
  const w = x>0 && isRoad(i-1),    e = x<GRID-1 && isRoad(i+1);
  const count = n+s+e+w;
  if (count===4) return ['road-intersection', 0];
  if (count===3) { if(!n) return ['road-t', 0]; if(!e) return ['road-t', Math.PI/2]; if(!s) return ['road-t', Math.PI]; return ['road-t', -Math.PI/2]; }
  if (count===2) {
    if (n&&s) return ['road-straight', 0]; if (e&&w) return ['road-straight', Math.PI/2];
    if (n&&e) return ['road-corner', 0]; if (e&&s) return ['road-corner', Math.PI/2*3];
    if (s&&w) return ['road-corner', Math.PI]; return ['road-corner', Math.PI/2];
  }
  if (count===1) return ['road-straight', (n||s) ? 0 : Math.PI/2];
  return ['road-straight', 0];
}

/* --- tile meshes --- */
const tileGroups = Array(GRID*GRID).fill(null);
function renderTile(i) {
  if (tileGroups[i]) { tileRoot.remove(tileGroups[i]); tileGroups[i] = null; }
  const t = ST.tiles[i]; if (!t) { updateWarn(i); return; }
  let g;
  const [cx, cz] = tileCenter(i);
  if (t.slug === '__road') {
    const [variant, rot] = roadVariant(i);
    g = buildAsset(variant); g.rotation.y = rot;
  } else {
    g = buildAsset(t.slug); g.rotation.y = (t.rot||0) * Math.PI/2;
    g.scale.setScalar(catBySlug.get(t.slug)?.tab==='Green' ? .95 : .82);
  }
  g.position.set(cx, 0, cz);
  tileRoot.add(g); tileGroups[i] = g;
  updateWarn(i);
}
function refreshRoadsAround(i) { renderTile(i); neighbors(i).forEach(n => { if (isRoad(n)) renderTile(n); }); }
/* warning cones over disconnected buildings */
const warnMarks = new Map();
function updateWarn(i) {
  const t = ST.tiles[i];
  const need = t && t.slug!=='__road' && catBySlug.get(t.slug) && !isConnected(i);
  if (need && !warnMarks.has(i)) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(.55,1.1,8), new THREE.MeshStandardMaterial({color:0xc9402f, emissive:0xc9402f, emissiveIntensity:.6}));
    const [cx,cz]=tileCenter(i); c.position.set(cx, 7.5, cz); c.rotation.x = Math.PI;
    warnRoot.add(c); warnMarks.set(i,c);
  } else if (!need && warnMarks.has(i)) { warnRoot.remove(warnMarks.get(i)); warnMarks.delete(i); }
}
function refreshAllWarns() { for (let i=0;i<GRID*GRID;i++) updateWarn(i); }

function initThree() {
  const canvas = $('#city-canvas');
  renderer = new THREE.WebGLRenderer({ canvas, antialias:true, preserveDrawingBuffer:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfd9e2);
  scene.fog = new THREE.Fog(0xdce8e4, 120, 320);
  camera = new THREE.PerspectiveCamera(46, 1, .1, 600);
  scene.add(new THREE.HemisphereLight(0xe8f2f0, 0x6b6152, 1.35));
  const sun = new THREE.DirectionalLight(0xfff1d7, 2.1);
  sun.position.set(55, 80, 40); sun.castShadow = true; sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera, { left:-90, right:90, top:90, bottom:-90, far:260 }); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600,600), new THREE.MeshStandardMaterial({color:0x9db383, roughness:1}));
  ground.rotation.x = -Math.PI/2; ground.position.y = -.05; ground.receiveShadow = true; scene.add(ground);
  // buildable plat
  const plat = new THREE.Mesh(new THREE.PlaneGeometry(GRID*TILE, GRID*TILE), new THREE.MeshStandardMaterial({color:0xb3c493, roughness:1}));
  plat.rotation.x = -Math.PI/2; plat.position.y = -.02; plat.receiveShadow = true; scene.add(plat);
  const gridHelper = new THREE.GridHelper(GRID*TILE, GRID, 0x14343b, 0x8fa07a);
  gridHelper.material.transparent = true; gridHelper.material.opacity = .18; gridHelper.position.y = .01; scene.add(gridHelper);
  tileRoot = new THREE.Group(); warnRoot = new THREE.Group(); scene.add(tileRoot, warnRoot);
  // campus diorama, north of the grid
  placePrebuild('uni-academic-core', [-16, 0, -HALF-16]);
  placePrebuild('uni-campus-commons', [14, 0, -HALF-20]);
  placePrebuild('uni-game-day', [40, 0, -HALF-14]);
  placePrebuild('uni-residential-row', [-42, 0, -HALF-12]);
  const sign = buildAsset('uni-campus-sign'); if (sign) { sign.position.set(0,0,-HALF-4); scene.add(sign); }
  // hover highlight
  hoverMark = new THREE.Mesh(new THREE.PlaneGeometry(TILE*.96, TILE*.96),
    new THREE.MeshBasicMaterial({ color:0x0b6e66, transparent:true, opacity:.35, side:THREE.DoubleSide }));
  hoverMark.rotation.x = -Math.PI/2; hoverMark.position.y = .03; hoverMark.visible = false; scene.add(hoverMark);
  bindInput();
  animate();
}

/* --- ghost preview --- */
let ghostSlug = null;
function setGhost(slug) {
  if (ghost) { scene.remove(ghost); ghost = null; }
  ghostSlug = slug;
  if (!slug) return;
  const src = slug === '__road' ? 'road-straight' : slug;
  ghost = buildAsset(src);
  ghost.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .45; o.castShadow = false; } });
  if (slug !== '__road') ghost.scale.setScalar(.82);
  ghost.visible = false; scene.add(ghost);
}

/* --- camera + pointer --- */
const keys = {};
let dragging=false, panDrag=false, lastPtr=[0,0], moved=false, painting=false;
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), groundPlane = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
function pointerWorld(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.x = ((e.clientX-r.left)/r.width)*2-1; ptr.y = -((e.clientY-r.top)/r.height)*2+1;
  ray.setFromCamera(ptr, camera);
  const v = new THREE.Vector3();
  return ray.ray.intersectPlane(groundPlane, v) ? v : null;
}
function bindInput() {
  const c = renderer.domElement;
  addEventListener('keydown', e => {
    if (['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) return;
    keys[e.key.toLowerCase()] = true;
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); setSpeed(speed === 0 ? 1 : 0); }
    if (k === 'r') { placeRot = (placeRot+1) % 4; }
    if (k === 'x') selectTool('bulldoze');
    if (k === 'escape') { selectTool(null); setGhost(null); renderPalette(); }
  });
  addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
  c.addEventListener('pointerdown', e => {
    moved = false; lastPtr = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId);
    if (e.shiftKey || e.button === 1) panDrag = true;
    else if (ghostSlug === '__road' && e.button === 0) { painting = true; paintRoad(e); }
    else dragging = true;
  });
  c.addEventListener('pointermove', e => {
    const dx = e.clientX-lastPtr[0], dy = e.clientY-lastPtr[1];
    if (Math.abs(dx)+Math.abs(dy) > 3) moved = true;
    if (panDrag) {
      const s = dist/600;
      const sin=Math.sin(theta), cos=Math.cos(theta);
      target.x -= (dx*cos - dy*sin) * s; target.z -= (dy*cos + dx*sin) * s;
      target.x = clamp(target.x, -HALF-20, HALF+20); target.z = clamp(target.z, -HALF-40, HALF+20);
    } else if (dragging && (e.buttons&1)) { theta -= dx*.006; phi = clamp(phi + dy*.006, .25, 1.35); }
    else if (painting) paintRoad(e);
    lastPtr = [e.clientX, e.clientY];
    updateHover(e);
  });
  c.addEventListener('pointerup', e => {
    const wasDrag = dragging && moved, wasPaint = painting;
    dragging = panDrag = painting = false;
    if (!wasDrag && !wasPaint && !moved) clickTile(e);
  });
  c.addEventListener('wheel', e => { e.preventDefault(); dist = clamp(dist * Math.exp(e.deltaY*.001), 18, 140); }, { passive:false });
}
let placeRot = 0;
function updateHover(e) {
  const v = pointerWorld(e); if (!v) { hoverMark.visible = false; if (ghost) ghost.visible = false; return; }
  const i = tileAt(v.x, v.z);
  if (i < 0) { hoverMark.visible = false; if (ghost) ghost.visible = false; return; }
  const [cx, cz] = tileCenter(i);
  hoverMark.position.set(cx, .03, cz);
  const occupied = !!ST.tiles[i];
  if (tool === 'bulldoze') { hoverMark.visible = true; hoverMark.material.color.set(0xc9402f); return; }
  if (tool === 'inspect') { hoverMark.visible = true; hoverMark.material.color.set(0xc99743); return; }
  if (!ghostSlug) { hoverMark.visible = false; return; }
  hoverMark.visible = true;
  hoverMark.material.color.set(occupied ? 0xc9402f : 0x0b6e66);
  if (ghost) { ghost.visible = !occupied; ghost.position.set(cx, 0, cz); if (ghostSlug!=='__road') ghost.rotation.y = placeRot*Math.PI/2; }
}
function paintRoad(e) {
  const v = pointerWorld(e); if (!v) return;
  const i = tileAt(v.x, v.z); if (i < 0 || ST.tiles[i]) return;
  tryPlace('__road', i, true);
}
function clickTile(e) {
  const v = pointerWorld(e); if (!v) return;
  const i = tileAt(v.x, v.z); if (i < 0) return;
  if (tool === 'bulldoze') return bulldoze(i);
  if (tool === 'inspect') return inspect(i);
  if (ghostSlug) tryPlace(ghostSlug, i);
}
function tryPlace(slug, i, silent) {
  if (ST.tiles[i]) { if (!silent) toast('That tile is occupied — bulldoze first (X).'); return; }
  const c = catBySlug.get(slug);
  const cost = c.cost * 1e6 * (slug==='__road'||c.tab==='Green' ? 1 : ST.costMod);
  if (ST.money < cost) { if (!silent) toast('Not enough treasury for that.'); return; }
  ST.money -= cost;
  ST.tiles[i] = { slug, rot: placeRot };
  if (slug === '__road') refreshRoadsAround(i); else renderTile(i);
  neighbors(i).forEach(updateWarn); updateWarn(i);
  updateHUD(); save();
}
function bulldoze(i) {
  const t = ST.tiles[i]; if (!t) return;
  const c = catBySlug.get(t.slug);
  ST.money += (c?.cost||0) * 1e6 * .3;
  ST.tiles[i] = null;
  renderTile(i);
  if (c && t.slug==='__road') neighbors(i).forEach(n => { if (isRoad(n)) renderTile(n); });
  neighbors(i).forEach(updateWarn);
  updateHUD(); save();
}
function inspect(i) {
  const t = ST.tiles[i];
  if (!t) { $('#hover-info').textContent = 'Empty tile.'; return; }
  const c = catBySlug.get(t.slug);
  const conn = t.slug==='__road' || isConnected(i);
  const bits = [];
  if (c.homes) bits.push(`${c.homes} homes`);
  if (c.beds) bits.push(`${c.beds} student beds`);
  if (c.jobs) bits.push(`${c.jobs} jobs`);
  if (c.liv) bits.push(`livability ${c.liv>0?'+':''}${c.liv}`);
  if (c.green) bits.push(`green +${c.green}`);
  if (c.calm) bits.push(`calms tension`);
  $('#hover-info').textContent = `${c.name} — ${bits.join(' · ')||'infrastructure'} · upkeep $${(c.upkeep||0)}/mo${conn?'':' · ⚠ NO ROAD ACCESS — inactive'}`;
}

function resize() { const c=renderer.domElement, w=c.clientWidth, h=c.clientHeight;
  if (c.width!==w||c.height!==h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();} }
const clock = new THREE.Clock();
let simAcc = 0, speed = 1;                    // months per 1.6s at speed 1
function animate() {
  requestAnimationFrame(animate);
  resize();
  const dt = Math.min(.05, clock.getDelta());
  // WASD pan
  const pv = (keys['w']||keys['arrowup']?-1:0) + (keys['s']||keys['arrowdown']?1:0);
  const ph2 = (keys['a']||keys['arrowleft']?-1:0) + (keys['d']||keys['arrowright']?1:0);
  if (pv||ph2) { const sp = dist*.9*dt, sin=Math.sin(theta), cos=Math.cos(theta);
    target.x += (ph2*cos - pv*sin)*sp; target.z += (pv*cos + ph2*sin)*sp;
    target.x = clamp(target.x,-HALF-20,HALF+20); target.z = clamp(target.z,-HALF-40,HALF+20); }
  if (ST && running()) { simAcc += dt * speed; while (simAcc >= 1.6) { simAcc -= 1.6; tick(); } }
  const cp = Math.cos(phi);
  camera.position.set(target.x + dist*cp*Math.sin(theta), target.y + dist*Math.sin(phi), target.z + dist*cp*Math.cos(theta));
  camera.lookAt(target);
  renderer.render(scene, camera);
}
const running = () => speed > 0 && $('#advisor').classList.contains('hidden') && !anyPanelOpen();
const anyPanelOpen = () => ['panel-goals','panel-ledger','panel-notes','panel-report'].some(id => !$('#'+id).classList.contains('hidden'));

/* =================== PALETTE & TOOLS =================== */
let activeTab = 'Housing', tool = null;
function renderPalette() {
  $('#palette-tabs').innerHTML = TABS.map(t => `<button class="${t===activeTab?'active':''}" data-tab="${t}">${t}</button>`).join('');
  $$('#palette-tabs button').forEach(b => b.onclick = () => { activeTab = b.dataset.tab; renderPalette(); });
  const items = CATALOG.filter(c => c.tab === activeTab);
  $('#palette-items').innerHTML = items.map(c => {
    const bits = [];
    if (c.homes) bits.push(`${c.homes} homes`); if (c.beds) bits.push(`${c.beds} beds`);
    if (c.jobs) bits.push(`${c.jobs} jobs`); if (c.liv) bits.push(`liv ${c.liv>0?'+':''}${c.liv}`);
    if (c.green) bits.push(`green +${c.green}`); if (c.calm) bits.push('calming');
    const cost = c.cost * ((c.slug==='__road'||c.tab==='Green') ? 1 : (ST?.costMod||1));
    return `<button class="pal-item ${ghostSlug===c.slug?'active':''}" data-slug="${c.slug}" title="${c.note||''}">
      <span><b>${c.name}</b><small>${bits.join(' · ')||'infrastructure'}</small></span>
      <span class="cost">$${cost.toFixed(2)}M</span></button>`;
  }).join('');
  $$('.pal-item').forEach(b => b.onclick = () => {
    selectTool(null);
    if (ghostSlug === b.dataset.slug) { setGhost(null); } else { setGhost(b.dataset.slug); }
    renderPalette();
    const c = catBySlug.get(b.dataset.slug);
    $('#hover-info').textContent = ghostSlug ? `${c.name}: ${c.note || 'click a tile to place · R rotates · Esc cancels'}` : '';
  });
}
function selectTool(t) {
  tool = t;
  if (t) setGhost(null);
  $('#tool-bulldoze').classList.toggle('active', t==='bulldoze');
  $('#tool-inspect').classList.toggle('active', t==='inspect');
  if (t) renderPalette();
}
$('#tool-bulldoze').onclick = () => selectTool(tool==='bulldoze'?null:'bulldoze');
$('#tool-inspect').onclick = () => selectTool(tool==='inspect'?null:'inspect');

/* =================== TIME CONTROLS =================== */
function setSpeed(v) {
  speed = v;
  $('#t-pause').classList.toggle('active', v===0);
  $('#t-play').classList.toggle('active', v===1);
  $('#t-fast').classList.toggle('active', v===3);
}
$('#t-pause').onclick = () => setSpeed(0);
$('#t-play').onclick = () => setSpeed(1);
$('#t-fast').onclick = () => setSpeed(3);

/* =================== ADVISOR =================== */
const briefQueue = [];
let activeBrief = null;
function checkBriefings(stats) {
  BRIEFINGS.forEach(b => {
    if (ST.firedBriefings.includes(b.id)) return;
    const due = (b.at != null && ST.monthIdx >= b.at) || (b.cond && b.cond(stats));
    if (due) { ST.firedBriefings.push(b.id); briefQueue.push(b.id); }
  });
  if (!activeBrief && briefQueue.length) showBadge();
}
function showBadge() {
  $('#adv-badge-count').textContent = briefQueue.length;
  $('#advisor-badge').classList.remove('hidden');
}
$('#advisor-badge').onclick = () => { $('#advisor-badge').classList.add('hidden'); openBrief(briefQueue.shift()); };
function openBrief(id) {
  const b = BRIEFINGS.find(x => x.id === id); if (!b) return;
  activeBrief = b;
  $('#adv-title').textContent = b.title;
  $('#adv-body').innerHTML = `<p>${b.body}</p>${b.concept ? `<div class="concept">${b.concept}</div>` : ''}`;
  const act = $('#adv-actions'); act.innerHTML = '';
  if (b.choices) {
    b.choices.forEach(c => {
      const el = document.createElement('button'); el.className = 'choice';
      el.innerHTML = `<b>${c.label}</b><span>${c.detail}</span>`;
      el.onclick = () => { c.fx(ST); ST.notes.push({ title:b.title, choice:c.label, note:'' }); closeBrief(); toast(`Policy recorded: ${c.label}`); };
      act.append(el);
    });
  } else {
    if (b.ask) act.innerHTML = `<label style="font-size:.8rem;font-weight:600;color:var(--teal)">${b.ask}<textarea id="brief-note" rows="3" style="margin-top:6px"></textarea></label>`;
    const ok = document.createElement('button'); ok.className = 'choice'; ok.innerHTML = '<b>Noted — back to the map</b>';
    ok.onclick = () => { ST.notes.push({ title:b.title, choice: b.ask ? 'Reflection' : 'Briefing read', note: $('#brief-note')?.value.trim() || '' }); closeBrief(); };
    act.append(ok);
  }
  $('#advisor').classList.remove('hidden');
}
function closeBrief() {
  activeBrief = null;
  $('#advisor').classList.add('hidden');
  save(); updateHUD();
  if (briefQueue.length) showBadge();
}
$('#advisor-close').onclick = () => { if (activeBrief) { ST.notes.push({ title:activeBrief.title, choice:'Dismissed', note:'' }); } closeBrief(); };

/* =================== PANELS =================== */
$$('[data-close]').forEach(b => b.onclick = () => $('#'+b.dataset.close).classList.add('hidden'));
$('#btn-goals').onclick = () => { renderGoals(); $('#panel-goals').classList.remove('hidden'); };
$('#btn-ledger').onclick = () => { $('#panel-ledger').classList.remove('hidden'); drawTrends(); };
$('#btn-notes').onclick = () => { renderNotes(); $('#panel-notes').classList.remove('hidden'); };
function renderGoals() {
  const s = scn(), st = computeStats();
  $('#goals-scenario').textContent = s.name + ' — ' + s.diff;
  if (!s.goals.length) { $('#goals-list').innerHTML = '<p style="padding:16px 0;color:var(--ink-soft)">Sandbox has no review board. Build freely.</p>'; return; }
  $('#goals-list').innerHTML = s.goals.map(g => {
    const ok = g.test(st);
    return `<div class="goal-row"><span class="g-ic">${g.icon}</span>
      <span><b>${g.label}</b><small>${g.detail}</small></span>
      <span class="g-status ${ok?'ok':(ST.monthIdx>90?'no':'mid')}">${ok?'On track':'Not yet'}</span></div>`;
  }).join('');
}
function renderNotes() {
  $('#notes-list').innerHTML = ST.notes.length ? ST.notes.map(n => `
    <div class="n-entry"><h4>${n.title}</h4><p class="n-choice">${n.choice}</p>
    ${n.note ? `<p class="n-note">${escapeHtml(n.note)}</p>` : ''}</div>`).join('')
    : '<p style="padding:14px 0;color:var(--ink-soft)">Advisor briefings and your responses will collect here.</p>';
}
function drawTrends() {
  const c = $('#trend-canvas'), ctx = c.getContext('2d'), W = c.width, H = c.height;
  ctx.fillStyle = '#f6f0e2'; ctx.fillRect(0,0,W,H);
  const h = ST.history; if (h.length < 2) { ctx.fillStyle='#3d5a60'; ctx.font='14px Inter'; ctx.fillText('Let a few months pass first.', 20, 30); return; }
  const P = 34, iw = W-P*2, ih = H-P*2;
  // september markers
  ctx.strokeStyle = 'rgba(20,52,59,.12)';
  for (let m=0; m<h.length; m++) if ((7+m+1)%12===8) { const x = P + m/(h.length-1)*iw; ctx.beginPath(); ctx.moveTo(x,P); ctx.lineTo(x,H-P); ctx.stroke(); }
  const series = [
    { k:'rent',    color:'#c9402f', max:2400 },
    { k:'burden',  color:'#db7a32', max:100 },
    { k:'pop',     color:'#0b6e66', max: Math.max(400, ...h.map(p=>p.pop))*1.15 },
    { k:'tension', color:'#765a9e', max:100 },
  ];
  series.forEach(sr => {
    ctx.strokeStyle = sr.color; ctx.lineWidth = 2.2; ctx.beginPath();
    h.forEach((p,mi) => { const x = P + mi/(h.length-1)*iw, y = H-P - clamp(p[sr.k]/sr.max,0,1)*ih;
      mi ? ctx.lineTo(x,y) : ctx.moveTo(x,y); });
    ctx.stroke();
  });
  ctx.fillStyle = '#3d5a60'; ctx.font = '12px Inter';
  ctx.fillText('Year 1', P, H-12); ctx.fillText('Year ' + Math.ceil(h.length/12), W-P-42, H-12);
}

/* =================== REPORT =================== */
const gradeOf = ok => ok ? 'A' : 'C';
function letterFor(v, bands) { for (const [g, t] of bands) if (v >= t) return g; return 'F'; }
function showReport() {
  ST.reportDone = true; setSpeed(0); save();
  const s = scn(), st = computeStats();
  const met = s.goals.filter(g => g.test(st)).length;
  const grades = [
    { label:'Affordability', g: letterFor(100-st.burden, [['A',65],['B',55],['C',45],['D',30]]) },
    { label:'Housing supply', g: letterFor(st.homes*2.1, [['A',1400],['B',1000],['C',650],['D',300]]) },
    { label:'Town–gown', g: letterFor(100-ST.tension, [['A',70],['B',55],['C',40],['D',25]]) },
    { label:'Livability', g: letterFor(st.livability, [['A',60],['B',45],['C',32],['D',20]]) },
    { label:'Budget', g: ST.money > 4e6 ? 'A' : ST.money > 0 ? 'B' : 'F' },
  ];
  let verdict;
  if (met === s.goals.length) verdict = `The review board is, frankly, surprised. Every goal met. The chair reads your numbers twice, then asks whether you would consider a larger city.`;
  else if (met >= s.goals.length-1) verdict = `${met} of ${s.goals.length} goals met. The board's report is warm, with one pointed paragraph about the goal that slipped — read your trends and you can name the year it got away.`;
  else if (met >= 2) verdict = `${met} of ${s.goals.length} goals met. A mixed decade: real things got built, and real people are still paying for what didn't. The dissenting board member's line: "The town survived the university. It has not yet decided to thrive with it."`;
  else verdict = `${met} of ${s.goals.length} goals met. The board is polite the way review boards are when they have already drafted the harder letter. Every city gets another decade, though — and yours now knows exactly what the levers do.`;
  $('#report-title').textContent = 'The Ten-Year Review — ' + s.name;
  $('#report-body').innerHTML = `<p>${verdict}</p>
    <div class="grades">${grades.map(g=>`<div class="grade"><b>${g.g}</b><span>${g.label}</span></div>`).join('')}</div>
    <p>Final numbers: rent <b>$${ST.rent.toLocaleString()}</b> · cost-burden <b>${st.burden}%</b> · residents <b>${st.pop.toLocaleString()}</b> · tension <b>${Math.round(ST.tension)}</b> · livability <b>${st.livability}</b> · treasury <b>${fmtM(ST.money)}</b>${ST.policies.length ? ` · policies: ${ST.policies.join(', ')}` : ''}</p>`;
  $('#report-reflect').innerHTML = [
    'Story Mode asks what one renter should do; City Mode asked what a town should do. Which felt harder, and why?',
    'Name the single decision that most changed your city\'s trajectory. When did you realize it?',
    'What does this model leave out that a real city would have to face?',
  ].map((q,i)=>`<label><span>${q}</span><textarea id="rep-${i}" rows="3"></textarea></label>`).join('');
  $('#panel-report').classList.remove('hidden');
}
$('#btn-keep-playing').onclick = () => { ST.sandboxContinue = true; $('#panel-report').classList.add('hidden'); setSpeed(1); save(); };
$('#btn-export-report').onclick = () => exportReport(true);
$('#btn-export-now').onclick = () => exportReport(false);

function escapeHtml(v){return String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function exportReport(final) {
  const s = scn(), st = computeStats();
  const reflections = final ? [0,1,2].map(i => ({ q: $(`#rep-${i}`)?.previousElementSibling?.textContent || $(`#rep-${i}`)?.parentElement?.querySelector('span')?.textContent || '', a: $(`#rep-${i}`)?.value.trim() || '' })).filter(r=>r.a) : [];
  const trend = $('#trend-canvas'); drawTrends();
  const trendImg = trend.toDataURL('image/png');
  const html = `<!doctype html><meta charset="utf-8"><title>Maple Falls — Ten-Year Plan Report</title>
<style>body{font-family:Georgia,serif;max-width:840px;margin:48px auto;padding:0 20px;line-height:1.6;color:#14343b}
h1{font-size:2rem;border-bottom:4px solid #0b6e66;padding-bottom:10px}h2{color:#0b6e66;margin-top:2rem}
.meta{display:flex;gap:12px;flex-wrap:wrap;font-family:Arial,sans-serif;font-size:.84rem}
.meta span{border:1px solid #14343b;border-radius:999px;padding:5px 13px}
img{max-width:100%;border:1px solid #ccc;border-radius:8px}
.entry{border-left:4px solid #c99743;padding-left:16px;margin:1.2rem 0}
.entry h3{margin:0 0 3px;font-size:1rem}.choice{font-family:Arial,sans-serif;font-size:.82rem;color:#0b6e66;font-weight:700}
.note{font-style:italic}@media print{body{margin:20px auto}}</style>
<h1>Maple Falls — The Ten-Year Plan</h1>
<p>Scenario: <b>${s.name}</b> · ${final ? 'Final report' : 'Interim report, ' + $('#s-date').textContent} · exported ${new Date().toLocaleDateString()}</p>
<div class="meta"><span>Rent $${ST.rent.toLocaleString()}</span><span>Cost-burden ${st.burden}%</span><span>Residents ${st.pop.toLocaleString()}</span><span>Students ${ST.enroll.toLocaleString()} (${Math.round(st.overflow)} in town)</span><span>Tension ${Math.round(ST.tension)}</span><span>Livability ${st.livability}</span><span>Treasury ${fmtM(ST.money)}</span></div>
${ST.policies.length?`<h2>Policies enacted</h2><p>${ST.policies.join(' · ')}</p>`:''}
<h2>Ten-year trends</h2><img src="${trendImg}" alt="trend chart">
<h2>Advisor briefings & notes</h2>
${ST.notes.map(n=>`<div class="entry"><h3>${escapeHtml(n.title)}</h3><p class="choice">${escapeHtml(n.choice)}</p>${n.note?`<p class="note">${escapeHtml(n.note)}</p>`:''}</div>`).join('')||'<p>None yet.</p>'}
${reflections.length?`<h2>Final reflections</h2>${reflections.map(r=>`<div class="entry"><p class="choice">${escapeHtml(r.q)}</p><p class="note">${escapeHtml(r.a)}</p></div>`).join('')}`:''}
<p style="margin-top:2.5rem;font-size:.8rem;color:#3d5a60">Generated locally by Lease on Life — City Mode. No data left your browser.</p>`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([html], {type:'text/html'}));
  a.download = 'maple-falls-ten-year-plan.html'; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href), 500);
  toast('Report downloaded.');
}

/* =================== STARTER TOWN =================== */
function seedTown() {
  const mid = Math.floor(GRID/2);
  const set = (x, z, slug, rot=0) => { const i = z*GRID+x; if (!ST.tiles[i]) ST.tiles[i] = { slug, rot }; };
  for (let z=2; z<GRID-2; z++) set(mid, z, '__road');           // main street N-S
  for (let x=4; x<GRID-4; x++) set(x, mid, '__road');           // cross street E-W
  set(mid-1, 4, 'brick-townhouse'); set(mid+1, 4, 'brick-townhouse');
  set(mid-1, 6, 'brownstone'); set(mid+1, 6, 'plaster-cottage');
  set(mid-1, mid-1, 'corner-store'); set(mid+1, mid+1, 'cafe-terrace');
  set(mid+2, mid-1, 'park-lawn'); set(mid-2, mid+1, 'park-tree');
  set(mid-1, mid+3, 'brick-townhouse'); set(mid+1, mid+3, 'brick-townhouse');
  set(mid+2, mid+2, 'apartment-block'); set(mid-2, 5, 'plaster-cottage'); set(mid+2, 7, 'plaster-cottage');
}

/* =================== BOOT =================== */
function renderScenarios() {
  $('#scenario-list').innerHTML = SCENARIOS.map(s => `
    <button class="scn" data-id="${s.id}">
      <span class="diff">${s.diff}</span>
      <h3>${s.name}</h3>
      <p>${s.desc}</p>
      <span class="diff">${s.goals.length ? s.goals.length + ' goals · 10 years' : 'endless'}</span>
    </button>`).join('');
  $$('.scn').forEach(b => b.onclick = () => startCity(b.dataset.id, true));
}
function startCity(id, fresh) {
  const s = SCENARIOS.find(x => x.id === id);
  if (fresh) { ST = freshState(s); seedTown(); }
  $('#scenario-screen').classList.remove('show'); $('#scenario-screen').classList.add('hidden');
  $('#city-game').classList.remove('hidden');
  for (let i=0;i<GRID*GRID;i++) if (ST.tiles[i]) renderTile(i);
  refreshAllWarns();
  renderPalette(); updateHUD(); setSpeed(1);
  checkBriefings(computeStats());
  save();
}
renderScenarios();
initThree();
try {
  const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (saved?.tiles) {
    $('#btn-city-continue').classList.remove('hidden');
    $('#btn-city-continue').onclick = () => { ST = saved; startCity(saved.scenario, false); };
  }
} catch {}
window.__city = { get ST(){return ST;}, computeStats, tick, startCity, tryPlace, setSpeed, showReport, get speed(){return speed;},
  probe(cx, cy){ resize(); const cp=Math.cos(phi);
    camera.position.set(target.x+dist*cp*Math.sin(theta), target.y+dist*Math.sin(phi), target.z+dist*cp*Math.cos(theta));
    camera.lookAt(target); camera.updateMatrixWorld(true);
    const v = pointerWorld({clientX:cx, clientY:cy}); if (!v) return null;
    const i = tileAt(v.x, v.z); return { world:[+v.x.toFixed(1), +v.z.toFixed(1)], tile:i, content: i>=0 ? ST.tiles[i] : 'off-grid' }; } };
})();
