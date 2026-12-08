import * as THREE from './vendor/three.module.min.js';
import { CONFIG } from './config.js?v=9';
import { startSky } from './sky.js?v=9';
import { iceJackSkin } from './skins.js?v=9';
import { wakeMic, readBlow, micStatus } from './mic.js?v=9';

/* ───────────── 상태 저장 ───────────── */
const KEY = 'qs-state-v1';
const state = Object.assign(
  { name: '', topic: CONFIG.ntfyTopic, pulled: 0, gone: null, log: [], pending: [], skin: 'default' },
  JSON.parse(localStorage.getItem(KEY) || '{}'),
);
// 예전 버전(순서대로 꺼내기) 기록을 개비별 기록으로 옮기기
if (!Array.isArray(state.gone)) state.gone = Array.from({ length: state.pulled || 0 }, (_, i) => i);
const isGone = (i) => state.gone.includes(i);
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
  $('#newpack').hidden = state.gone.length < CONFIG.cigsPerPack;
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
  mPaper.map = s.paper || texPaper; mFront.map = s.front; mBack.map = s.back; mSide.map = s.side; mLid.map = s.lid; mFilter.map = s.filter;
  mFilterEnd.map = s.filterEnd; mFilterEnd.color.set(s.filterEnd ? 0xffffff : 0xf1e8d4);
  mRed.color.set(s.body);
  mFoil.color.set(s.collar); mFoil.metalness = s.collarMetal;
  for (const m of [mPaper, mFront, mBack, mSide, mLid, mFilter, mFilterEnd, mRed, mFoil]) m.needsUpdate = true;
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
  filter.rotation.y = Math.PI / 2; // 펭귄 로고가 정면을 보도록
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
    const j = (Math.random() - 0.5) * 0.18;
    c.home = new THREE.Vector3((i - (row.n - 1) / 2) * STEP, row.lift + j, row.z);
    c.closedY = 0.12 + j * 0.3;
    c.homeRot = new THREE.Euler((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.03);
    scene.add(c.g);
    cigs.push(c);
  }
});
function placeHome(c) {
  c.g.position.copy(c.home); c.g.rotation.copy(c.homeRot); c.g.scale.setScalar(1);
  c.paper.scale.y = 1; c.filter.scale.set(1, 1, 1); c.filter.rotation.z = 0;
  c.ember.visible = c.ash.visible = false;
  c.paper.visible = true;
  c.paper.material = [mPaper, mPaper, mTobacco]; c.filter.material = [mFilter, mFilterEnd, mFilter];
  c.emberMat.emissiveIntensity = 0;
  c.lit = c.butt = c.free = false; c.burned = 0; c.offY = 0; c.lift = 0;
  c.g.visible = true;
}
cigs.forEach((c, i) => { placeHome(c); c.g.visible = !isGone(i); });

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

/* ───────────── 뚜껑 · 담배 배치 ───────────── */
const LID_OPEN = -1.95;
let lidOpen = 0;            // 0 닫힘 ~ 1 열림 (앱을 열 때는 항상 닫힌 상태)
let lidTween = null;
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function setRay(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
}
function animateLid(to, dur = 380) {
  const from = lidOpen;
  const id = (lidTween = {});
  if (to > from) navigator.vibrate?.(8);
  return tween(dur, (k) => { if (lidTween === id) lidOpen = from + (to - from) * k; }, ease.out).then(updateHint);
}

let idleT = 0;
function updateStack(dt) {
  idleT += dt;
  lidHinge.rotation.x = LID_OPEN * lidOpen;
  const open = ease.inOut(Math.min(1, Math.max(0, (lidOpen - 0.25) / 0.75)));
  cigs.forEach((c, i) => {
    if (c.free) return;
    if (isGone(i)) { c.g.visible = false; return; }
    c.g.visible = true;
    c.offY *= Math.exp(-dt * 5);
    c.g.position.set(c.home.x, c.closedY + (c.home.y - c.closedY) * open + c.offY + (c.lift || 0), c.home.z);
    c.g.rotation.copy(c.homeRot);
  });
}

/* 손가락이 닿은 담배 찾기 (살짝 빗나가도 가장 가까운 개비를 잡음) */
const _tp = new THREE.Vector3();
function pickCig(e, hits) {
  const first = hits[0]?.object;
  if (first) {
    const c = cigs.find((x) => x.g === first.parent);
    if (c) return c;
  }
  let best = null, bd = 48;
  cigs.forEach((c, i) => {
    if (isGone(i) || c.free || !c.g.visible) return;
    for (const y of [LEN - 0.3, LEN - 1.4]) {
      _tp.set(0, y, 0); c.g.localToWorld(_tp); _tp.project(camera);
      const d = Math.hypot((_tp.x + 1) / 2 * innerWidth - e.clientX, (1 - _tp.y) / 2 * innerHeight - e.clientY);
      if (d < bd) { bd = d; best = c; }
    }
  });
  return best;
}

/* 마이크 세기 표시 */
const meterEl = $('#blow');
let lastMic = '';
function updateBlowMeter() {
  const m = micStatus();
  if (m !== lastMic) { lastMic = m; updateHint(); }
  const show = held && held.phase === 'hold' && !held.butt && (m === 'on' || FORCE_BLOW !== null);
  meterEl.hidden = !show;
  if (show) {
    const b = FORCE_BLOW !== null ? +FORCE_BLOW : blow;
    meterEl.style.setProperty('--lv', (b * 100).toFixed(0) + '%');
    meterEl.classList.toggle('hot', b > 0.35);
  }
}

/* ───────────── 들고 있기 · 피우기 · 던지기 ───────────── */
const BURN_TIME = +new URLSearchParams(location.search).get('burn') || 9;  // 마이크 없을 때 자동으로 타는 시간
const BLOW_TIME = 4.5;  // 계속 세게 불면 꽁초가 될 때까지 (초)
const FORCE_BLOW = new URLSearchParams(location.search).get('blow'); // 테스트용
let blow = 0;          // 꽁초가 될 때까지 (초)
const HOLD_SCALE = 0.85;
const GRIP = LEN - LF * 0.45; // 손가락이 잡는 위치 (필터 가운데)
const holdPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.4);
const finger = new THREE.Vector3();
let held = null;
const flying = [];

function fingerWorld(e) {
  setRay(e);
  raycaster.ray.intersectPlane(holdPlane, finger);
  return finger;
}

function updateHint() {
  let t;
  if (held?.phase === 'lift') t = '↑ 계속 끌어올리기';
  else if (held && held.butt) t = '꽁초를 휙 던져버리세요';
  else if (held) {
    const m = micStatus();
    t = FORCE_BLOW !== null || m === 'on' ? "🎤 마이크에 '후~' 불어서 태우세요"
      : m === 'asking' ? '🎤 마이크를 허용하면 불어서 태울 수 있어요'
      : '손을 떼면 떨어져요 (마이크 없이 자동으로 타요)';
  }
  else if (lidOpen < 0.5) t = '뚜껑을 위로 밀어 열기';
  else if (state.gone.length >= CONFIG.cigsPerPack) t = '다 피웠어요 · 뚜껑만 열고 닫을 수 있어요';
  else t = '담배를 직접 잡고 위로 빼세요';
  $('#hint').textContent = t;
}

function ignite(c) {
  c.lit = true;
  c.burned = 0;
  c.ember.visible = true;
  c.ash.visible = true;
  c.paper.material = [mPaper, mPaper, c.emberMat];
  c.emberMat.color.set(0x2a0a00);
  c.emberMat.emissiveIntensity = 3;
  const tip = c.g.localToWorld(new THREE.Vector3(0, 0, 0));
  for (let i = 0; i < 26; i++) spawn('spark', tip);
  navigator.vibrate?.([30, 40, 30]);
}

function burnStep(c, dt, now) {
  if (!c.lit) return;
  // 부는 세기(0~1). 마이크를 못 쓰면 예전처럼 자동으로 탄다.
  const m = micStatus();
  const auto = FORCE_BLOW === null && (m === 'denied' || m === 'unsupported' || m === 'off');
  const b = FORCE_BLOW !== null ? +FORCE_BLOW : auto ? 0.7 : blow;
  const rate = auto ? LP / BURN_TIME : (LP / BLOW_TIME) * b;
  c.burned = Math.min(LP - 0.08, c.burned + rate * dt);
  c.paper.scale.y = Math.max(0.0001, 1 - c.burned / LP);
  c.ember.position.y = c.burned + 0.02;
  c.ash.position.y = c.burned - 0.02;
  c.ash.scale.y = Math.min(1, c.burned / 0.5) * (0.5 + 0.5 * ((c.burned * 1.7) % 1));
  const tp = c.g.localToWorld(new THREE.Vector3(0, c.burned, 0));
  // 안 불면 은은한 불씨, 불면 확 밝아짐
  const flick = 0.8 + b * 3 + (Math.sin(now / 45) * 0.3 + Math.random() * 0.3) * (0.4 + b);
  c.emberMat.emissiveIntensity = flick;
  emberLight.position.copy(tp);
  emberLight.intensity = flick * 4;
  // 연기는 항상 피어오름 (불면 더 많이)
  c.smokeAcc = (c.smokeAcc || 0) + dt * (4 + 16 * b);
  while (c.smokeAcc > 1) { c.smokeAcc--; spawn('smoke', tp); }
  if (Math.random() < dt * 7 * b) spawn('flake', tp);
  if (Math.random() < dt * (b > 0.5 ? 14 * b : 1.5 * b)) spawn('spark', tp);
  if (c.burned >= LP - 0.08) toButt(c, tp);
}

function toButt(c, tp) {
  c.lit = false;
  c.butt = true;
  c.ember.visible = false;
  c.ash.visible = false;
  c.paper.visible = false;
  c.filter.material = [mFilter, mFilterEnd, c.emberMat];
  c.emberMat.emissiveIntensity = 0;
  c.emberMat.color.set(0x1d1712);
  // 구겨진 꽁초
  c.filter.scale.set(0.9, 0.92, 0.78);
  c.filter.rotation.z = 0.12;
  for (let i = 0; i < 18; i++) spawn('flake', tp);
  for (let i = 0; i < 4; i++) spawn('smoke', tp);
  tween(500, (k) => { emberLight.intensity = 8 * (1 - k); });
  if (held?.c === c) { held.butt = true; updateHint(); }
  navigator.vibrate?.(20);
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _off = new THREE.Vector3();
function holdStep(dt, now) {
  if (!held || held.phase !== 'hold') return;
  const c = held.c;
  // 손가락 속도로 살짝 기울이기
  const s = held.samples;
  let vx = 0;
  if (s.length > 1) { const a = s[0], b = s[s.length - 1]; vx = (b.p.x - a.p.x) / Math.max(0.016, (b.t - a.t) / 1000); }
  held.tilt += (THREE.MathUtils.clamp(vx * 0.02, -0.5, 0.5) - held.tilt) * Math.min(1, dt * 8);
  _e.set(0.22, -0.15, -2.36 + held.tilt);
  _q.setFromEuler(_e);
  const k = 1 - Math.exp(-dt * 22);
  c.g.quaternion.slerp(_q, k);
  const sc = c.g.scale.x + (HOLD_SCALE - c.g.scale.x) * k;
  c.g.scale.setScalar(sc);
  _off.set(0, GRIP * sc, 0).applyQuaternion(c.g.quaternion);
  const want = _off.negate().add(held.target);
  // 불씨 끝이 화면 밖으로 나가지 않게 담배 전체를 안쪽으로 밀어 넣기
  const tip = new THREE.Vector3(0, (c.burned || 0) * sc, 0).applyQuaternion(c.g.quaternion).add(want);
  const n = tip.clone().project(camera);
  const cx = THREE.MathUtils.clamp(n.x, -0.86, 0.86), cy = THREE.MathUtils.clamp(n.y, -0.7, 0.74);
  if (cx !== n.x || cy !== n.y) {
    const fixed = new THREE.Vector3(cx, cy, n.z).unproject(camera);
    want.add(fixed.sub(tip));
  }
  c.g.position.lerp(want, k);
  burnStep(c, dt, now);
}

function release() {
  const c = held.c;
  const s = held.samples.filter((x) => performance.now() - x.t < 110);
  const v = new THREE.Vector3();
  if (s.length > 1) {
    const a = s[0], b = s[s.length - 1];
    v.subVectors(b.p, a.p).divideScalar(Math.max(0.016, (b.t - a.t) / 1000));
  }
  const speed = Math.min(v.length(), 60);
  v.setLength(speed);
  if (c.butt) {
    // 던진 방향 그대로 + 화면 안쪽(허공)으로
    v.y += speed * 0.12;
  } else {
    // 그냥 툭 떨어짐
    v.set(v.x * 0.3, Math.min(v.y, 0) * 0.3, 0);
  }
  const spin = new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(4 + speed * 0.6);
  flying.push({ c, v, spin, age: 0, away: c.butt ? Math.min(1.6, 0.3 + speed / 30) : 0, s0: c.g.scale.x });
  held = null;
  charge();
  updateHint();
}

function flyStep(dt, now) {
  for (let i = flying.length - 1; i >= 0; i--) {
    const f = flying[i];
    f.age += dt;
    f.v.y -= 32 * dt;                 // 중력
    f.v.multiplyScalar(1 - 0.12 * dt); // 공기 저항
    f.c.g.position.addScaledVector(f.v, dt);
    f.c.g.rotation.x += f.spin.x * dt;
    f.c.g.rotation.y += f.spin.y * dt;
    f.c.g.rotation.z += f.spin.z * dt;
    if (f.away) f.c.g.scale.setScalar(f.s0 * Math.exp(-f.age * f.away)); // 허공으로 멀어짐
    if (f.c.lit) {
      const tp = f.c.g.localToWorld(new THREE.Vector3(0, f.c.burned, 0));
      emberLight.position.copy(tp);
      if (Math.random() < dt * 30) spawn('spark', tp);
      if (Math.random() < dt * 10) spawn('smoke', tp);
    }
    if (f.c.g.position.y < -25 || Math.abs(f.c.g.position.x) > 40 || f.age > 6) {
      if (f.c.lit) tween(300, (k) => { emberLight.intensity *= 1 - k; });
      f.c.g.visible = false;
      flying.splice(i, 1);
    }
  }
}

function charge() {
  state.log.push(Date.now());
  save();
  showPrice();
  updateHud();
  notifySmoked();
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
function refillPack() {
  state.gone = []; state.pulled = 0; save();
  cigs.forEach((c, i) => {
    if (flying.some((f) => f.c === c) || held?.c === c) return;
    placeHome(c);
    c.offY = 12 + i * 0.5;
  });
  if (lidOpen < 1) animateLid(1);
  updateHud(); updateHint();
}
$('#newpack').addEventListener('click', refillPack);

/* ───────────── 터치 ───────────── */
let lidDrag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (held || lidDrag) return;
  canvas.setPointerCapture(e.pointerId);
  setRay(e);
  // 뚜껑은 담배보다 앞에서 맞았을 때만 뚜껑으로 처리
  const hits = raycaster.intersectObjects([...lid.children, ...cigs.filter((x) => x.g.visible && !x.free).map((x) => x.g)], true);
  const onLid = hits.length > 0 && lid.children.includes(hits[0].object);
  const c = !onLid && lidOpen > 0.98 ? pickCig(e, hits) : null;
  if (!c) {
    lidDrag = { id: e.pointerId, y: e.clientY, t: performance.now(), from: lidOpen };
    lidTween = null;
    return;
  }
  // 담배 끌어올리기 시작
  wakeMic();
  c.free = true;
  const liftPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -c.home.z);
  const fy0 = raycaster.ray.intersectPlane(liftPlane, new THREE.Vector3())?.y ?? 0;
  held = { id: e.pointerId, c, phase: 'lift', y: e.clientY, fy0, liftPlane, base: c.g.position.y, samples: [], tilt: 0, target: new THREE.Vector3() };
  updateHint();
  navigator.vibrate?.(10);
});

canvas.addEventListener('pointermove', (e) => {
  if (lidDrag && e.pointerId === lidDrag.id) {
    lidOpen = THREE.MathUtils.clamp(lidDrag.from + (lidDrag.y - e.clientY) / (innerHeight * 0.28), 0, 1);
    return;
  }
  if (!held || e.pointerId !== held.id) return;
  const now = performance.now();
  if (held.phase === 'lift') {
    // 손가락을 따라 담배가 그대로 딸려 올라옴
    setRay(e);
    const fy = raycaster.ray.intersectPlane(held.liftPlane, new THREE.Vector3())?.y ?? held.fy0;
    const lift = Math.max(0, fy - held.fy0);
    held.c.g.position.y = held.base + lift;
    if (lift > 2.3) {
      // 갑에서 빠져나옴 → 손에 쥐고 불붙이기
      held.phase = 'hold';
      state.gone.push(cigs.indexOf(held.c));
      state.pulled = state.gone.length;
      save();
      held.target.copy(fingerWorld(e));
      ignite(held.c);
      updateHud(); updateHint();
    }
    return;
  }
  held.target.copy(fingerWorld(e));
  held.samples.push({ t: now, p: held.target.clone() });
  while (held.samples.length > 8) held.samples.shift();
});

function pointerEnd(e) {
  if (held) wakeMic();
  if (lidDrag && e.pointerId === lidDrag.id) {
    const tap = Math.abs(lidDrag.y - e.clientY) < 10 && performance.now() - lidDrag.t < 350;
    const to = tap ? (lidDrag.from > 0.5 ? 0 : 1) : lidOpen > 0.5 ? 1 : 0;
    lidDrag = null;
    animateLid(to, 320);
    return;
  }
  if (!held || e.pointerId !== held.id) return;
  if (held.phase === 'lift') {
    // 덜 뺐으면 다시 갑 속으로
    const c = held.c;
    held = null;
    c.lift = c.g.position.y - (c.home.y);
    c.free = false;
    tween(220, (k) => { c.lift *= 1 - k; }).then(() => { c.lift = 0; });
    updateHint();
    return;
  }
  release();
}
// 브라우저가 드래그를 스크롤/뒤로가기 제스처로 가로채지 않도록
for (const ev of ['touchstart', 'touchmove']) canvas.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
canvas.addEventListener('pointerup', pointerEnd);
canvas.addEventListener('pointercancel', pointerEnd);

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
  blow = readBlow(dt);
  updateBlowMeter();
  updateStack(dt);
  holdStep(dt, now);
  flyStep(dt, now);
  stepParticles(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ───────────── 첫 실행 · 설정 ───────────── */
applySkin(state.skin);
updateHint();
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
  state.log = []; save();
  refillPack();
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js?v=9').catch(() => {});
