// 담뱃갑 스킨: 캔버스로 직접 그린 텍스처
const SKY1 = '#d6f1fb', SKY2 = '#a6dcf0', BLUE = '#2f86cf', NAVY = '#173a66', PINK = '#e2508c', TEAL = '#2bb3a6';

function warningBand(g, w, y, h, line1) {
  g.fillStyle = '#1c2230'; g.fillRect(0, y - 8, w, 6);
  g.fillStyle = '#fbfbfb'; g.fillRect(0, y, w, h);
  g.fillStyle = '#1c2230'; g.fillRect(0, y + h + 2, w, 6);
  g.fillStyle = '#111'; g.textAlign = 'center';
  g.font = '900 50px sans-serif'; g.fillText(line1, w / 2, y + h * 0.55);
  g.font = '700 25px sans-serif'; g.fillText('금연상담전화 1544-9030', w / 2, y + h * 0.85);
}

function palm(g, x, y, s, flip) {
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s);
  g.strokeStyle = '#1f6f68'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(14, -60, 4, -120); g.stroke();
  g.fillStyle = TEAL;
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55;
    g.save(); g.translate(4, -120); g.rotate(a);
    g.beginPath(); g.moveTo(0, 0);
    g.quadraticCurveTo(28, -16, 62, 8); g.quadraticCurveTo(30, -2, 0, 6); g.fill();
    g.restore();
  }
  g.restore();
}

function penguinIcon(g, x, y, s, color) {
  // 옆모습 펭귄 로고 (흰 몸 + 빨간 외곽선)
  g.save(); g.translate(x, y); g.scale(s / 2, s / 2);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const body = () => {
    g.beginPath();
    g.moveTo(-2, -50);
    g.bezierCurveTo(14, -52, 22, -38, 18, -22);
    g.bezierCurveTo(32, -4, 32, 34, 12, 46);
    g.lineTo(-12, 46);
    g.bezierCurveTo(-32, 34, -30, -4, -16, -22);
    g.bezierCurveTo(-22, -38, -16, -50, -2, -50);
    g.closePath();
  };
  body(); g.fillStyle = '#fff'; g.fill();
  g.lineWidth = 8; g.strokeStyle = color; g.stroke();
  // 배 라인
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(10, -16); g.bezierCurveTo(20, 4, 18, 30, 6, 40); g.stroke();
  g.fillStyle = color;
  // 날개
  g.beginPath(); g.moveTo(-20, -8); g.bezierCurveTo(-40, 6, -44, 24, -40, 32); g.bezierCurveTo(-30, 22, -24, 12, -16, 8); g.closePath(); g.fill();
  // 부리
  g.beginPath(); g.moveTo(16, -36); g.lineTo(38, -30); g.lineTo(16, -26); g.closePath(); g.fill();
  // 눈
  g.beginPath(); g.arc(6, -34, 5, 0, Math.PI * 2); g.fill();
  // 발
  g.beginPath(); g.moveTo(-14, 46); g.lineTo(-24, 56); g.lineTo(-2, 54); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(6, 46); g.lineTo(2, 56); g.lineTo(22, 54); g.closePath(); g.fill();
  // 양옆 < > 표시
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(-50, -30); g.lineTo(-60, -22); g.lineTo(-50, -14); g.stroke();
  g.beginPath(); g.moveTo(48, -6); g.lineTo(58, 2); g.lineTo(48, 10); g.stroke();
  g.restore();
}

function redBall(g, x, y, r) {
  const cg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  cg.addColorStop(0, '#ffe0e4'); cg.addColorStop(0.25, '#ff4a5a'); cg.addColorStop(0.8, '#c4101f'); cg.addColorStop(1, '#7a0010');
  g.fillStyle = cg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2); g.fill();
}

function iceBurst(g, x, y, r, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
    const len = r * (0.55 + Math.random() * 0.6);
    const wdt = 0.12 + Math.random() * 0.12;
    g.fillStyle = ['#8fd6ee', '#bfe8f7', '#5fc0e4'][i % 3];
    g.beginPath();
    g.moveTo(x + Math.cos(a - wdt) * r * 0.25, y + Math.sin(a - wdt) * r * 0.25);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.lineTo(x + Math.cos(a + wdt) * r * 0.25, y + Math.sin(a + wdt) * r * 0.25);
    g.fill();
  }
}

function shards(g, w, h, n, colors) {
  for (let i = 0; i < n; i++) {
    const cx = Math.random() * w, cy = Math.random() * h, r = 18 + Math.random() * 40;
    g.fillStyle = colors[i % colors.length];
    g.beginPath();
    const k = 4 + ((Math.random() * 3) | 0);
    for (let j = 0; j < k; j++) {
      const a = (j / k) * Math.PI * 2 + Math.random() * 0.6;
      const rr = r * (0.6 + Math.random() * 0.5);
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.fill();
  }
}

function sparkle(g, x, y, r) {
  g.fillStyle = NAVY;
  g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.25, y); g.lineTo(x, y + r); g.lineTo(x - r * 0.25, y); g.fill();
  g.beginPath(); g.moveTo(x - r, y); g.lineTo(x, y + r * 0.25); g.lineTo(x + r, y); g.lineTo(x, y - r * 0.25); g.fill();
}

function iceArt(g, w, top, h) {
  const gr = g.createLinearGradient(0, top, 0, top + h);
  gr.addColorStop(0, SKY1); gr.addColorStop(1, SKY2);
  g.fillStyle = gr; g.fillRect(0, top, w, h);
}

export function iceJackSkin(tex) {
  const front = tex(560, 760, (g, w, h) => {
    g.fillStyle = '#f7fafc'; g.fillRect(0, 0, w, h);
    warningBand(g, w, 22, 150, '구강암으로 가는 길');
    const top = 186;
    iceArt(g, w, top, h - top);
    // 반짝이 별
    [[70, 250], [500, 240], [460, 400], [110, 420], [300, 236]].forEach(([x, y]) => sparkle(g, x, y, 9));
    // 야자수
    palm(g, 40, 560, 1.15, true);
    palm(g, 525, 560, 1.15, false);
    // 위쪽 얼음 무늬
    g.save(); g.beginPath(); g.rect(0, top, w, 70); g.clip(); g.globalAlpha = 0.55; shards(g, w, top + 70, 14, ['#bfe8f7', '#8fd6ee']); g.restore(); g.globalAlpha = 1;
    // AFRICA 로고
    g.save(); g.translate(w / 2, 352); g.scale(0.86, 1.08);
    g.font = '900 132px "Arial Black", Impact, sans-serif'; g.textAlign = 'center';
    const lg = g.createLinearGradient(0, -110, 0, 0);
    lg.addColorStop(0, '#d8f1ff'); lg.addColorStop(0.55, '#5fb2ea'); lg.addColorStop(1, BLUE);
    g.lineWidth = 12; g.strokeStyle = NAVY; g.lineJoin = 'round';
    g.strokeText('AFRICA', 0, 0); g.fillStyle = lg; g.fillText('AFRICA', 0, 0);
    g.restore();
    // ICE JACK
    g.save(); g.translate(w / 2, 432);
    g.font = '900 66px "Arial Black", Impact, sans-serif'; g.textAlign = 'center';
    g.lineWidth = 10; g.strokeStyle = '#fff'; g.lineJoin = 'round';
    g.strokeText('ICE JACK', 0, 0); g.fillStyle = PINK; g.fillText('ICE JACK', 0, 0);
    g.restore();
    // 바다 물결
    g.strokeStyle = NAVY; g.lineWidth = 2.2;
    for (let y = 560; y < h; y += 26) {
      g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / 26 + y) * 4);
      g.stroke();
    }
    // 빙산
    const berg = (x, y, s) => {
      g.fillStyle = '#fff'; g.strokeStyle = NAVY; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x - 40 * s, y); g.lineTo(x - 12 * s, y - 52 * s); g.lineTo(x + 6 * s, y - 30 * s); g.lineTo(x + 22 * s, y - 58 * s); g.lineTo(x + 44 * s, y); g.closePath();
      g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x - 12 * s, y - 52 * s); g.lineTo(x - 4 * s, y); g.moveTo(x + 22 * s, y - 58 * s); g.lineTo(x + 14 * s, y); g.stroke();
    };
    berg(95, 650, 1.1); berg(470, 690, 0.9); berg(60, 745, 0.6);
    // 얼음판 + 누운 펭귄
    g.fillStyle = '#fff'; g.strokeStyle = NAVY; g.lineWidth = 4;
    g.beginPath(); g.ellipse(285, 672, 128, 34, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#e4f3fa'; g.fillRect(160, 672, 250, 26);
    g.beginPath(); g.moveTo(160, 672); g.lineTo(160, 698); g.moveTo(410, 672); g.lineTo(410, 698); g.stroke();
    for (let x = 175; x < 400; x += 18) { g.beginPath(); g.moveTo(x, 680); g.lineTo(x, 698); g.stroke(); }
    // 펭귄 몸
    g.fillStyle = '#222833';
    g.beginPath(); g.ellipse(290, 640, 82, 32, -0.08, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(282, 652, 64, 18, -0.08, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#222833';
    g.beginPath(); g.arc(370, 616, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f2c230';
    g.beginPath(); g.moveTo(384, 600); g.lineTo(404, 562); g.lineTo(392, 606); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(376, 608, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#222833';
    g.beginPath(); g.moveTo(215, 630); g.lineTo(190, 600); g.lineTo(228, 622); g.fill();
    g.beginPath(); g.moveTo(222, 650); g.lineTo(196, 618); g.lineTo(236, 640); g.fill();
    // 막대 사탕
    g.strokeStyle = '#333'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(340, 620); g.lineTo(262, 548); g.stroke();
    const cg = g.createRadialGradient(250, 528, 4, 256, 538, 26);
    cg.addColorStop(0, '#ffd0dc'); cg.addColorStop(0.5, '#e8507a'); cg.addColorStop(1, '#a8204a');
    g.fillStyle = cg; g.beginPath(); g.arc(256, 538, 24, 0, Math.PI * 2); g.fill();
    g.strokeStyle = NAVY; g.lineWidth = 2; g.stroke();
    // 얼음판 글씨
    g.fillStyle = NAVY; g.font = 'italic 700 15px sans-serif'; g.textAlign = 'center';
    g.fillText('JACKASS PENGUIN', 320, 705);
  });

  const back = tex(560, 760, (g, w, h) => {
    g.fillStyle = '#f7fafc'; g.fillRect(0, 0, w, h);
    warningBand(g, w, 22, 150, '심장마비로 가는 길');
    iceArt(g, w, 186, h - 186);
    palm(g, 60, 700, 1.2, true);
    palm(g, 505, 700, 1.2, false);
    g.fillStyle = NAVY; g.textAlign = 'center';
    g.font = '800 44px sans-serif'; g.fillText('오늘 참으면', w / 2, 380);
    g.font = '900 64px sans-serif'; g.fillStyle = PINK; g.fillText('+200,000원', w / 2, 460);
    g.fillStyle = NAVY; g.font = '500 24px sans-serif'; g.globalAlpha = 0.75;
    g.fillText('한 갑을 다 태우면 이만큼 사라져요', w / 2, 515); g.globalAlpha = 1;
  });

  const side = tex(256, 760, (g, w, h) => {
    g.fillStyle = '#f7fafc'; g.fillRect(0, 0, w, h);
    iceArt(g, w, 186, h - 186);
    palm(g, w / 2, 700, 1.3, false);
    g.save(); g.translate(w / 2, 420); g.rotate(-Math.PI / 2);
    g.font = '900 54px "Arial Black", Impact, sans-serif'; g.textAlign = 'center';
    g.lineWidth = 8; g.strokeStyle = NAVY; g.strokeText('ICE JACK', 0, 18);
    g.fillStyle = '#7cc6f2'; g.fillText('ICE JACK', 0, 18);
    g.restore();
  });

  const lid = tex(560, 300, (g, w, h) => {
    g.fillStyle = '#f7fafc'; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.rect(0, 0, w, h - 16); g.clip();
    shards(g, w, h, 10, ['#d9f2fb', '#c3eaf8']);
    iceBurst(g, 150, 130, 230, 26);
    g.restore();
    redBall(g, 150, 128, 46);
    g.save(); g.translate(330, 120); g.rotate(-0.08);
    g.fillStyle = '#c4101f'; g.textAlign = 'center';
    g.font = 'italic 700 34px Georgia, serif'; g.fillText('Imagine', 0, -10);
    g.font = 'italic 900 58px "Arial Black", Impact, sans-serif';
    g.lineWidth = 8; g.strokeStyle = '#fff'; g.lineJoin = 'round';
    g.strokeText('AFRICA!', 20, 50); g.fillText('AFRICA!', 20, 50);
    g.restore();
    g.fillStyle = '#1c2230'; g.fillRect(0, h - 14, w, 6);
  });

  const paper = tex(128, 512, (g, w, h) => {
    g.fillStyle = '#f4f6f7'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(120,135,150,.10)' : 'rgba(255,255,255,.6)';
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(w * 0.48, 0, 2, h);
  }, true);

  // 필터: 캔버스 위쪽 = 입에 무는 끝, 아래쪽 = 궐련지 쪽
  const filter = tex(512, 512, (g, w, h) => {
    g.fillStyle = '#fbfdfe'; g.fillRect(0, 0, w, h);
    // 하늘색 얼음 조각
    g.save(); g.beginPath(); g.rect(0, 0, w, h * 0.74); g.clip();
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * w, y = Math.random() * h * 0.7;
      const r = 30 + Math.random() * 60;
      g.fillStyle = ['#8fd6ee', '#b9e7f7', '#68c6e8', '#d6f1fb'][i % 4];
      g.beginPath();
      const k = 3 + ((Math.random() * 3) | 0);
      for (let j = 0; j < k; j++) {
        const a2 = (j / k) * Math.PI * 2 + Math.random() * 0.7;
        g.lineTo(x + Math.cos(a2) * r * (0.5 + Math.random() * 0.6), y + Math.sin(a2) * r * (0.5 + Math.random() * 0.6));
      }
      g.fill();
    }
    g.restore();
    // 펭귄 로고 + JACK SPOT (둘레 양쪽에 하나씩)
    for (const cx of [w * 0.25, w * 0.75]) {
      g.fillStyle = 'rgba(255,255,255,.9)';
      g.beginPath(); g.ellipse(cx, h * 0.4, 84, 112, 0, 0, Math.PI * 2); g.fill();
      penguinIcon(g, cx, h * 0.41, 3.3, '#e0313f');
      g.save(); g.translate(cx + 100, h * 0.38); g.rotate(Math.PI / 2);
      g.fillStyle = '#2d86c4'; g.font = '900 30px "Arial Black", sans-serif'; g.textAlign = 'center';
      g.fillText('JACK SPOT', 0, 0); g.restore();
    }
    // 파란 띠 + 글자
    g.fillStyle = '#2f9fd6'; g.fillRect(0, h * 0.76, w, h * 0.19);
    g.fillStyle = '#fff'; g.font = '900 54px "Arial Black", Impact, sans-serif'; g.textAlign = 'center';
    g.fillText('AFRICA', w * 0.25, h * 0.9); g.fillText('ICE JACK', w * 0.75, h * 0.9);
    g.fillStyle = '#1f6fa8'; g.fillRect(0, h * 0.76, w, 5); g.fillRect(0, h * 0.95 - 5, w, 5);
  }, true);

  const filterEnd = tex(128, 128, (g, w) => {
    g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, w, w);
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w * 0.36);
    gr.addColorStop(0, '#c9ccd0'); gr.addColorStop(0.8, '#e6e8ea'); gr.addColorStop(1, '#ffffff');
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, w / 2, w * 0.36, 0, Math.PI * 2); g.fill();
  });

  return { front, back, side, lid, paper, filter, filterEnd, body: 0xeef7fb, collar: 0xf6f9fb, collarMetal: 0.05 };
}
