import * as THREE from './vendor/three.module.min.js';
import { CONFIG } from './config.js';
import { startSky } from './sky.js';
import { iceJackSkin } from './skins.js';

/* ───────────── 상태 저장 ───────────── */
const KEY = 'qs-state-v1';
const state = Object.assign(
  { name: '', topic: CONFIG.ntfyTopic, pulled: 0, log: [], pending: [], skin: 'default' },
  JSON.parse(localStorage.getItem(KEY) || '{}'),
);
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const won = (n) => n.toLocaleString('ko-KR');
const todayCount = () => {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  return state.log.filter((t) => t >= d.getTime()).length;
};

const $ = (s) => document.querySelector(s);
function updateHud() {
  $('#today').textContent = `오늘 ${todayCount()}개비`;
  $('#total').textContent = `-${won(state.log.length * CONFIG.pricePerCig)}원`;
  $('#newpack').hidden = state.pulled < CONFIG.cigsPerPack;
  if (state.log.length) $('#hint').classList.add('gone');
}

/* ───────────── 알림 (ntfy) ───────────── */
async function sendNtfy(msg) {
  const res = await fetch(CONFIG.ntfyServer + '/', {
    method: 'POST',
    body: JSON.stringify({ topic: state.topic, ...msg }),
  });
  if (!res.ok) throw new Error('ntfy ' + res.status);
}
async function flushPending() {
  while (state.pending.length) {
    try { await sendNtfy(state.pending[0]); state.pending.shift(); save(); }
    catch { return; }
  }
}
function notifySmoked() {
  const n = todayCount();
  const total = state.log.length * CONFIG.pricePerCig;
  const t = new Date();
  state.pending.push({
    title: `${state.name || '동기'}님이 담배를 한 개비 피웠어요`,
    message: `-${won(CONFIG.pricePerCig)}원 · 오늘 ${n}개비째 · 누적 -${won(total)}원 (${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')})`,
    tags: ['smoking', 'money_with_wings'],
    priority: 4,
  });
  save();
  flushPending();
}
addEventListener('online', flushPending);

/* ───────────── 3D 기본 설정 ───────────── */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
const camTarget = new THREE.Vector3(0, 8.3, 0.3);

const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x3a2a20, 1.2);
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xffffff, 2.2);
sunLight.position.set(6, 14, 10);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
Object.assign(sunLight.shadow.camera, { left: -8, right: 8, top: 14, bottom: -4, near: 1, far: 40 });
sunLight.shadow.bias = -0.0015;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);
const fill = new THREE.DirectionalLight(0xffe0c8, 0.6);
fill.position.set(-8, 5, 6);
scene.add(fill);


function fitCamera() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const needH = 10.2, needW = 6.6;
  const d = Math.max(needH / (2 * tan), needW / (2 * tan * camera.aspect));
  const el = THREE.MathUtils.degToRad(21);
  camera.position.set(camTarget.x, camTarget.y + Math.sin(el) * d, camTarget.z + Math.cos(el) * d);
  camera.lookAt(camTarget);
  camera.updateProjectionMatrix();
}
addEventListener('resize', fitCamera);
fitCamera();

/* ───────────── 텍스처 ───────────── */
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
const CRIMSON = '#a4001d';
function packBase(g, w, h) {
  const gr = g.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, '#7d0016'); gr.addColorStop(0.5, CRIMSON); gr.addColorStop(1, '#7d0016');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
const texFront = canvasTex(560, 760, (g, w, h) => {
  packBase(g, w, h);
  // 경고 문구 띠
  g.fillStyle = '#111'; g.fillRect(0, 0, w, 250);
  g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = '900 54px sans-serif'; g.fillText('경고', w / 2, 80);
  g.font = '700 33px sans-serif';
  g.fillText('흡연은 폐암 등', w / 2, 140);
  g.fillText('각종 질병의 원인!', w / 2, 185);
  g.font = '500 22px sans-serif'; g.globalAlpha = 0.7;
  g.fillText('당신과 가족의 건강을 해칩니다', w / 2, 228); g.globalAlpha = 1;
  // 엠블럼
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 6;
  g.beginPath(); g.arc(w / 2, 470, 120, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.arc(w / 2, 470, 105, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#fff'; g.font = '900 92px sans-serif'; g.fillText('20', w / 2, 495);
  g.font = '700 22px sans-serif'; g.fillText('CIGARETTES', w / 2, 535);
  g.font = '800 40px sans-serif'; g.fillText('1개비 = 10,000원', w / 2, 670);
  g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(60, 610, w - 120, 3);
});
const texBack = canvasTex(560, 760, (g, w, h) => {
  packBase(g, w, h);
  g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = '800 46px sans-serif'; g.fillText('오늘 참으면', w / 2, 320);
  g.font = '900 62px sans-serif'; g.fillText('+200,000원', w / 2, 400);
  g.font = '500 24px sans-serif'; g.globalAlpha = 0.7; g.fillText('한 갑을 다 태우면 이만큼 사라져요', w / 2, 460);
});
const texSide = canvasTex(256, 760, (g, w, h) => {
  packBase(g, w, h);
  g.fillStyle = '#111'; g.fillRect(0, 0, w, 250);
  g.save(); g.translate(w / 2, h * 0.62); g.rotate(-Math.PI / 2);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 46px sans-serif';
  g.fillText('NO SMOKING', 0, 16); g.restore();
});
const texLid = canvasTex(560, 300, (g, w, h) => {
  g.fillStyle = '#111'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 40px sans-serif';
  g.fillText('담배 대신 물 한 잔', w / 2, h / 2 + 14);
});
const texFilter = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d99a52'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(140,80,30,.45)' : 'rgba(255,220,170,.35)';
    g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 1 + Math.random() * 2);
  }
  g.fillStyle = '#e8c46a'; g.fillRect(0, h - 10, w, 6); // 금색 띠
}, true);
const texPaper = canvasTex(128, 512, (g, w, h) => {
  g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(0,0,0,.05)';
  for (let y = 0; y < h; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(w * 0.48, 0, 3, h); // 이음선
}, true);
const texSoft = canvasTex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});

/* ───────────── 담뱃갑 (3D) ───────────── */
const PW = 5.9, PD = 2.45, PH = 8.6, T = 0.06, LID_H = 2.6;
const pack = new THREE.Group();
scene.add(pack);

const mPaperIn = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.9 });
const mFoil = new THREE.MeshStandardMaterial({ color: 0xeedc98, metalness: 0.45, roughness: 0.35 });
const mat = (map, r = 0.45) => new THREE.MeshStandardMaterial({ map, roughness: r, metalness: 0.05 });
const mFront = mat(texFront), mBack = mat(texBack), mSide = mat(texSide), mLid = mat(texLid);
const mRed = new THREE.MeshStandardMaterial({ color: CRIMSON, roughness: 0.45 });

function wall(w, h, d, mats, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  pack.add(m);
  return m;
}
// 박스 face 순서: +x, -x, +y, -y, +z, -z
const FRONT_H = PH - 1.1;
wall(PW, FRONT_H, T, [mRed, mRed, mRed, mRed, mFront, mPaperIn], 0, FRONT_H / 2, PD / 2 - T / 2);
wall(PW, PH, T, [mRed, mRed, mRed, mRed, mPaperIn, mBack], 0, PH / 2, -PD / 2 + T / 2);
wall(T, PH, PD - 2 * T, [mSide, mPaperIn, mRed, mRed, mRed, mRed], PW / 2 - T / 2, PH / 2, 0);
wall(T, PH, PD - 2 * T, [mPaperIn, mSide, mRed, mRed, mRed, mRed], -PW / 2 + T / 2, PH / 2, 0);
wall(PW, T, PD, mRed, 0, T / 2, 0);
// 안쪽 칼라(금박 프레임)
const CI = 0.05;
wall(PW - 2 * T - 0.1, 2.2, 0.03, mFoil, 0, PH - 0.55, PD / 2 - T - 0.04);
wall(0.03, 2.2, PD - 0.4, mFoil, PW / 2 - T - CI, PH - 0.55, 0.05);
wall(0.03, 2.2, PD - 0.4, mFoil, -PW / 2 + T + CI, PH - 0.55, 0.05);
// 뚜껑 (뒤쪽 경첩으로 열림)
const lidHinge = new THREE.Group();
lidHinge.position.set(0, PH, -PD / 2);
pack.add(lidHinge);
const lid = new THREE.Group();
lid.position.set(0, 0, PD / 2); // 경첩 기준 오프셋
lidHinge.add(lid);
const lw = (w, h, d, mats, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; lid.add(m);
};
lw(PW, LID_H, T, [mRed, mRed, mRed, mRed, mLid, mPaperIn], 0, LID_H / 2 - 1.1, PD / 2 - T / 2);
lw(PW, LID_H - 1.1, T, [mRed, mRed, mRed, mRed, mPaperIn, mRed], 0, (LID_H - 1.1) / 2, -PD / 2 + T / 2);
lw(T, LID_H - 1.1, PD, [mRed, mPaperIn, mRed, mRed, mRed, mRed], PW / 2 - T / 2, (LID_H - 1.1) / 2, 0);
lw(T, LID_H - 1.1, PD, [mPaperIn, mRed, mRed, mRed, mRed, mRed], -PW / 2 + T / 2, (LID_H - 1.1) / 2, 0);
lw(PW, T, PD, [mRed, mRed, mRed, mPaperIn, mRed, mRed], 0, LID_H - 1.1, 0);
lidHinge.rotation.x = -1.95;

/* ───────────── 담배 개비 (3D) ───────────── */
const R = 0.385, LEN = 8.4, LF = 2.4, LP = LEN - LF;
const paperGeo = new THREE.CylinderGeometry(R, R, LP, 28).translate(0, -LP / 2, 0);
const filterGeo = new THREE.CylinderGeometry(R, R, LF, 28).translate(0, -LF / 2, 0);
const emberGeo = new THREE.CylinderGeometry(R * 1.01, R * 0.95, 0.14, 28);
const ashGeo = new THREE.CylinderGeometry(R * 0.96, R * 0.9, 0.5, 20).translate(0, -0.25, 0);
const mTobacco = new THREE.MeshStandardMaterial({ color: 0x7a4a22, roughness: 1 });
const mFilterEnd = new THREE.MeshStandardMaterial({ color: 0xf1e8d4, roughness: 1 });
const mPaper = new THREE.MeshStandardMaterial({ map: texPaper, roughness: 0.75 });
const mFilter = new THREE.MeshStandardMaterial({ map: texFilter, roughness: 0.6 });
const mAsh = new THREE.MeshStandardMaterial({ color: 0x9a9690, roughness: 1 });

/* ───────────── 스킨 ───────────── */
const SKINS = {
  default: () => ({ front: texFront, back: texBack, side: texSide, lid: texLid, filter: texFilter, filterEnd: null, body: CRIMSON, collar: 0xeedc98, collarMetal: 0.45 }),
  icejack: () => iceJackSkin(canvasTex),
};
const skinCache = {};
function applySkin(id) {
  if (!SKINS[id]) id = 'default';
  const s = (skinCache[id] ||= SKINS[id]());
  mFront.map = s.front; mBack.map = s.back; mSide.map = s.side; mLid.map = s.lid; mFilter.map = s.filter;
  mFilterEnd.map = s.filterEnd; mFilterEnd.color.set(s.filterEnd ? 0xffffff : 0xf1e8d4);
  mRed.color.set(s.body);
  mFoil.color.set(s.collar); mFoil.metalness = s.collarMetal;
  for (const m of [mFront, mBack, mSide, mLid, mFilter, mFilterEnd, mRed, mFoil]) m.needsUpdate = true;
  state.skin = id; save();
  const btn = $('#skinBtn');
  btn.textContent = id === 'icejack' ? '기본 담뱃갑' : '아프리카 아이스잭';
  btn.classList.toggle('ice', id !== 'icejack');
}

function makeCig() {
  const g = new THREE.Group();
  const emberMat = new THREE.MeshStandardMaterial({ color: 0x2a0a00, emissive: 0xff4a10, emissiveIntensity: 0, roughness: 1 });
  const paper = new THREE.Mesh(paperGeo, [mPaper, mPaper, mTobacco]);
  paper.position.y = LP;
  const filter = new THREE.Mesh(filterGeo, [mFilter, mFilterEnd, mFilter]);
  filter.position.y = LEN;
  const ember = new THREE.Mesh(emberGeo, emberMat);
  ember.visible = false;
  const ash = new THREE.Mesh(ashGeo, mAsh);
  ash.visible = false;
  for (const m of [paper, filter]) { m.castShadow = true; m.receiveShadow = true; }
  g.add(paper, filter, ember, ash);
  return { g, paper, filter, ember, ash, emberMat };
}

// 7-6-7 배열, 오른쪽 앞줄부터 왼쪽으로 꺼낸다
const STEP = R * 2.02;
const rows = [
  { n: 7, z: PD / 2 - T - CI - 0.06 - R, lift: 2.5 },
  { n: 6, z: PD / 2 - T - CI - 0.06 - R - STEP * 0.866, lift: 3.2 },
  { n: 7, z: PD / 2 - T - CI - 0.06 - R - STEP * 1.732, lift: 3.9 },
];
const cigs = [];
rows.forEach((row) => {
  for (let i = row.n - 1; i >= 0; i--) {
    const c = makeCig();
    c.home = new THREE.Vector3((i - (row.n - 1) / 2) * STEP, row.lift + (Math.random() - 0.5) * 0.18, row.z);
    c.homeRot = new THREE.Euler((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.03);
    scene.add(c.g);
    cigs.push(c);
  }
});
function placeHome(c) {
  c.g.position.copy(c.home); c.g.rotation.copy(c.homeRot); c.g.scale.setScalar(1);
  c.paper.scale.y = 1; c.filter.scale.y = 1;
  c.ember.visible = c.ash.visible = false;
  c.paper.material[2] = mTobacco; c.filter.material[2] = mFilter;
  c.g.visible = true;
}
cigs.forEach((c, i) => { placeHome(c); c.g.visible = i >= state.pulled; });

/* ───────────── 애니메이션 도구 ───────────── */
const tweens = [];
const ease = {
  out: (k) => 1 - Math.pow(1 - k, 3),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  in: (k) => k * k,
  lin: (k) => k,
};
function tween(dur, fn, e = ease.out) {
  return new Promise((res) => tweens.push({ t0: performance.now(), dur, fn, e, res }));
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* 파티클: 연기 · 재 · 불씨 */
const particles = [];
const smokeMatBase = new THREE.SpriteMaterial({ map: texSoft, color: 0xdfe3ea, transparent: true, depthWrite: false });
const sparkMatBase = new THREE.SpriteMaterial({ map: texSoft, color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const flakeGeo = new THREE.BoxGeometry(0.09, 0.03, 0.07);
const flakeMats = [0x8d8984, 0xb5b1aa, 0x5e5a56, 0xd9d4cc].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, transparent: true }));

function spawn(kind, pos) {
  let o, p;
  if (kind === 'smoke') {
    o = new THREE.Sprite(smokeMatBase.clone());
    o.scale.setScalar(0.4);
    p = { v: new THREE.Vector3((Math.random() - 0.5) * 0.4, 1.4 + Math.random() * 0.8, (Math.random() - 0.5) * 0.3), life: 2.6, grow: 1.3, a0: 0.35, g: -0.25 };
  } else if (kind === 'spark') {
    o = new THREE.Sprite(sparkMatBase.clone());
    o.scale.setScalar(0.12 + Math.random() * 0.12);
    const a = Math.random() * Math.PI * 2;
    p = { v: new THREE.Vector3(Math.cos(a) * 2.5, Math.random() * 3 + 0.5, Math.sin(a) * 2.5), life: 0.45 + Math.random() * 0.4, grow: -0.1, a0: 1, g: 6 };
  } else {
    o = new THREE.Mesh(flakeGeo, flakeMats[(Math.random() * 4) | 0].clone());
    o.scale.setScalar(0.6 + Math.random() * 1.6);
    o.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    p = { v: new THREE.Vector3((Math.random() - 0.5) * 1.2, Math.random() * 0.6, (Math.random() - 0.5) * 1.2), life: 1.4 + Math.random(), grow: 0, a0: 1, g: 5.5, spin: (Math.random() - 0.5) * 10 };
  }
  o.position.copy(pos);
  scene.add(o);
  particles.push({ o, ...p, age: 0 });
}
function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    const k = p.age / p.life;
    if (k >= 1 || p.o.position.y < -2) {
      scene.remove(p.o); p.o.material.dispose(); particles.splice(i, 1); continue;
    }
    p.v.y -= p.g * dt;
    if (p.spin) { p.o.rotation.x += p.spin * dt; p.o.rotation.z += p.spin * dt * 0.7; }
    p.o.position.addScaledVector(p.v, dt);
    if (p.grow) p.o.scale.multiplyScalar(1 + p.grow * dt);
    p.o.material.opacity = p.a0 * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
  }
}

const emberLight = new THREE.PointLight(0xff6a20, 0, 6, 2);
scene.add(emberLight);

/* ───────────── 꺼내기 · 불붙이기 ───────────── */
let mode = 'idle';
const current = () => cigs[state.pulled];

let idleT = 0;
function idleHint(dt) {
  const c = current();
  if (mode !== 'idle' || !c) return;
  idleT += dt;
  c.g.position.y = c.home.y + Math.max(0, Math.sin(idleT * 3)) * 0.18 * (state.log.length ? 0.5 : 1);
}

async function pullOut(c) {
  mode = 'anim';
  $('#hint').classList.add('gone');
  navigator.vibrate?.(15);
  const y0 = c.g.position.y;
  await tween(320, (k) => { c.g.position.y = y0 + (c.home.y + 9.2 - y0) * k; }, ease.out);

  // 화면 가운데로 눕히기
  const from = c.g.position.clone();
  const fromRot = c.g.rotation.clone();
  const SC = 0.72;
  const to = new THREE.Vector3(-LEN * SC * 0.5, 9.6, 2.6);
  const toRot = new THREE.Euler(0.25, -0.12, -Math.PI / 2);
  await tween(520, (k) => {
    c.g.position.lerpVectors(from, to, k);
    c.g.position.y += Math.sin(k * Math.PI) * 1.2;
    c.g.rotation.set(
      fromRot.x + (toRot.x - fromRot.x) * k,
      fromRot.y + (toRot.y - fromRot.y) * k,
      fromRot.z + (toRot.z - fromRot.z) * k,
    );
    c.g.scale.setScalar(1 + (SC - 1) * k);
  }, ease.inOut);

  await burn(c);
  state.pulled++;
  state.log.push(Date.now());
  save();
  showPrice();
  updateHud();
  notifySmoked();
  idleT = 0;
  mode = 'idle';
}

async function burn(c) {
  const tipWorld = () => c.g.localToWorld(new THREE.Vector3(0, burned, 0));
  let burned = 0;
  // 점화
  c.ember.visible = true;
  c.ember.position.y = 0.07;
  c.paper.material = [mPaper, mPaper, c.emberMat];
  navigator.vibrate?.([30, 40, 30]);
  for (let i = 0; i < 26; i++) spawn('spark', tipWorld());
  await tween(180, (k) => { c.emberMat.emissiveIntensity = 3 * k; emberLight.intensity = 14 * k; emberLight.position.copy(tipWorld()); });

  let smokeAcc = 0, flakeAcc = 0, last = performance.now();
  c.ash.visible = true;
  await tween(2300, (k) => {
    const now = performance.now(); const dt = (now - last) / 1000; last = now;
    burned = LEN * k;
    c.paper.scale.y = Math.max(0.0001, 1 - burned / LP);
    if (burned > LP) {
      c.paper.visible = false;
      c.filter.material = [mFilter, mFilterEnd, c.emberMat];
      c.filter.scale.y = Math.max(0.0001, 1 - (burned - LP) / LF);
    }
    c.ember.position.y = burned + 0.02;
    c.ash.position.y = burned - 0.02;
    c.ash.scale.y = Math.min(1, burned / 0.5) * (0.6 + 0.4 * Math.abs(Math.sin(k * 9)));
    const flick = 2.6 + Math.sin(now / 40) * 0.5 + Math.random() * 0.6;
    c.emberMat.emissiveIntensity = flick;
    const tp = tipWorld();
    emberLight.position.copy(tp);
    emberLight.intensity = flick * 5;
    smokeAcc += dt * 26; flakeAcc += dt * 34;
    while (smokeAcc > 1) { smokeAcc--; spawn('smoke', tp); }
    while (flakeAcc > 1) { flakeAcc--; spawn('flake', tp); }
    if (Math.random() < dt * 8) spawn('spark', tp);
  }, ease.lin);
  // 마지막 재가 흩어짐
  const tp = tipWorld();
  for (let i = 0; i < 40; i++) spawn('flake', tp);
  for (let i = 0; i < 8; i++) spawn('smoke', tp);
  c.g.visible = false;
  c.paper.visible = true;
  tween(300, (k) => { emberLight.intensity = 10 * (1 - k); });
}

function showPrice() {
  const el = $('#price');
  el.textContent = `-${won(CONFIG.pricePerCig)}원`;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  navigator.vibrate?.([60, 30, 120]);
}

/* 새 담뱃갑 */
$('#newpack').addEventListener('click', async () => {
  state.pulled = 0; save(); updateHud();
  mode = 'anim';
  cigs.forEach((c) => { placeHome(c); c.g.position.y += 12; });
  await Promise.all(cigs.map((c, i) => wait(i * 35).then(() => {
    const y0 = c.g.position.y;
    return tween(500, (k) => { c.g.position.y = y0 + (c.home.y - y0) * k; }, ease.out);
  })));
  mode = 'idle';
});

/* ───────────── 터치 · 드래그 ───────────── */
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'idle' || !current()) return;
  drag = { y: e.clientY, t: performance.now(), base: current().home.y };
  mode = 'drag';
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const up = Math.max(0, drag.y - e.clientY);
  current().g.position.y = drag.base + Math.min(up / (innerHeight * 0.3), 1.2) * 5;
});
function endDrag(e) {
  if (!drag) return;
  const up = drag.y - e.clientY;
  const quickTap = Math.abs(up) < 10 && performance.now() - drag.t < 350;
  const c = current();
  drag = null;
  if (quickTap || up > innerHeight * 0.1) pullOut(c);
  else {
    mode = 'anim';
    const y0 = c.g.position.y;
    tween(250, (k) => { c.g.position.y = y0 + (c.home.y - y0) * k; }).then(() => { mode = 'idle'; });
  }
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

/* ───────────── 하늘 → 조명 ───────────── */
startSky($('#sky'), (s) => {
  const top = new THREE.Color(`rgb(${s.top})`), bot = new THREE.Color(`rgb(${s.bottom})`);
  hemi.color.copy(bot).lerp(new THREE.Color(0xffffff), 0.5);
  hemi.intensity = 0.9 + s.light * 0.6;
  sunLight.color.set(0xffffff).lerp(new THREE.Color(0xff9a5a), s.warmth * 0.6).lerp(new THREE.Color(0x9fb4ff), (1 - s.light) * 0.5);
  sunLight.intensity = 1.2 + s.light * 1.4;
  fill.color.copy(top).lerp(new THREE.Color(0xffffff), 0.4);
  renderer.toneMappingExposure = 0.95 + s.light * 0.15;
});

/* ───────────── 루프 ───────────── */
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    const k = Math.min(1, (now - tw.t0) / tw.dur);
    tw.fn(tw.e(k));
    if (k >= 1) { tweens.splice(i, 1); tw.res(); }
  }
  idleHint(dt);
  stepParticles(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ───────────── 첫 실행 · 설정 ───────────── */
applySkin(state.skin);
$('#skinBtn').addEventListener('click', () => {
  applySkin(state.skin === 'icejack' ? 'default' : 'icejack');
  navigator.vibrate?.(10);
});
updateHud();
flushPending();
if (!state.name) {
  const d = $('#setup');
  d.showModal();
  d.addEventListener('close', () => {
    state.name = $('#nameInput').value.trim() || '동기';
    save();
  });
}
$('#gear').addEventListener('click', () => {
  $('#setName').value = state.name;
  $('#setTopic').value = state.topic;
  const last = state.log.slice(-5).reverse().map((t) => new Date(t).toLocaleString('ko-KR')).join('<br>');
  $('#log').innerHTML = `총 ${state.log.length}개비 · -${won(state.log.length * CONFIG.pricePerCig)}원` + (last ? `<br>최근: <br>${last}` : '');
  $('#settings').showModal();
});
$('#settings').addEventListener('close', () => {
  state.name = $('#setName').value.trim() || state.name;
  state.topic = $('#setTopic').value.trim() || CONFIG.ntfyTopic;
  save();
});
$('#testNotify').addEventListener('click', async (e) => {
  state.topic = $('#setTopic').value.trim() || CONFIG.ntfyTopic;
  const b = e.currentTarget;
  b.textContent = '보내는 중…';
  try {
    await sendNtfy({ title: '알림 테스트', message: `${$('#setName').value || state.name}님의 금연 앱이 연결됐어요 💪`, tags: ['white_check_mark'] });
    b.textContent = '보냈어요 ✓';
  } catch { b.textContent = '실패 – 인터넷 확인'; }
  setTimeout(() => (b.textContent = '알림 테스트'), 2500);
});
$('#resetAll').addEventListener('click', () => {
  if (!confirm('기록을 모두 지울까요?')) return;
  state.log = []; state.pulled = 0; save();
  cigs.forEach(placeHome);
  updateHud();
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
