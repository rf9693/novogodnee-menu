/* Живой 3D-стол для «Новогоднего меню». three.js r128 (глобальный THREE), без сети.
   Сцена создаётся один раз; renderTable() зовёт Table3D.sync(...) на каждое изменение.
   Названия блюд выводятся только через textContent. */
(function(){
'use strict';
const T = window.THREE;
const api = { supported:false, mounted:false };
window.Table3D = api;
if(!T || !T.OrbitControls) return;

try{
  const c = document.createElement('canvas');
  api.supported = !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
}catch(e){ api.supported = false; }
if(!api.supported) return;

const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAT_COLORS = { appetizers:'#C6403C', salads:'#5A8F4A', mains:'#F2762E', desserts:'#D9B45B', drinks:'#6B8FB0' };
const CAT_ORDER = ['appetizers','salads','mains','desserts','drinks'];

let renderer, scene, camera, controls, clock, container, labelsEl, emptyEl, captionEl;
let tableGroup, chairsGroup, platesGroup, treeBulbs = [], garlandBulbs = [], candles = [], steamSprites = [];
let snow, raycaster, pointer, hovered = null, party = false, autoMotion = !reduceMotion;
let lastInteraction = 0, visible = true, running = false, rafId = 0;
const dishes = new Map(); // id -> {group,label,target:Vector3,born,dying,data}
let tableSX = 1.35, tableR = 1.55, guestsShown = 0, firstSync = true;

/* ---------- текстуры, нарисованные на canvas ---------- */
function canvasTex(w, h, draw){
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
  return t;
}
const glowTex = canvasTex(64, 64, (g, w, h)=>{
  const r = g.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,240,200,.85)');
  r.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});
const steamTex = canvasTex(64, 64, (g, w, h)=>{
  const r = g.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
  r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});
function clothTex(){
  const t = canvasTex(256, 256, (g, w, h)=>{
    g.fillStyle = '#F7EFDD'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(217,180,91,.22)'; g.lineWidth = 1;
    for(let i=-w; i<w*2; i+=32){ g.beginPath(); g.moveTo(i, 0); g.lineTo(i+h, h); g.stroke(); g.beginPath(); g.moveTo(i, h); g.lineTo(i+h, 0); g.stroke(); }
    for(let i=0; i<3000; i++){ g.fillStyle = `rgba(120,100,60,${Math.random()*.05})`; g.fillRect(Math.random()*w, Math.random()*h, 1, 1); }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 4);
  return t;
}
function woodTex(){
  const t = canvasTex(512, 512, (g, w, h)=>{
    g.fillStyle = '#3a271b'; g.fillRect(0, 0, w, h);
    for(let y=0; y<h; y+=64){
      g.fillStyle = (y/64)%2 ? '#402c1f' : '#36241a'; g.fillRect(0, y, w, 62);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y+62, w, 2);
      for(let k=0; k<40; k++){ g.fillStyle = `rgba(255,220,180,${Math.random()*.04})`; g.fillRect(0, y+Math.random()*60, w, 1); }
    }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(6, 6);
  return t;
}
function skyTex(){
  return canvasTex(256, 256, (g, w, h)=>{
    const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, '#0a1630'); l.addColorStop(.7, '#1d3a5e'); l.addColorStop(1, '#3d5a78');
    g.fillStyle = l; g.fillRect(0, 0, w, h);
    for(let i=0; i<70; i++){ g.fillStyle = `rgba(255,255,255,${.3+Math.random()*.6})`; g.fillRect(Math.random()*w, Math.random()*h*.6, 1.2, 1.2); }
    g.fillStyle = '#e9eef5'; g.beginPath(); g.arc(w*.78, h*.2, 14, 0, Math.PI*2); g.fill();
    g.fillStyle = '#122a44';
    for(let x=0; x<w; x+=18){ const hh = 30 + Math.random()*55; g.fillRect(x, h-hh, 16, hh); }
    for(let i=0; i<60; i++){ g.fillStyle = Math.random()<.5 ? '#F2C66B' : '#F7EFDD'; g.fillRect(Math.random()*w, h-Math.random()*70, 2, 3); }
  });
}

/* ---------- материалы ---------- */
const M = {};
function mat(key, opts){ return M[key] || (M[key] = new T.MeshStandardMaterial(opts)); }
const std = (color, rough = .6, metal = 0, extra = {}) => new T.MeshStandardMaterial(Object.assign({ color, roughness:rough, metalness:metal }, extra));

function mesh(geo, material, cast = true, recv = false){
  const m = new T.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = recv; return m;
}
function lathe(points, segs = 40){
  return new T.LatheGeometry(points.map(p=>new T.Vector2(p[0], p[1])), segs);
}

/* ---------- посуда и еда ---------- */
function makePlate(color){
  const g = new T.Group();
  const charger = mesh(new T.CylinderGeometry(.27, .27, .01, 40), std(color || '#D9B45B', .35, .5), false, true);
  charger.position.y = .005; g.add(charger);
  const plate = mesh(lathe([[0, 0], [.16, 0], [.18, .008], [.225, .028], [.232, .032], [.228, .034], [.17, .014], [0, .012]]), mat('porcelain', { color:'#fbf8f1', roughness:.25, metalness:0 }), true, true);
  plate.position.y = .012; g.add(plate);
  const rim = mesh(new T.TorusGeometry(.229, .004, 6, 48), mat('gold', { color:'#D9B45B', roughness:.25, metalness:.9 }), false);
  rim.rotation.x = -Math.PI/2; rim.position.y = .046; g.add(rim);
  return g;
}
function bowl(color = '#fbf8f1', r = .15, h = .09){
  return mesh(lathe([[0, 0], [r*.55, 0], [r*.62, .01], [r, h], [r*.96, h], [r*.58, .02], [0, .02]]), std(color, .3), true, true);
}
function mound(color, r = .13, h = .08, y = .03){
  const s = mesh(new T.SphereGeometry(1, 24, 14, 0, Math.PI*2, 0, Math.PI/2), std(color, .85));
  s.scale.set(r, h, r); s.position.y = y; return s;
}
function dots(g, n, color, rad, y, spread, size = .012){
  const geo = new T.SphereGeometry(size, 8, 6), m = std(color, .5);
  for(let i=0; i<n; i++){
    const a = Math.random()*Math.PI*2, d = Math.sqrt(Math.random())*spread;
    const s = mesh(geo, m, false); s.position.set(Math.cos(a)*d, y + Math.random()*.01, Math.sin(a)*d); g.add(s);
  }
}
function saladBowl(top, garnish){
  const g = new T.Group();
  const b = bowl('#fbf8f1', .16, .085); b.position.y = .03; g.add(b);
  g.add(mound(top, .135, .075, .1));
  if(garnish) dots(g, 14, garnish, 0, .15, .09);
  const dill = std('#3f7a3a', .8);
  for(let i=0; i<4; i++){ const l = mesh(new T.ConeGeometry(.012, .05, 5), dill, false); l.position.set((Math.random()-.5)*.08, .175, (Math.random()-.5)*.08); l.rotation.z = Math.random(); g.add(l); }
  return g;
}
function layered(layers, r = .14){
  const g = new T.Group(); let y = .045;
  layers.forEach(([c, h])=>{ const m = mesh(new T.CylinderGeometry(r, r*1.02, h, 32), std(c, .85)); m.position.y = y + h/2; y += h; g.add(m); });
  return { g, top:y };
}
function makeFood(d){
  const n = (d.name || '').toLowerCase().replace(/ё/g, 'е');
  const cat = d.category;
  const g = new T.Group();
  let hot = false;
  if(/оливье/.test(n)){ g.add(saladBowl('#EBD9A8', '#6fa344')); }
  else if(/шуб/.test(n)){ const { g:l, top } = layered([['#c9b28a', .02], ['#8c5a3c', .02], ['#d4a05a', .02], ['#7B2D4F', .03]]); g.add(l); dots(g, 18, '#fff7e6', 0, top, .1, .008); }
  else if(/мимоз/.test(n)){ const { g:l, top } = layered([['#f1e7c8', .03], ['#e0a85c', .02], ['#E8C547', .03]]); g.add(l); dots(g, 8, '#3f7a3a', 0, top, .1, .01); }
  else if(/винегрет/.test(n)){ g.add(saladBowl('#8E2A3A', '#d9c36a')); }
  else if(/нарезк|колбас|мясн/.test(n)){
    const cols = ['#B5404A', '#D98A8A', '#9c3b35'];
    for(let i=0; i<10; i++){ const a = i/10*Math.PI*2; const s = mesh(new T.CylinderGeometry(.05, .05, .008, 20), std(cols[i%3], .55)); s.position.set(Math.cos(a)*.12, .05 + i*.002, Math.sin(a)*.12); s.rotation.set(.25, 0, .25*Math.sin(a)); g.add(s); }
  }
  else if(/икр|бутерброд|канапе|тарталет/.test(n)){
    for(let i=0; i<6; i++){ const a = i/6*Math.PI*2; const b = mesh(new T.BoxGeometry(.08, .025, .06), std('#E9C98F', .9)); b.position.set(Math.cos(a)*.13, .06, Math.sin(a)*.13); b.rotation.y = -a; g.add(b);
      const c = mesh(new T.BoxGeometry(.07, .008, .05), std('#d23a1c', .2, 0, { emissive:'#3a0800' })); c.position.set(Math.cos(a)*.13, .077, Math.sin(a)*.13); c.rotation.y = -a; g.add(c); }
  }
  else if(/сыр/.test(n)){
    const w = mesh(new T.CylinderGeometry(.1, .1, .07, 24, 1, false, 0, Math.PI*1.6), std('#f0d27a', .7)); w.position.set(-.05, .08, 0); g.add(w);
    for(let i=0; i<7; i++){ const c = mesh(new T.BoxGeometry(.035, .035, .035), std(i%2 ? '#f7e7b0' : '#e6b84d', .7)); c.position.set(.06 + (i%3)*.04, .065, -.07 + Math.floor(i/3)*.05); c.rotation.y = i; g.add(c); }
    dots(g, 6, '#5b2a4a', 0, .06, .16, .016);
  }
  else if(/утк|кур|индей|гус|птиц/.test(n) || (cat==='mains' && !/мяс|котлет|рыб/.test(n))){
    const body = mesh(new T.SphereGeometry(1, 28, 18), std('#A0592A', .38, .05, { emissive:'#2a0e02' })); body.scale.set(.16, .09, .11); body.position.y = .1; g.add(body);
    [-1, 1].forEach(s=>{ const leg = mesh(new T.SphereGeometry(1, 16, 10), std('#94501f', .4)); leg.scale.set(.06, .04, .04); leg.position.set(.13, .1, s*.07); g.add(leg); });
    for(let i=0; i<5; i++){ const a = i/5*Math.PI*2 + .3; const ap = mesh(new T.SphereGeometry(.03, 14, 10), std(i%2 ? '#c8352b' : '#e3b23c', .45)); ap.position.set(Math.cos(a)*.17, .06, Math.sin(a)*.17); g.add(ap); }
    hot = true;
  }
  else if(/мяс|котлет|стейк|запеканк/.test(n)){
    for(let i=0; i<4; i++){ const s = mesh(new T.BoxGeometry(.09, .03, .07), std('#c98a3a', .6, 0, { emissive:'#2a1200' })); s.position.set((i%2-.5)*.11, .06, (Math.floor(i/2)-.5)*.09); g.add(s);
      const cheese = mesh(new T.BoxGeometry(.085, .01, .065), std('#f0c060', .5)); cheese.position.copy(s.position).y += .02; g.add(cheese); }
    hot = true;
  }
  else if(/торт|наполеон|пирог|медовик/.test(n) || (cat==='desserts' && !/мандарин|фрукт|печень/.test(n))){
    const g2 = new T.Group();
    for(let i=0; i<6; i++){ const l = mesh(new T.CylinderGeometry(.15, .15, .022, 36, 1, false, 0, Math.PI*1.72), std(i%2 ? '#F7EFDD' : '#E3C48E', .8)); l.position.y = .055 + i*.022; g2.add(l); }
    dots(g2, 30, '#e8cf9c', 0, .19, .12, .01);
    g2.rotation.y = .8; g.add(g2);
  }
  else if(/мандарин|апельсин|фрукт/.test(n)){
    const b = bowl('#fbf8f1', .17, .07); b.position.y = .03; g.add(b);
    const om = std('#F2762E', .55);
    const pos = [[0, .09, 0], [.07, .08, .03], [-.07, .08, .03], [.02, .08, -.08], [-.04, .085, -.06], [.06, .08, -.05], [0, .15, .02], [-.03, .14, -.04]];
    pos.forEach(p=>{ const o = mesh(new T.SphereGeometry(.045, 18, 12), om); o.scale.y = .85; o.position.set(p[0], p[1], p[2]); g.add(o); });
    const leaf = mesh(new T.SphereGeometry(1, 8, 6), std('#2f6b3a', .6)); leaf.scale.set(.035, .006, .015); leaf.position.set(.01, .19, .02); leaf.rotation.y = .6; g.add(leaf);
  }
  else if(/печень|пряник/.test(n)){
    for(let i=0; i<7; i++){ const c = mesh(new T.CylinderGeometry(.045, .045, .012, 6), std('#b87333', .8)); c.position.set(Math.cos(i)*.11*(i%2+.4), .05 + i*.006, Math.sin(i)*.11*(i%2+.4)); c.rotation.x = .1; g.add(c); }
  }
  else if(/чай|кофе|какао/.test(n)){
    const pot = mesh(new T.SphereGeometry(.1, 24, 16), std('#fbf8f1', .25)); pot.scale.y = .8; pot.position.y = .12; g.add(pot);
    const lid = mesh(new T.SphereGeometry(.025, 12, 8), mat('gold', {})); lid.position.y = .2; g.add(lid);
    const sp = mesh(new T.CylinderGeometry(.012, .02, .1, 10), std('#fbf8f1', .25)); sp.position.set(.11, .14, 0); sp.rotation.z = -.9; g.add(sp);
    const lemon = mesh(new T.CylinderGeometry(.035, .035, .01, 16), std('#f2d24b', .5)); lemon.position.set(-.13, .05, .1); g.add(lemon);
    hot = true;
  }
  else if(/морс|компот|сок|лимонад|вода/.test(n)){
    const jug = mesh(lathe([[0, 0], [.08, 0], [.09, .04], [.075, .2], [.06, .26], [.07, .28], [0, .28]], 32), new T.MeshStandardMaterial({ color:'#ffffff', roughness:.05, metalness:0, transparent:true, opacity:.35 }), true);
    jug.position.y = .04; g.add(jug);
    const liq = mesh(lathe([[0, 0], [.075, 0], [.083, .04], [.07, .18], [0, .18]], 32), std(/морс|клюкв/.test(n) ? '#a3122a' : '#f0a23a', .2, 0, { transparent:true, opacity:.85 }), false);
    liq.position.y = .045; g.add(liq);
  }
  else if(cat==='drinks' || /шампан|вино|коньяк|водк|игрист/.test(n)){
    const bottle = mesh(lathe([[0, 0], [.055, 0], [.058, .02], [.058, .2], [.03, .27], [.017, .3], [.017, .36], [0, .36]], 32), std('#123a2a', .15, .3), true);
    bottle.position.y = .04; g.add(bottle);
    const foil = mesh(new T.CylinderGeometry(.02, .028, .09, 16), mat('gold', {})); foil.position.y = .36; g.add(foil);
    const label = mesh(new T.CylinderGeometry(.0595, .0595, .07, 32, 1, true), std('#F7EFDD', .7)); label.position.y = .14; g.add(label);
    [-1, 1].forEach(s=>{
      const fl = mesh(lathe([[0, 0], [.03, 0], [.03, .004], [.004, .01], [.004, .1], [.022, .13], [.026, .2], [0, .2]], 20), new T.MeshStandardMaterial({ color:'#ffffff', roughness:.05, transparent:true, opacity:.3 }), false);
      fl.position.set(.12, .03, s*.09); g.add(fl);
      const wine = mesh(new T.CylinderGeometry(.022, .016, .055, 14), std('#f3d27a', .1, 0, { transparent:true, opacity:.85, emissive:'#3a2a00' }), false);
      wine.position.set(.12, .175, s*.09); g.add(wine);
    });
  }
  else if(cat==='salads'){ g.add(saladBowl('#9cc27a', '#d9483b')); }
  else if(cat==='appetizers'){ dots(g, 10, '#d9483b', 0, .06, .14, .025); }
  else { const { g:l } = layered([['#E3C48E', .05]]); g.add(l); }
  return { g, hot };
}

/* ---------- сцена ---------- */
function build(){
  scene = new T.Scene();
  scene.background = new T.Color('#0b2019');
  scene.fog = new T.Fog('#0b2019', 9, 18);

  camera = new T.PerspectiveCamera(38, 2, .1, 60);
  camera.position.set(.2, 3.0, 5.5);

  scene.add(new T.HemisphereLight('#ffe6c4', '#0b2019', .28));
  const key = new T.SpotLight('#ffe2b8', 1.0, 14, .55, .6, 1.2);
  key.position.set(1.2, 6, 2.2); key.target.position.set(0, .7, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0004; key.shadow.camera.near = 2; key.shadow.camera.far = 12;
  scene.add(key, key.target);
  const rim = new T.DirectionalLight('#7fa6d6', .35); rim.position.set(-1, 3, -6); scene.add(rim);

  // пол и ковёр
  const floor = mesh(new T.CircleGeometry(12, 64), new T.MeshStandardMaterial({ map:woodTex(), roughness:.75 }), false, true);
  floor.rotation.x = -Math.PI/2; scene.add(floor);
  const rug = mesh(new T.CircleGeometry(1, 64), std('#3a1214', .95), false, true);
  rug.rotation.x = -Math.PI/2; rug.position.y = .005; rug.scale.set(3.6, 2.8, 1); scene.add(rug);
  const rugBorder = mesh(new T.RingGeometry(.93, .97, 64), std('#D9B45B', .8), false, true);
  rugBorder.rotation.x = -Math.PI/2; rugBorder.position.y = .007; rugBorder.scale.set(3.6, 2.8, 1); scene.add(rugBorder);

  // стена с окном
  const wall = mesh(new T.PlaneGeometry(16, 6), std('#163a2e', .95), false, true);
  wall.position.set(0, 3, -4.6); scene.add(wall);
  const win = mesh(new T.PlaneGeometry(3.4, 2.1), new T.MeshBasicMaterial({ map:skyTex() }), false);
  win.position.set(.6, 2.35, -4.58); scene.add(win);
  const frameM = std('#f2ead8', .6);
  [[0, 1.05, 3.55, .08], [0, -1.05, 3.55, .08], [-1.72, 0, .08, 2.2], [1.72, 0, .08, 2.2], [0, 0, .05, 2.1], [0, .2, 3.4, .05]].forEach(([x, y, w, h])=>{
    const f = mesh(new T.BoxGeometry(w, h, .08), frameM, false); f.position.set(.6 + x, 2.35 + y, -4.54); scene.add(f);
  });
  const sill = mesh(new T.BoxGeometry(3.8, .06, .3), frameM, false, true); sill.position.set(.6, 1.27, -4.45); scene.add(sill);

  // снег за окном
  const N = 260, sp = new Float32Array(N*3);
  for(let i=0; i<N; i++){ sp[i*3] = .6 + (Math.random()-.5)*3.3; sp[i*3+1] = 1.3 + Math.random()*2.1; sp[i*3+2] = -4.57 + Math.random()*.02; }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
  snow = new T.Points(sg, new T.PointsMaterial({ color:'#ffffff', size:.03, map:glowTex, transparent:true, depthWrite:false }));
  scene.add(snow);

  // гирлянда над окном: лампочка на каждую категорию меню, по кругу
  const pts = [];
  for(let i=0; i<=40; i++){ const t = i/40; pts.push(new T.Vector3(.6 - 2 + t*4, 3.42 - Math.sin(t*Math.PI)*.3, -4.48)); }
  scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color:'#2b1d12' })));
  for(let i=0; i<15; i++){
    const t = (i+.5)/15, cat = CAT_ORDER[i%5];
    const b = mesh(new T.SphereGeometry(.045, 12, 8), new T.MeshStandardMaterial({ color:CAT_COLORS[cat], emissive:CAT_COLORS[cat], emissiveIntensity:.15, roughness:.3 }), false);
    b.scale.y = 1.3; b.position.set(.6 - 2 + t*4, 3.35 - Math.sin(t*Math.PI)*.3, -4.45);
    b.userData = { cat, phase:i*.7 }; garlandBulbs.push(b); scene.add(b);
  }

  // ёлка
  const tree = new T.Group(); tree.position.set(-3.1, 0, -3.3); tree.userData.isTree = true;
  const trunk = mesh(new T.CylinderGeometry(.09, .12, .4, 12), std('#4a2e1c', .9)); trunk.position.y = .2; tree.add(trunk);
  const pot = mesh(new T.CylinderGeometry(.32, .26, .38, 24), std('#C6403C', .5)); pot.position.y = .19; tree.add(pot);
  const needles = std('#1f5a3a', .85);
  [[1.05, 1.0, .75], [.85, .9, 1.35], [.65, .8, 1.9], [.45, .7, 2.4]].forEach(([r, h, y])=>{
    const c = mesh(new T.ConeGeometry(r, h, 28, 1), needles); c.position.y = y; tree.add(c);
  });
  const bulbCols = ['#F2762E', '#D9B45B', '#C6403C', '#9fc7ff', '#ffffff'];
  for(let i=0; i<46; i++){
    const y = .45 + Math.random()*2.2, rr = (1 - (y - .4)/2.45)*1.0 + .02, a = Math.random()*Math.PI*2;
    const col = bulbCols[i%bulbCols.length];
    const b = mesh(new T.SphereGeometry(.035, 10, 8), new T.MeshStandardMaterial({ color:col, emissive:col, emissiveIntensity:.8, roughness:.3 }), false);
    b.position.set(Math.cos(a)*rr, y, Math.sin(a)*rr); b.userData.phase = Math.random()*6; tree.add(b); treeBulbs.push(b);
  }
  for(let i=0; i<10; i++){
    const y = .7 + Math.random()*1.6, rr = (1 - (y - .4)/2.45)*.95 + .05, a = Math.random()*Math.PI*2;
    const o = mesh(new T.SphereGeometry(.075, 18, 12), std(i%2 ? '#D9B45B' : '#C6403C', .2, .85)); o.position.set(Math.cos(a)*rr, y, Math.sin(a)*rr); tree.add(o);
  }
  const star = new T.Shape();
  for(let i=0; i<10; i++){ const r = i%2 ? .08 : .2, a = i/10*Math.PI*2 + Math.PI/2; const x = Math.cos(a)*r, y = Math.sin(a)*r; i ? star.lineTo(x, y) : star.moveTo(x, y); }
  const starM = mesh(new T.ExtrudeGeometry(star, { depth:.04, bevelEnabled:false }), new T.MeshStandardMaterial({ color:'#ffd66b', emissive:'#ffb703', emissiveIntensity:.9, metalness:.6, roughness:.3 }), false);
  starM.position.set(0, 2.92, -.02); tree.add(starM); tree.userData.star = starM;
  const treeGlow = new T.PointLight('#ffb36b', .6, 4, 2); treeGlow.position.set(.4, 1.4, .8); tree.add(treeGlow);
  scene.add(tree); api._tree = tree;

  // подарки под ёлкой
  [['#C6403C', .32, -2.4, -2.6], ['#D9B45B', .24, -2.75, -2.25], ['#5A8F4A', .2, -3.6, -2.5], ['#6B8FB0', .28, -2.3, -3.6]].forEach(([c, s, x, z], i)=>{
    const b = mesh(new T.BoxGeometry(s, s*.8, s), std(c, .6)); b.position.set(x, s*.4, z); b.rotation.y = i*.5; scene.add(b);
    const rib = mesh(new T.BoxGeometry(s*1.01, s*.81, s*.15), std('#f7efdd', .4, .3), false); rib.position.copy(b.position); rib.rotation.y = b.rotation.y; scene.add(rib);
  });

  // стол
  tableGroup = new T.Group(); scene.add(tableGroup);
  const top = mesh(new T.CylinderGeometry(1, 1, .06, 72), new T.MeshStandardMaterial({ map:clothTex(), roughness:.9 }), false, true);
  top.position.y = .75; tableGroup.add(top);
  const drape = mesh(new T.CylinderGeometry(1.0, 1.06, .38, 72, 1, true), new T.MeshStandardMaterial({ map:clothTex(), roughness:.9, side:T.DoubleSide }), true, true);
  drape.position.y = .59; tableGroup.add(drape);
  const hem = mesh(new T.TorusGeometry(1.06, .012, 6, 96), std('#D9B45B', .5, .5), false); hem.rotation.x = Math.PI/2; hem.position.y = .4; tableGroup.add(hem);
  const leg = mesh(new T.CylinderGeometry(.16, .3, .4, 24), std('#2a1c12', .7)); leg.position.y = .2; tableGroup.add(leg);
  tableGroup.userData.top = top;

  // дорожка и центр стола (не масштабируются вместе со скатертью)
  const centre = new T.Group(); centre.position.y = .78; scene.add(centre); api._centre = centre;
  const runner = mesh(new T.BoxGeometry(2.2, .004, .38), std('#C6403C', .85), false, true); centre.add(runner);
  const tray = mesh(new T.CylinderGeometry(.3, .3, .02, 40), mat('gold', { color:'#D9B45B', roughness:.25, metalness:.9 }), true, true); tray.position.y = .012; centre.add(tray);
  [[-.12, .26, .04], [.1, .36, -.06], [.02, .2, .13]].forEach(([x, h, z], i)=>{
    const c = mesh(new T.CylinderGeometry(.04, .045, h, 20), std('#f7efdd', .6)); c.position.set(x, .02 + h/2, z); centre.add(c);
    const flame = new T.Sprite(new T.SpriteMaterial({ map:glowTex, color:'#ffc067', transparent:true, depthWrite:false, blending:T.AdditiveBlending }));
    flame.scale.set(.09, .16, 1); flame.position.set(x, .02 + h + .06, z); centre.add(flame);
    const light = i===0 ? new T.PointLight('#ffb36b', .9, 3.5, 2) : null;
    if(light){ light.position.copy(flame.position); centre.add(light); }
    candles.push({ flame, light, phase:i*2.1 });
  });
  const spruce = std('#2b6b44', .85);
  for(let i=0; i<14; i++){
    const a = i/14*Math.PI*2, br = mesh(new T.ConeGeometry(.05, .32, 7), spruce);
    br.rotation.z = Math.PI/2; br.rotation.y = -a; br.position.set(Math.cos(a)*.36, .04, Math.sin(a)*.36); centre.add(br);
  }
  for(let i=0; i<6; i++){
    const a = i/6*Math.PI*2 + .3, o = mesh(new T.SphereGeometry(.04, 16, 10), std(i%2 ? '#D9B45B' : '#C6403C', .2, .85));
    o.position.set(Math.cos(a)*.42, .05, Math.sin(a)*.42); centre.add(o);
  }

  chairsGroup = new T.Group(); scene.add(chairsGroup);
  platesGroup = new T.Group(); scene.add(platesGroup);

  raycaster = new T.Raycaster(); pointer = new T.Vector2();
  clock = new T.Clock();
}

function makeChair(){
  const g = new T.Group(), wood = mat('chairWood', { color:'#4a2e1c', roughness:.7 }), seatM = mat('seat', { color:'#5e1a1d', roughness:.9 });
  const seat = mesh(new T.BoxGeometry(.42, .06, .42), seatM); seat.position.y = .45; g.add(seat);
  const back = mesh(new T.BoxGeometry(.42, .5, .05), wood); back.position.set(0, .72, -.2); g.add(back);
  [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]].forEach(([x, z])=>{ const l = mesh(new T.BoxGeometry(.04, .45, .04), wood); l.position.set(x, .225, z); g.add(l); });
  return g;
}
function layoutTable(nDishes, guests){
  tableR = 1.25 + Math.min(.6, Math.max(nDishes, guests*.8)*.045);
  tableSX = 1.35;
  tableGroup.scale.set(tableR*tableSX, 1, tableR);
  api._centre.children[0].scale.x = tableSX*tableR/1.1;
  const g = Math.max(2, Math.min(12, guests||2));
  if(g !== guestsShown){
    guestsShown = g;
    while(chairsGroup.children.length) chairsGroup.remove(chairsGroup.children[0]);
    for(let i=0; i<g; i++){
      const a = i/g*Math.PI*2 + Math.PI/g, c = makeChair();
      const rx = tableR*tableSX + .42, rz = tableR + .42;
      c.position.set(Math.cos(a)*rx, 0, Math.sin(a)*rz);
      c.rotation.y = Math.atan2(-Math.cos(a)*rx, -Math.sin(a)*rz); // сиденьем к столу, спинкой наружу
      chairsGroup.add(c);
    }
  }
}
function platePos(i, n){
  // эллипс внутри скатерти; при большом числе блюд — два кольца
  const rings = n > 14 ? 2 : 1;
  const outerN = rings===2 ? Math.ceil(n*.62) : n;
  const ring = i < outerN ? 0 : 1, k = ring ? i - outerN : i, cnt = ring ? n - outerN : outerN;
  const f = ring ? .5 : .74;
  const a = k/cnt*Math.PI*2 + (ring ? .3 : 0) - Math.PI/2;
  return new T.Vector3(Math.cos(a)*tableR*tableSX*f, .78, Math.sin(a)*tableR*f);
}

/* ---------- синхронизация с меню ---------- */
api.sync = function(list, st){
  if(!api.mounted) return;
  const guests = (st && st.room && st.room.guests) || 6;
  layoutTable(list.length, guests);
  const colorOf = {};
  ((st && st.participants) || []).forEach(p=>{ colorOf[p.id] = p.color; });
  const now = performance.now();
  const ids = new Set(list.map(d=>d.id));
  dishes.forEach((o, id)=>{ if(!ids.has(id) && !o.dying){ o.dying = now; o.label.remove(); } });
  list.forEach((d, i)=>{
    let o = dishes.get(d.id);
    const sig = [d.name, d.category, d.assignee, d.status].join('|');
    let rebuilt = false;
    if(o && o.sig !== sig){ platesGroup.remove(o.group); o.label.remove(); dishes.delete(d.id); o = null; rebuilt = true; }
    if(!o){
      const group = new T.Group();
      group.add(makePlate(d.assignee && colorOf[d.assignee]));
      const food = makeFood(d); food.g.position.y = .012; group.add(food.g);
      group.traverse(m=>{ m.userData.dishId = d.id; });
      const label = document.createElement('div');
      label.className = 't3d-label' + (d.status==='done' ? ' done' : '');
      label.style.setProperty('--c', CAT_COLORS[d.category] || '#F2762E');
      label.textContent = d.name + (d.status==='done' ? ' ✓' : '');
      label.addEventListener('click', ()=> window.openDishEditor && window.openDishEditor(d.id));
      labelsEl.appendChild(label);
      o = { group, label, sig, hot:food.hot, born:rebuilt ? now - 1000 : now + (firstSync ? i*90 : 0), steam:[] };
      if(food.hot){
        for(let k=0; k<5; k++){
          const s = new T.Sprite(new T.SpriteMaterial({ map:steamTex, transparent:true, depthWrite:false, opacity:0 }));
          s.userData.phase = k/5; group.add(s); o.steam.push(s);
        }
      }
      platesGroup.add(group); dishes.set(d.id, o);
    }
    o.target = platePos(i, list.length);
    o.label.title = d.name;
    if(!o.placed){ o.group.position.copy(o.target); o.placed = true; }
  });
  firstSync = false;
  emptyEl.style.display = list.length ? 'none' : '';
  const title = (st && st.room && st.room.title) || 'Новогодний стол';
  captionEl.textContent = `${title} · блюд: ${list.length} · гостей: ${guests}`;
  // лампочки гирлянды горят у категорий, где есть блюда
  const has = new Set(list.map(d=>d.category));
  garlandBulbs.forEach(b=>{ b.userData.on = has.has(b.userData.cat); });
  api.renderOnce();
};

/* ---------- кадр ---------- */
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3*Math.pow(t - 1, 3) + c1*Math.pow(t - 1, 2); };
function step(){
  const t = clock.getElapsedTime(), now = performance.now();
  // мягкое покачивание камеры, пока никто не трогает
  if(autoMotion && now - lastInteraction > 5000){
    const off = camera.position.clone().sub(controls.target);
    const sph = new T.Spherical().setFromVector3(off);
    const goal = Math.sin(t*.12)*.55;
    sph.theta += (goal - sph.theta)*.01;
    off.setFromSpherical(sph); camera.position.copy(controls.target).add(off);
  }
  controls.update();
  // блюда: прилёт, удаление, перестановка, наведение
  dishes.forEach((o, id)=>{
    const g = o.group;
    if(o.dying){
      const k = Math.min(1, (now - o.dying)/350); g.scale.setScalar(1 - k); if(k>=1){ platesGroup.remove(g); dishes.delete(id); } return;
    }
    g.position.x += (o.target.x - g.position.x)*.12;
    g.position.z += (o.target.z - g.position.z)*.12;
    const life = (now - o.born)/700;
    if(reduceMotion || life >= 1){ g.position.y += (o.target.y + (hovered===id ? .06 : 0) - g.position.y)*.2; g.scale.setScalar(1); }
    else if(life < 0){ g.position.y = o.target.y + 1.6; g.scale.setScalar(.001); }
    else { g.position.y = o.target.y + (1 - easeOutBack(life))*1.6*(1-life); g.scale.setScalar(Math.max(.001, easeOutBack(life))); }
    o.steam.forEach(s=>{
      const p = (t*.35 + s.userData.phase) % 1;
      s.position.set(Math.sin((p + s.userData.phase)*9)*.04, .2 + p*.45, 0);
      s.scale.setScalar(.08 + p*.18); s.material.opacity = Math.sin(p*Math.PI)*.35;
    });
  });
  // свечи
  candles.forEach(c=>{
    const f = .85 + Math.sin(t*9 + c.phase)*.06 + Math.sin(t*23 + c.phase*3)*.05 + (party ? .15 : 0);
    c.flame.scale.set(.09*f, .16*f, 1);
    if(c.light) c.light.intensity = .9*f;
  });
  treeBulbs.forEach((b, i)=>{
    b.material.emissiveIntensity = party ? (Math.sin(t*6 + i*.9) > 0 ? 1.6 : .1) : .55 + Math.sin(t*1.7 + b.userData.phase)*.35;
  });
  if(api._tree) api._tree.userData.star.rotation.y = party ? t*2 : Math.sin(t*.5)*.3;
  garlandBulbs.forEach((b, i)=>{
    b.material.emissiveIntensity = b.userData.on ? (party ? (Math.floor(t*4) % 3 === i % 3 ? 2 : .3) : 1.1 + Math.sin(t*2 + b.userData.phase)*.3) : .06;
  });
  // снег
  const pa = snow.geometry.attributes.position;
  for(let i=0; i<pa.count; i++){
    let y = pa.getY(i) - .006 - (i%5)*.001; if(y < 1.3) y = 3.4;
    pa.setY(i, y); pa.setX(i, pa.getX(i) + Math.sin(t + i)*.0007);
  }
  pa.needsUpdate = true;
  renderer.render(scene, camera);
  placeLabels();
}
const v3 = new T.Vector3();
/* Подписи не должны наезжать друг на друга. Ближние к камере и выбранная ставятся первыми;
   следующая пробует сдвинуться вверх на 1–2 строки, а если места нет — сворачивается в точку
   цвета категории. Полное название точки видно по нажатию (подсветка) и в меню ниже. */
let compactW = -1;
function placeLabels(){
  const w = container.clientWidth, h = container.clientHeight;
  const compact = w < 560;
  if(compact !== (compactW === 1)){ compactW = compact ? 1 : 0; container.classList.toggle('t3d-compact', compact); dishes.forEach(o=>{ o.lw = 0; }); }
  const items = [];
  dishes.forEach((o, id)=>{
    if(o.dying) return;
    v3.copy(o.group.position); v3.y += .42; v3.project(camera);
    const vis = v3.z < 1 && (performance.now() - o.born) > 500;
    if(!o.lw && o.label.offsetWidth){
      const wasDot = o.label.classList.contains('dot'); o.label.classList.remove('dot');
      o.lw = o.label.offsetWidth; o.lh = o.label.offsetHeight;
      if(wasDot) o.label.classList.add('dot');
    }
    items.push({ o, id, vis, x:(v3.x*.5 + .5)*w, y:(-v3.y*.5 + .5)*h, z:v3.z });
  });
  items.sort((a, b)=> (b.id===hovered) - (a.id===hovered) || a.z - b.z);
  const placed = [];
  const hits = r => placed.some(p => r.l < p.r && r.r > p.l && r.t < p.b && r.b > p.t);
  items.forEach(it=>{
    const { o } = it;
    let dy = 0, ok = true, lx = it.x;
    if(it.vis && o.lw){
      const lw = o.lw + 4, lh = o.lh + 3;
      lx = Math.min(Math.max(it.x, lw/2 + 2), w - lw/2 - 2); // не обрезать у краёв сцены
      ok = false;
      for(let k=0; k<3 && !ok; k++){
        const r = { l:lx - lw/2, r:lx + lw/2, t:it.y - lh*(k+1), b:it.y - lh*k };
        if(!hits(r)){ placed.push(r); ok = true; dy = -lh*k; }
      }
    }
    o.label.classList.toggle('dot', !ok);
    o.label.style.opacity = it.vis ? '' : '0';
    o.label.style.pointerEvents = it.vis ? '' : 'none';
    o.label.style.transform = ok
      ? `translate(${lx}px,${it.y + dy}px) translate(-50%,-100%)`
      : `translate(${it.x}px,${it.y}px) translate(-50%,-50%)`;
    o.label.classList.toggle('hot', hovered===it.id);
    o.label.style.zIndex = String((hovered===it.id ? 2000 : 1000) - Math.round(it.z*1000));
  });
}
function loop(){
  rafId = 0;
  if(!running) return;
  step();
  rafId = requestAnimationFrame(loop);
}
function updateRunning(){
  const want = visible && !document.hidden;
  if(want && !running){ running = true; clock.getDelta(); if(!rafId) rafId = requestAnimationFrame(loop); }
  if(!want) running = false;
}
api.renderOnce = function(){ if(api.mounted){ resize(); step(); } };

/* ---------- ввод ---------- */
function pick(ev){
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set(((ev.clientX - r.left)/r.width)*2 - 1, -((ev.clientY - r.top)/r.height)*2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([platesGroup, api._tree], true);
  for(const h of hits){
    if(h.object.userData.dishId) return { dish:h.object.userData.dishId };
    let p = h.object; while(p){ if(p.userData && p.userData.isTree) return { tree:true }; p = p.parent; }
  }
  return null;
}
function bindInput(){
  const el = renderer.domElement;
  let down = null;
  el.addEventListener('pointerdown', ev=>{ down = { x:ev.clientX, y:ev.clientY }; lastInteraction = performance.now(); });
  el.addEventListener('pointerup', ev=>{
    lastInteraction = performance.now();
    if(!down || Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 6){ down = null; return; }
    down = null;
    const p = pick(ev);
    if(p && p.dish && window.openDishEditor) window.openDishEditor(p.dish);
    else if(p && p.tree) api.toggleParty();
  });
  el.addEventListener('pointermove', ev=>{
    if(ev.pointerType !== 'mouse') return;
    const p = pick(ev);
    hovered = p && p.dish || null;
    el.style.cursor = p ? 'pointer' : 'grab';
  });
  el.addEventListener('pointerleave', ()=>{ hovered = null; });
  el.addEventListener('wheel', ()=>{ lastInteraction = performance.now(); }, { passive:true });
}
api.toggleParty = function(){
  party = !party;
  const b = container.querySelector('[data-act="party"]'); if(b) b.classList.toggle('on', party);
  api.renderOnce();
};
api.resetView = function(){
  camera.position.set(.2, 3.0, 5.5); controls.target.set(0, 1.0, -.5); lastInteraction = 0; api.renderOnce();
};

function resize(){
  const w = container.clientWidth || 600, h = container.clientHeight || 400;
  if(renderer.domElement.width !== Math.floor(w*renderer.getPixelRatio()) || renderer.domElement.height !== Math.floor(h*renderer.getPixelRatio())){
    renderer.setSize(w, h, false); camera.aspect = w/h;
    camera.fov = w < 560 ? 48 : 38; camera.updateProjectionMatrix();
  }
}

/* ---------- монтирование ---------- */
api.mount = function(slot){
  if(api.mounted){ if(!slot.contains(container)){ slot.innerHTML = ''; slot.appendChild(container); } return true; }
  try{
    renderer = new T.WebGLRenderer({ antialias:true, preserveDrawingBuffer:true, powerPreference:'high-performance' });
  }catch(e){ api.supported = false; return false; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;

  container = document.createElement('div'); container.className = 't3d';
  renderer.domElement.className = 't3d-canvas';
  renderer.domElement.setAttribute('aria-label', '3D-стол: блюда из меню. Потяните, чтобы повернуть; нажмите на блюдо, чтобы открыть его.');
  renderer.domElement.setAttribute('role', 'img');
  container.appendChild(renderer.domElement);
  labelsEl = document.createElement('div'); labelsEl.className = 't3d-labels'; container.appendChild(labelsEl);
  emptyEl = document.createElement('div'); emptyEl.className = 't3d-empty'; emptyEl.textContent = 'Стол пока пуст — добавьте блюда, и они прилетят сюда'; container.appendChild(emptyEl);
  captionEl = document.createElement('div'); captionEl.className = 't3d-caption'; container.appendChild(captionEl);
  const bar = document.createElement('div'); bar.className = 't3d-bar';
  bar.innerHTML = '<button type="button" data-act="party" title="Огни ёлки и гирлянды (или нажмите на ёлку)">✨ Огни</button><button type="button" data-act="motion" title="Плавное движение камеры">⏸</button><button type="button" data-act="reset" title="Вернуть вид">⟲</button>';
  container.appendChild(bar);
  const hint = document.createElement('div'); hint.className = 't3d-hint'; hint.textContent = 'Потяните — повернуть, колесо или щипок — приблизить, блюдо — открыть';
  container.appendChild(hint);
  bar.addEventListener('click', ev=>{
    const a = ev.target.closest('button'); if(!a) return;
    if(a.dataset.act==='party') api.toggleParty();
    if(a.dataset.act==='reset') api.resetView();
    if(a.dataset.act==='motion'){ autoMotion = !autoMotion; a.textContent = autoMotion ? '⏸' : '▶'; }
  });
  if(!autoMotion) bar.querySelector('[data-act="motion"]').textContent = '▶';

  slot.innerHTML = ''; slot.appendChild(container);
  build();
  controls = new T.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.0, -.5);
  controls.enableDamping = true; controls.dampingFactor = .08; controls.enablePan = false;
  controls.minDistance = 2.6; controls.maxDistance = 9;
  controls.minPolarAngle = .25; controls.maxPolarAngle = 1.32;
  controls.minAzimuthAngle = -1.25; controls.maxAzimuthAngle = 1.25;
  controls.addEventListener('start', ()=>{ lastInteraction = performance.now(); });
  bindInput();
  api.mounted = true;

  if('ResizeObserver' in window) new ResizeObserver(()=>{ resize(); if(!running) api.renderOnce(); }).observe(container);
  if('IntersectionObserver' in window){
    new IntersectionObserver(es=>{ visible = es[0].isIntersecting; updateRunning(); }, { threshold:.01 }).observe(container);
  }
  document.addEventListener('visibilitychange', updateRunning);
  resize(); updateRunning();
  return true;
};
api._debug = ()=>({ dishes:dishes.size, chairs:chairsGroup.children.length, party, running, calls:renderer.info.render.calls, tris:renderer.info.render.triangles });
})();
