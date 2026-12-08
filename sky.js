// 현재 시각에 맞춘 하늘 배경 (새벽 · 낮 · 노을 · 밤)
const KEYS = [
  // hour, top, bottom, light(0~1), warmth(0~1)
  [0.0, '#040818', '#111a3c', 0.0, 0.0],
  [4.5, '#070d26', '#1e2150', 0.05, 0.1],
  [5.6, '#28356a', '#d9826d', 0.35, 0.8],
  [6.6, '#4f86d0', '#ffc597', 0.7, 0.6],
  [8.0, '#3f8ae0', '#a9d5f6', 0.95, 0.15],
  [12.0, '#2b7be0', '#a2d2ff', 1.0, 0.0],
  [16.0, '#3a84d6', '#c1e1ff', 0.95, 0.1],
  [17.4, '#5878c0', '#ffb57c', 0.75, 0.6],
  [18.3, '#36397a', '#ff7556', 0.45, 1.0],
  [19.3, '#1a1c48', '#6a3c6c', 0.18, 0.5],
  [20.6, '#080f2e', '#1a1f4e', 0.03, 0.1],
  [24.0, '#040818', '#111a3c', 0.0, 0.0],
];

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

export function currentHour() {
  const q = new URLSearchParams(location.search).get('hour');
  if (q !== null && !isNaN(+q)) return ((+q % 24) + 24) % 24;
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}

export function skyAt(hour) {
  let i = 0;
  while (i < KEYS.length - 2 && hour >= KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = (hour - a[0]) / (b[0] - a[0]);
  const s = t * t * (3 - 2 * t);
  return {
    top: mix(hex(a[1]), hex(b[1]), s),
    bottom: mix(hex(a[2]), hex(b[2]), s),
    light: a[3] + (b[3] - a[3]) * s,
    warmth: a[4] + (b[4] - a[4]) * s,
  };
}

export function startSky(root, onChange) {
  root.innerHTML = `
    <div class="sky-grad"></div>
    <canvas class="stars"></canvas>
    <div class="sun"></div>
    <div class="moon"></div>
    <div class="clouds"><i></i><i></i><i></i><i></i></div>`;
  const grad = root.querySelector('.sky-grad');
  const stars = root.querySelector('.stars');
  const sun = root.querySelector('.sun');
  const moon = root.querySelector('.moon');
  const clouds = root.querySelector('.clouds');
  const ctx = stars.getContext('2d');
  let starList = [];

  function sizeStars() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    stars.width = innerWidth * dpr;
    stars.height = innerHeight * dpr;
    starList = Array.from({ length: Math.round((innerWidth * innerHeight) / 2600) }, () => ({
      x: Math.random() * stars.width,
      y: Math.random() * stars.height * 0.8,
      r: (Math.random() * 1.1 + 0.3) * dpr,
      p: Math.random() * Math.PI * 2,
      s: 0.6 + Math.random() * 1.8,
    }));
  }
  sizeStars();
  addEventListener('resize', sizeStars);

  let state = skyAt(currentHour());

  function apply() {
    const h = currentHour();
    state = skyAt(h);
    grad.style.background = `linear-gradient(180deg, ${rgb(state.top)} 0%, ${rgb(mix(state.top, state.bottom, 0.55))} 55%, ${rgb(state.bottom)} 100%)`;
    // 해: 6시~18.6시 사이 원호
    const sunT = (h - 6) / 12.6;
    if (sunT > -0.05 && sunT < 1.05) {
      const x = 8 + sunT * 84;
      const y = 62 - Math.sin(Math.PI * Math.min(Math.max(sunT, 0), 1)) * 52;
      sun.style.cssText = `opacity:1;left:${x}%;top:${y}%;--warm:${state.warmth}`;
    } else sun.style.opacity = 0;
    // 달: 밤 시간
    const nightH = h >= 18 ? h - 18 : h + 6; // 18시=0 ~ 6시=12
    const moonT = nightH / 12;
    if (state.light < 0.5) {
      const x = 10 + moonT * 80;
      const y = 60 - Math.sin(Math.PI * moonT) * 46;
      moon.style.cssText = `opacity:${(1 - state.light * 2).toFixed(2)};left:${x}%;top:${y}%`;
    } else moon.style.opacity = 0;
    clouds.style.opacity = (0.25 + state.light * 0.75).toFixed(2);
    clouds.style.setProperty('--cloud-tint', state.warmth > 0.4 ? 'rgba(255,214,190,.9)' : state.light < 0.3 ? 'rgba(120,130,170,.35)' : 'rgba(255,255,255,.9)');
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', rgb(state.top));
    onChange?.(state);
  }

  function drawStars(t) {
    ctx.clearRect(0, 0, stars.width, stars.height);
    const a = Math.max(0, 1 - state.light * 2.2);
    if (a > 0.01) {
      for (const s of starList) {
        const tw = 0.55 + 0.45 * Math.sin(t / 1000 * s.s + s.p);
        ctx.globalAlpha = a * tw;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(drawStars);
  }

  apply();
  setInterval(apply, 30000);
  requestAnimationFrame(drawStars);
  return () => state;
}
