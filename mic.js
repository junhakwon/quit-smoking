// 마이크로 "후~" 부는 세기 감지 (0 ~ 1)
// 부는 소리는 낮은 주파수의 큰 잡음이라, 주변 소음 기준보다 얼마나 큰지로 판단한다.
let ctx = null, analyser = null, buf = null, freq = null;
let status = 'off'; // off | asking | on | denied | unsupported
let floor = -60;    // 주변 소음 기준 (dB)
let level = 0;

export const micStatus = () => status;

// 사용자가 화면을 만질 때 호출 (iOS는 터치 중에만 오디오를 켤 수 있음)
export function wakeMic() {
  if (status === 'on' || status === 'asking') { ctx?.resume?.(); return; }
  if (status === 'denied' || status === 'unsupported') return;
  if (!navigator.mediaDevices?.getUserMedia || !(window.AudioContext || window.webkitAudioContext)) {
    status = 'unsupported';
    return;
  }
  status = 'asking';
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume?.();
  navigator.mediaDevices
    .getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
    .then((stream) => {
      const src = ctx.createMediaStreamSource(stream);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.3;
      src.connect(analyser);
      buf = new Float32Array(analyser.fftSize);
      freq = new Uint8Array(analyser.frequencyBinCount);
      status = 'on';
    })
    .catch(() => { status = 'denied'; });
}

export function readBlow(dt) {
  if (status !== 'on') return 0;
  if (ctx.state === 'suspended') ctx.resume();
  analyser.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  const db = 20 * Math.log10(Math.sqrt(sum / buf.length) + 1e-9);
  // 낮은 주파수(바람 소리) 비중
  analyser.getByteFrequencyData(freq);
  const binHz = ctx.sampleRate / analyser.fftSize;
  let low = 0, all = 1;
  for (let i = 1; i < freq.length; i++) {
    all += freq[i];
    if (i * binHz < 600) low += freq[i];
  }
  const lowRatio = low / all;
  // 주변 소음 기준은 조용할 때 천천히 따라감
  if (db < floor + 6) floor += (db - floor) * Math.min(1, dt * 0.8);
  else floor += 0.2 * dt;
  floor = Math.max(-90, Math.min(-25, floor));
  let target = Math.min(1, Math.max(0, (db - floor - 14) / 20));
  if (lowRatio < 0.25) target *= 0.5; // 말소리·고음은 덜 반영
  level += (target - level) * Math.min(1, dt * (target > level ? 18 : 5));
  return level;
}
