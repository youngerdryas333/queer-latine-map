/* 會跳舞的 tía 圖：像素動物 + 迷你音箱螢幕。無外部檔案。
   用法：tiaDance(元素, 'cumbia' | 'wepa' | 'sonidero' | 'cumbiaton' | 'reggaeton' | 'neoperreo' | 'guaracha' | 'latincore' | 'party' | 'bubbling' | 'kuduro' | 'tribal', {mono:false})
   回傳 {caption, play(), pause(), setMono(bool), destroy()} */
const tiaDance = (() => {
  const W = 88, H = 80, S = 4, GROUND = 69, TAU = Math.PI * 2;
  const { sin, cos, abs, floor, min, max, round, PI } = Math;
  const INK = '#1a1714', CREAM = '#eee5d3', ROSE = '#d1497c', MUST = '#e0bd57', BLUE = '#7d9ea6',
    WHITE = '#fffaf0', DROSE = '#9c2f5a', PINK = '#efa3bd', DBLUE = '#4c6d78', DMUST = '#b98a2c',
    GREEN = '#7fa562', DGREEN = '#567a45', LGREEN = '#c3d08c', FUR = '#f4ead4', DFUR = '#d6c4a0', RED = '#b8332f';
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
  const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const rgb = {};
  const hex = c => rgb[c] || (rgb[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));

  /* ---------- 低解析度畫布：每個身體部位各自描一圈黑邊再疊上去 ---------- */
  class Pix {
    constructor(w = W, h = H) { this.w = w; this.h = h; this.out = new Array(w * h).fill(0); this.tmp = new Array(w * h).fill(0); this.cur = this.out; this.m = [1, 0, 0, 1, 0, 0]; this.stack = []; this.box = null; }
    clear() { this.out.fill(0); this.cur = this.out; }
    push(x = 0, y = 0, a = 0, sx = 1, sy = 1) {
      const [A, B, C, D, E, F] = this.m, c = cos(a), s = sin(a);
      this.stack.push(this.m);
      const p = c * sx, q = s * sx, r = -s * sy, t = c * sy;
      this.m = [A * p + C * q, B * p + D * q, A * r + C * t, B * r + D * t, A * x + C * y + E, B * x + D * y + F];
    }
    pop() { this.m = this.stack.pop(); }
    shape(x0, y0, x1, y1, c, inside) {
      const [A, B, C, D, E, F] = this.m, det = A * D - B * C;
      const xs = [], ys = [];
      for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { xs.push(A * x + C * y + E); ys.push(B * x + D * y + F); }
      const ax = max(0, floor(min(...xs))), bx = min(this.w - 1, Math.ceil(max(...xs)));
      const ay = max(0, floor(min(...ys))), by = min(this.h - 1, Math.ceil(max(...ys)));
      const q = this.box; if (q) { q[0] = min(q[0], ax); q[1] = min(q[1], ay); q[2] = max(q[2], bx); q[3] = max(q[3], by); }
      for (let Y = ay; Y <= by; Y++) for (let X = ax; X <= bx; X++) {
        const u = X + .5 - E, v = Y + .5 - F;
        if (inside((D * u - C * v) / det, (A * v - B * u) / det)) this.cur[Y * this.w + X] = c;
      }
    }
    ell(cx, cy, rx, ry, c) { this.shape(cx - rx, cy - ry, cx + rx, cy + ry, c, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1); }
    rect(x, y, w, h, c) { this.shape(x, y, x + w, y + h, c, (a, b) => a >= x && a < x + w && b >= y && b < y + h); }
    cap(x0, y0, x1, y1, r0, r1, c) {
      const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, R = max(r0, r1);
      this.shape(min(x0, x1) - R, min(y0, y1) - R, max(x0, x1) + R, max(y0, y1) + R, c, (x, y) => {
        const t = clamp(((x - x0) * dx + (y - y0) * dy) / L), r = r0 + (r1 - r0) * t;
        return (x - x0 - dx * t) ** 2 + (y - y0 - dy * t) ** 2 <= r * r;
      });
    }
    poly(p, c) {
      const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
      this.shape(min(...xs), min(...ys), max(...xs), max(...ys), c, (x, y) => {
        let k = false;
        for (let i = 0, j = p.length - 1; i < p.length; j = i++)
          if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) k = !k;
        return k;
      });
    }
    /* 貼字元點陣圖，不跟著旋轉，只跟位置，讓五官永遠清楚 */
    map(x, y, rows, pal, flip) {
      const [A, B, C, D, E, F] = this.m, X = round(A * x + C * y + E), Y = round(B * x + D * y + F), w = rows[0].length;
      rows.forEach((r, j) => [...r].forEach((ch, i) => {
        const c = pal[ch]; if (!c) return;
        const px = X - (w >> 1) + (flip ? w - 1 - i : i), py = Y - (rows.length >> 1) + j;
        if (px >= 0 && py >= 0 && px < this.w && py < this.h) this.cur[py * this.w + px] = c;
      }));
    }
    part(fn, line = INK) {
      const t = this.cur = this.tmp, W = this.w, H = this.h, q = this.box = [W, H, -1, -1]; fn(); this.cur = this.out; this.box = null;
      const x0 = max(0, q[0] - 1), y0 = max(0, q[1] - 1), x1 = min(W - 1, q[2] + 1), y1 = min(H - 1, q[3] + 1);
      for (let y = y0; y <= y1; y++) for (let x = x0, i = y * W + x0; x <= x1; x++, i++) {
        if (t[i]) this.out[i] = t[i];
        else if (line && ((x && t[i - 1]) || (x < W - 1 && t[i + 1]) || (y && t[i - W]) || (y < H - 1 && t[i + W]))) this.out[i] = line;
      }
      for (let y = y0; y <= y1; y++) t.fill(0, y * W + x0, y * W + x1 + 1);
    }
  }

  const HEART = ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'];
  const NOTE = ['..xx', '..x.', '..x.', 'xxx.', 'xx..'];
  const FLY = ['ww.ww', '.wxw.', '..x..'], FLY2 = ['.....', 'wwxww', '..x..'];

  function crocHead(p, b, f) {
    p.part(() => {                                 // 花
      for (let i = 0; i < 5; i++) p.ell(-8 + cos(i * TAU / 5) * 3, -55 + sin(i * TAU / 5) * 3, 2.3, 2.3, ROSE);
      p.ell(-8, -55, 1.6, 1.6, MUST);
    });
    p.part(() => {                                 // 頭與長嘴
      p.ell(0, -47, 9, 8, GREEN); p.ell(2, -54, 5, 5, GREEN);
      p.cap(6, -46, 22, -45, 5.5, 4, GREEN); p.ell(22, -48, 2.6, 2.4, GREEN);
      p.cap(4, -42, 21, -42, 2.6, 2, LGREEN);
      p.ell(0, -41, 6, 3, LGREEN);
    });
    p.cur = p.out;
    p.rect(6, -44, 18, 1, INK); p.rect(5, -45, 1, 1, INK);
    for (let i = 8; i < 23; i += 4) p.rect(i, -43, 2, 1, WHITE);
    p.rect(22, -49, 1, 1, INK);
    p.map(3, -54, (b % 4) > 3.7 ? ['.....', '.....', 'xxxxx', '.....', '.....'] : ['.xxx.', 'xxwwx', 'xxwwx', 'xxxxx', '.xxx.'], { x: INK, w: WHITE }, f < 0);
    p.rect(5, -48, 4, 2, PINK); p.rect(-4, -50, 2, 1, DGREEN); p.rect(-6, -46, 2, 1, DGREEN); p.rect(13, -48, 2, 1, DGREEN);
  }

  /* ---------- Cumbia：鱷魚。拖著小碎步逆時針繞圈，一手提裙、一手舉蠟燭；
     想扣到頭上的草帽，每次都被蠟燭擋開 ---------- */
  function cumbia(p, b) {
    const t = b % 8, half = t < 4 ? 0 : 1, u = (t % 4) / 4;
    const f = half ? -1 : 1;                       // 前半圈往右、後半圈往左
    const ang = half ? PI * u : PI + PI * u;
    const x = 44 + cos(ang) * 6, y = GROUND - 2 - sin(ang) * 3;
    const turn = u < .1 ? .45 : u < .18 ? .8 : 1;  // 轉身時身體壓扁
    const st = floor(b * 2) % 2, bob = (b * 2 % 1) < .5 ? 0 : -1;
    const hip = sin(b * PI) * 1.6, wave = sin(b * PI);
    const solo = !p.party;
    // 草帽：在身後慢慢靠近，轉身後被蠟燭嚇飛到另一邊
    const dirX = -f, jump = u < .22 ? u / .22 : 1;
    let hx, hy, scared = u < .26;
    if (jump < 1) { hx = lerp(44 + f * 13, 44 + dirX * 31, jump); hy = 14 - sin(jump * PI) * 7; hx = 44 - dirX * -lerp(-13, 31, jump); }
    else { const k = ease((u - .3) / .66); hx = 44 + dirX * lerp(31, 13, k); hy = lerp(15, 10, k) + sin(b * PI * 2) * 1; }
    p.push(x, y, 0, f * turn, 1);
    p.part(() => {                                 // 尾巴
      p.cap(-6, -13, -17, -7, 6, 4.5, GREEN); p.cap(-17, -7, -27, -8 + wave, 4.5, 2.5, GREEN); p.cap(-27, -8 + wave, -31, -13 + wave * 2, 2.5, 1, GREEN);
      p.rect(-22, -13, 2, 2, DGREEN); p.rect(-27, -12 + wave, 2, 2, DGREEN);
    });
    const s1 = st ? 2.5 : -1.5;
    p.part(() => { p.ell(-5 - s1, -1, 5, 2.6, DGREEN); });
    p.part(() => { p.ell(6 + s1, -1, 5, 2.6, GREEN); p.rect(9 + s1, -1, 1, 2, WHITE); });
    p.push(hip, bob);
    const lift = 3 + wave * 4;                     // 提起來的裙角
    p.part(() => {
      const hem = [[17 + wave * 2, -7], [12, -4], [5, -5], [-2, -3], [-9, -5], [-15, -5 - lift * .3], [-23, -12 - lift]];
      p.poly([[-6, -30], [6, -30], ...hem], ROSE);
      const k = (q, r) => [lerp(0, q[0], r), lerp(-31, q[1], r)];
      p.poly([...hem.map(q => k(q, .86)), ...hem.slice().reverse()], CREAM);
      p.poly([...hem.map(q => k(q, .62)), ...hem.slice().reverse().map(q => k(q, .72))], MUST);
      p.cap(-2, -27, -7, -11, .7, .7, DROSE); p.cap(3, -27, 7, -11, .7, .7, DROSE);
    });
    p.part(() => { p.cap(-5, -36, -14, -30, 2, 2, DGREEN); p.cap(-14, -30, -22, -14 - lift, 2, 2.4, DGREEN); });
    p.part(() => { p.ell(0, -33, 7.5, 8, GREEN); p.ell(0, -35, 8.5, 4, WHITE); p.rect(-8, -33, 17, 1, PINK); });
    const hb = round(sin(b * PI * 2) * .8);
    p.push(0, hb);
    crocHead(p, b, f);
    p.pop();
    const cy = -34 + round(wave * 1.5) - (scared ? 5 : 0);
    p.part(() => { [-2.5, 0, 2.5].forEach((d, i) => p.rect(28 + d - 1, cy - 12 - (i === 1 ? 2 : 0), 2, 12, i === 1 ? WHITE : CREAM)); });
    p.part(() => { p.cap(4, -35, 14, -30, 2.2, 2, GREEN); p.cap(14, -30, 28, cy, 2, 2.6, GREEN); });
    const big = scared ? 2 : 0;
    [-2.5, 0, 2.5].forEach((d, i) => {
      const fy = cy - 15 - (i === 1 ? 2 : 0), k = (floor(b * 4) + i) % 2;
      p.part(() => { p.ell(28 + d, fy - big, 1.5, 2.4 + big + k * .8, MUST); p.rect(28 + d - .5, fy, 1, 2, WHITE); }, i === 1 && scared ? RED : DMUST);
    });
    p.pop(); p.pop();
    if (!solo) return;
    // 草帽 sombrero vueltiao
    p.push(hx, hy, scared ? sin(b * 20) * .35 : -dirX * .12);
    p.part(() => {
      p.ell(0, 0, 10, 2.8, CREAM); p.cap(0, -2, 0, -4, 4.8, 4.2, CREAM);
      p.rect(-5, -3, 10, 1, INK); p.rect(-5, -6, 10, 1, INK); for (let i = -8; i < 9; i += 4) p.rect(i, 1, 2, 1, INK);
    });
    p.pop();
    if (scared) { p.map(hx - 9, hy + 6, ['x..', '.x.'], { x: BLUE }); p.map(hx + 9, hy + 6, ['..x', '.x.'], { x: BLUE }); }
    else if (floor(b * 2) % 2) p.map(hx + dirX * 5, hy + 8, HEART, { x: ROSE });
  }

  /* ---------- Cumbia wepa：同一隻鱷魚換球鞋。參考 Kings del Wepa 的短影片：
     手張開往後仰 → 往前壓低、腳跟輪流往後踢（一拍兩步）→ 快速轉身換邊 ---------- */
  function wepa(p, b) {
    const t = b % 8, half = t < 4 ? 0 : 1, u = t % 4, f0 = half ? -1 : 1;
    const spin = u >= 3, open = u < 1, k = floor(b * 2), v = b * 2 - k;
    let f = f0, sq = 1;
    if (spin) { const c = cos((u - 3) * PI * 3) * f0; f = c < 0 ? -1 : 1; sq = max(.4, abs(c)); }
    const lean = open ? -.38 * sin(min(1, u + .25) * PI * .62) : spin ? -.05 : .3 + (k % 2 ? .1 : 0);
    const nod = open ? -.22 : spin ? 0 : .12 + (v < .5 ? .1 : 0);
    const x = 44 - f0 * 4 + f0 * (u < 1 ? 0 : min(1, (u - 1) / 2) * 8), hop = v < .5 ? 0 : -1.5, dip = open ? 1 : spin ? 0 : 3;
    // 傳統版那頂草帽，現在只能坐在加油機上看
    p.push(12, 30 + (v < .5 ? 0 : -2), -.1);
    p.part(() => { p.ell(0, 0, 8, 2.4, CREAM); p.cap(0, -1.5, 0, -3, 4, 3.4, CREAM); p.rect(-4, -3, 8, 1, INK); for (let i = -6; i < 7; i += 4) p.rect(i, 1, 2, 1, INK); });
    p.pop();
    p.push(x, GROUND, 0, f * sq, 1);
    const hy = -20 + dip + hop, up = sin(clamp(v * 1.25) * PI), hair = sin(b * TAU) * 3;
    const leg = (n, col) => {                     // n=0 遠腳、1 近腳；輪到的那隻腳跟往後踢
      const kick = k % 2 === n, bx = n ? 5 : -4, a = kick ? (open ? up * .45 : up) : 0;
      const fx = lerp(bx, -15, a), fy = lerp(-3, -13, a), kx = lerp(bx + 4, 6, a), ky = lerp(hy * .5 - 2, -11, a);
      p.part(() => { p.cap(n ? 2 : -2, hy, kx, ky, 5.6, 4.8, col); p.cap(kx, ky, fx, fy - 2, 4.8, 4.4, col); });
      p.push(fx, fy, a * 1.1);
      p.part(() => { p.cap(-2, 0, 5, .8, 2.8, 2.2, WHITE); p.rect(-4, 2, 12, 1.2, ROSE); });
      p.pop();
    };
    p.part(() => { p.cap(-5, hy + 1, -14, hy + 4, 4.6, 3.4, GREEN); p.cap(-14, hy + 4, -22, hy - 2 + hair, 3.4, 1.2, GREEN); });
    leg(0, DBLUE);
    const arm = (far) => {
      const g = far ? -1 : 1, sw = k % 2 ? 1 : -1; let ex, ey, hx, hy2;
      if (open || spin) { ex = g * 11; ey = -14; hx = g * 20; hy2 = open ? -21 : -15; }
      else { ex = far ? -8 : 7; ey = -6; hx = (far ? -6 : 8) + sw * g * 6; hy2 = 2 + sw * g * 2; }
      const c = far ? DGREEN : GREEN;
      p.part(() => { p.cap(g * 3, -13, ex, ey, 2.4, 2.2, c); p.cap(ex, ey, hx, hy2, 2.2, 2.6, c); });
      p.part(() => { p.cap(g * 3, -13, lerp(g * 3, ex, .6), lerp(-13, ey, .6), 3.6, 3.8, CREAM); });
    };
    p.push(0, hy, lean); arm(true); p.pop();
    leg(1, BLUE);
    p.push(0, hy, lean);
    p.part(() => { p.cap(0, 0, 0, -12, 8.2, 7.2, WHITE); p.rect(-8, 5, 16, 1, CREAM); });
    p.cur = p.out; p.cap(-6, -15, 7, 1, .9, .9, INK); p.map(3, -10, HEART, { x: ROSE });
    p.part(() => { p.cap(4, 3, 8, 3, 2.6, 2.6, MUST); });
    arm(false);
    p.push(0, -17, nod); p.push(0, 38);
    const wx = spin ? -27 : open ? -19 : -17, wy = spin ? -52 : open ? -34 : -46 + hair;
    p.part(() => { p.cap(-7, -52, (wx - 7) / 2 - 1, (wy - 52) / 2 - 2, 3, 3.6, INK); p.cap((wx - 7) / 2 - 1, (wy - 52) / 2 - 2, wx, wy + hair * .6, 3.6, 1.6, INK); }, DBLUE);
    crocHead(p, b, f);
    p.part(() => { p.ell(-2, -56, 7, 5, MUST); p.cap(2, -59, 12, -58, 1.6, 1.3, DMUST); });
    p.map(3, -54, open && u > .4 ? ['x...x', '.xxx.'] : ['.xxx.', 'xxwwx', 'xxwwx', '.xxx.'], { x: INK, w: WHITE }, f < 0);
    p.pop(); p.pop(); p.pop();
    p.cur = p.out;
    if (!open && !spin && v < .5) { p.rect(12, -2, 3, 1, INK); p.rect(-12, -1, 3, 1, INK); }
    p.pop();
    if (spin) { const q = floor(b * 8) % 2 ? 2 : 0; p.rect(x - 24 + q, 56, 7, 1, INK); p.rect(x + 17 - q, 52, 7, 1, INK); p.rect(x + 14 + q, 60, 5, 1, INK); }
    if (open) p.map(x - f0 * 30, 12, NOTE, { x: ROSE });
  }

  /* ---------- Reggaeton：小狗 perreo。手撐膝蓋、屁股踩著 dembow 左右甩，越蹲越低 ---------- */
  const HITS = [0, 3, 6, 8, 11, 14, 16];
  function reggaeton(p, b) {
    const s16 = (b * 4) % 16; let i = 0; while (HITS[i + 1] <= s16) i++;
    const age = (s16 - HITS[i]) / 1.2, side = i % 2 ? 1 : -1;
    const sway = lerp(-side, side, ease(age)) * 7;
    const pop = age < .9 ? -2 : 0;
    const t = b % 8, d = (t < 3 ? 0 : t < 7 ? ease((t - 3) / 3.4) : 1 - ease((t - 7) / .8)) * 11; // hasta abajo
    p.push(44, GROUND);
    const hy = -21 + d + pop, kx = 16 + d * .35, ky = -12 + d * .35;
    const hs = -sway * .35, hd = -51 + d * .95 + (pop ? 1 : 0);
    // 尾巴在最後面畫，頭先畫（身體往前趴，頭比較遠）
    p.push(hs, hd);
    const flop = sway * .5;
    p.part(() => { p.cap(-15, -7, -19, 5 + flop * .4, 4, 4.5, ROSE); });
    p.part(() => { p.cap(15, -7, 19, 5 - flop * .4, 4, 4.5, ROSE); });
    p.part(() => { p.ell(0, 0, 16.5, 13.5, FUR); p.ell(0, 9, 11, 4, DFUR); p.ell(0, 7, 12, 5, FUR); });
    p.part(() => { p.poly([[8, -13], [1, -18], [1, -8]], MUST); p.poly([[8, -13], [15, -18], [15, -8]], MUST); p.ell(8, -13, 2.2, 2.2, ROSE); });
    p.cur = p.out;
    const wink = t > 6.4 && t < 7.4;
    const EYE = ['x..x..x', '.x.x.x.', '..xxx..', '.xwwxx.', '.xwwxx.', '.xxxxx.', '.xxxwx.', '..xxx..'];
    p.map(-6, -1, EYE, { x: INK, w: WHITE });
    p.map(7, -1, wink ? ['.......', '.......', '.......', '.......', '.xxxxx.', 'x.....x', '.......', '.......'] : EYE, { x: INK, w: WHITE }, true);
    p.rect(-13, 4, 4, 2, PINK); p.rect(9, 4, 4, 2, PINK);
    p.map(0, 6, ['.xxx.', '.xxx.', '..x..', 'x.x.x', '.xrx.', '..r..'], { x: INK, r: ROSE });
    p.pop();
    p.part(() => { p.ell(sway * .3, hy - 7, 10.5, 9, FUR); });
    for (const q of [-1, 1]) {                    // 腳與撐在膝蓋上的手
      p.part(() => { p.cap(sway * .8 + q * 8, hy + 3, q * kx, ky, 5.5, 4.5, FUR); p.cap(q * kx, ky, q * 14, -2, 4, 3.4, FUR); });
      p.part(() => { p.ell(q * 15, -1, 5.5, 3, FUR); });
      p.part(() => { p.cap(q * 9 + sway * .3, hy - 9, q * (kx + 5), (hd + ky) / 2 + 6, 2.4, 2.3, FUR); p.cap(q * (kx + 5), (hd + ky) / 2 + 6, q * kx, ky - 3, 2.3, 3, FUR); });
    }
    p.push(sway, hy);
    p.part(() => {                                // 短褲
      p.ell(0, 0, 15, 11.5, ROSE); p.ell(0, 5, 12, 6, DROSE); p.ell(0, 2.5, 13.5, 8, ROSE);
      p.rect(-13, -7, 26, 2, CREAM);
    });
    p.map(-7, 2, HEART, { x: MUST }); p.map(7, 2, HEART, { x: MUST });
    const wag = side * (age < .7 ? 1 : .4);
    p.part(() => { p.ell(wag * 3.5, -10, 4.4, 4.2, PINK); p.rect(wag * 3.5 - 2, -12, 2, 1, WHITE); });
    p.pop();
    if (age < .7) {                               // 甩動線
      const mx = sway + side * 21;
      [[0, -6], [2, 0], [0, 6]].forEach(([a, c]) => p.rect(mx + side * a, hy + c, 3, 1, INK));
    }
    p.pop();
    if (p.party) return;
    const k = (b % 4) / 4; p.map(12, 40 - k * 22, HEART, { x: ROSE }); p.map(77, 34 - ((k + .5) % 1) * 20, NOTE, { x: DBLUE });
  }

  /* ---------- Guaracha：鸚鵡。aleteo 拍翅膀 + zapateo 踏腳，像在踩蒼蠅 ---------- */
  function guaracha(p, b) {
    const beat = floor(b), u = b - beat, side = beat % 2 ? 1 : -1, bar = b % 8;
    const wild = bar >= 4;                        // 後四拍翅膀舉高、拍更大
    const up = (floor(b * 4) % 2) === 0;
    const land = u < .25, lift = u < .25 ? 0 : u < .5 ? 5 : 9;
    const y = land ? 2 : u < .5 ? 0 : -1, lean = side * (land ? .1 : .04);
    p.push(44 + side * 2, GROUND);
    p.part(() => { [-1, 0, 1].forEach(q => p.cap(q * 3, -16, q * 6 - side, -5, 3, 2, q ? DBLUE : BLUE)); });
    for (const q of [-1, 1]) {                    // 腳：抬一隻、踏一隻
      const l = q !== side ? lift : 0;
      p.part(() => { p.cap(q * 7, -13 + y, q * (8 + l * .3), -3 - l, 1.6, 1.6, MUST); p.ell(q * (9 + l * .3), -1 - l, 4.5, 2, MUST); }, INK);
    }
    p.push(0, y - 12, lean);
    for (const q of [-1, 1]) {
      const a = up ? (wild ? -1.15 : -.55) : (wild ? .35 : .65);
      p.push(q * 9, -24, 0, q, 1); p.push(0, 0, a);
      p.part(() => {
        const L = up ? 26 : 24;
        p.poly([[-2, -5], [10, -6], [L, -3], [L + 1, 1], [L - 3, 3], [L - 2, 6], [L - 7, 7], [L - 7, 10], [L - 12, 10], [L - 13, 12], [2, 9], [-3, 4]], BLUE);
        p.poly([[-2, -5], [10, -6], [18, -4], [15, 4], [9, 7], [2, 8], [-3, 4]], MUST);
        p.poly([[-3, -5], [6, -6], [10, -4], [7, 3], [1, 6], [-3, 4]], ROSE);
        p.cap(L - 8, 6, L - 13, 3, .6, .6, DBLUE); p.cap(L - 3, 2, L - 9, 0, .6, .6, DBLUE);
      });
      p.pop(); p.pop();
    }
    p.part(() => { p.ell(0, -13, 12.5, 16, ROSE); p.ell(0, -9, 8, 11, PINK); });
    p.cur = p.out;
    [[-3, -13], [2, -13], [-5, -9], [0, -9], [4, -9], [-3, -5], [2, -5]].forEach(([a, c]) => p.rect(a, c, 2, 1, ROSE));
    p.push(0, land ? 1 : 0);
    p.part(() => { p.cap(0, -44, -3, -51, 2.5, 1.2, ROSE); p.cap(1, -44, 3, -52, 2.5, 1.2, MUST); p.cap(2, -43, 8, -49, 2.5, 1.2, ROSE); });
    p.part(() => { p.ell(0, -34, 13, 11.5, ROSE); p.ell(-7, -31, 5.5, 5.5, WHITE); p.ell(7, -31, 5.5, 5.5, WHITE); });
    p.part(() => { p.ell(0, -29, 4.5, 5, MUST); p.poly([[-3, -27], [4, -27], [1, -20], [-1, -21]], MUST); }, INK);
    p.cur = p.out; p.rect(-2, -32, 2, 3, WHITE); if (land) p.rect(-2, -22, 4, 1, INK);
    p.map(0, -36, ['xxxxxxxxxxxxxxxxxxxxxxx', '.xxwwxxxxxx.xxwwxxxxxx.', '.xwwxxxxxxx.xwwxxxxxxx.', '.xxxxxxxxx...xxxxxxxxx.', '..xxxxxxx.....xxxxxxx..'], { x: INK, w: BLUE });
    p.pop(); p.pop();
    // 蒼蠅與踏地的塵土
    const sx = side * 9;                          // 剛踏下去的那隻腳
    if (land) { p.rect(sx + 6, -4, 3, 1, INK); p.rect(sx - 9, -4, 3, 1, INK); p.rect(sx + 8, -1, 3, 1, INK); p.rect(sx - 11, -1, 3, 1, INK); }
    const fl = floor(b * 4) % 2 ? FLY : FLY2, k = ease(u * 1.4);
    p.map(-side * lerp(29, 23, k), -5 - sin(u * PI) * 6, fl, { x: INK, w: DBLUE });
    p.pop();
    if (wild && !up && !p.party) { p.map(7, 12, NOTE, { x: ROSE }); p.map(80, 16, NOTE, { x: DBLUE }); }
  }

  /* ---------- 正面站姿共用骨架：給手腳落點，膝蓋和手肘自動彎 ---------- */
  const LAV = '#b9a3c9', DLAV = '#8d769f', GREY = '#746a78', LGREY = '#a79daa', GOLD = '#dc9f54', DGOLD = '#b0763a', DARK = '#5a3a34', LDARK = '#84594d', ORANGE = '#d9793a';
  const ik = (ax, ay, bx, by, l, m, dir) => {
    const dx = bx - ax, dy = by - ay, d = clamp(Math.hypot(dx, dy), .1, l + m - .1), a = Math.acos(clamp((l * l + d * d - m * m) / (2 * l * d), -1, 1)), t = Math.atan2(dy, dx) + dir * a;
    return [ax + cos(t) * l, ay + sin(t) * l];
  };
  /* o: hip[x,y] lean feet[[x,y,傾斜]…] hands[[x,y]…] knee/elbow[方向…] pants shirt skin shoe sole sleeve(0–1) legR body(fn) */
  function biped(p, o) {
    const [hx, hy] = o.hip, c = cos(o.lean || 0), s = sin(o.lean || 0), R = o.legR || 4.6, th = o.torso || 14;
    const at = (x, y) => [hx + x * c - y * s, hy + x * s + y * c];
    const leg = i => {
      const g = i ? 1 : -1, [fx, fy, a = 0] = o.feet[i], h = [hx + g * 4, hy], k = ik(h[0], h[1], fx, fy - 3, o.thigh || 10, o.shin || 10, o.knee ? o.knee[i] : -g);
      p.part(() => { p.cap(...h, ...k, R + .6, R, o.pants); p.cap(...k, fx, fy - 4, R, R - (o.flare ? -.4 : .9), o.pants); if (o.legs) o.legs(k, fx, fy, i); });
      p.push(fx + g * 1.5, fy - 1.6, a); p.part(() => { p.cap(-2.5, 0, 3, 0, 2.7, 2.7, o.shoe); p.rect(-6, 1.4, 12, 1.4, o.sole); }); if (o.boot) o.boot(i); p.pop();
    };
    const arm = i => {
      const g = i ? 1 : -1, [x, y] = o.hands[i], a = at(g * (o.shoulder || 6.5), -th + 2), k = ik(...a, x, y, 9, 9, o.elbow ? o.elbow[i] : g);
      p.part(() => { p.cap(...a, ...k, 2.6, 2.3, o.skin); p.cap(...k, x, y, 2.3, 2.7, o.skin); if (o.hand) o.hand(x, y, i, k); });
      const q = o.sleeve ?? .6, e = q > 1 ? [lerp(k[0], x, q - 1), lerp(k[1], y, q - 1)] : [lerp(a[0], k[0], q), lerp(a[1], k[1], q)];
      if (q) p.part(() => { if (q > 1) { p.cap(...a, ...k, 3.5, 3.4, o.shirt); p.cap(...k, ...e, 3.4, 3.4, o.shirt); } else p.cap(...a, ...e, 3.5, 3.5, o.shirt); });
    };
    const first = o.front === 0 ? 1 : 0;
    (o.behind || []).forEach(arm); leg(first); leg(1 - first);
    p.push(hx, hy, o.lean || 0);
    p.part(() => { p.cap(0, 0, 0, -th + 3, 7.5, 7, o.shirt); if (o.belt) p.rect(-8, 4, 16, 2, o.belt); });
    p.cur = p.out; if (o.body) o.body(); p.pop();
    [0, 1].filter(i => !(o.behind || []).includes(i)).forEach(arm);
    return at(0, -th);
  }
  const spinX = (u, turns, f = 1) => { const c = cos(u * TAU * turns) * f; return (c < 0 ? -1 : 1) * max(.35, abs(c)); };

  /* ---------- Sonidero：兩隻公雞牽著翅膀跳，後踩步加轉圈，帶頭的拿麥克風喊 saludos ---------- */
  const GLYPH = { S: ['xxx', 'x..', 'xxx', '..x', 'xxx'], A: ['xxx', 'x.x', 'xxx', 'x.x', 'x.x'], L: ['x..', 'x..', 'x..', 'x..', 'xxx'], U: ['x.x', 'x.x', 'x.x', 'x.x', 'xxx'], D: ['xx.', 'x.x', 'x.x', 'x.x', 'xx.'], O: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'], '!': ['x', 'x', 'x', '.', 'x'], '¡': ['x', '.', 'x', 'x', 'x'], 3: ['xxx', '..x', 'xxx', '..x', 'xxx'], 4: ['x.x', 'x.x', 'xxx', '..x', '..x'], 5: ['xxx', 'x..', 'xxx', '..x', 'xxx'], u: ['...', 'x.x', 'x.x', 'x.x', 'xxx'], w: ['.....', 'x...x', 'x.x.x', 'x.x.x', '.x.x.'] };
  const word = (p, s, x, y, c) => { p.cur = p.out; for (const ch of s) { const g = GLYPH[ch], w = g[0].length; p.map(x + (w >> 1), y + 2, g, { x: c }); x += w + 1; } };
  function rooster(p, c, o) {
    const { back, st, wing, bob, mic } = o;
    p.push(0, bob);
    p.part(() => { [[-15, -27, c.t1], [-18, -21, c.t2], [-16, -14, c.t1]].forEach(([x, y, q]) => { p.cap(-6, -15, x + 3, y - 2, 3, 2.6, q); p.cap(x + 3, y - 2, x - 1, y + 4, 2.6, 1.6, q); }); });
    p.pop();
    const arm = () => p.part(() => { p.cap(1, -17, ...wing[0], 4, 3.2, c.t2); p.cap(...wing[0], ...wing[1], 3.2, 2, c.t2); }), high = wing[1][1] < -30;
    if (high) { p.push(0, bob); arm(); p.pop(); }
    const leg = (x, y) => p.part(() => { p.cap(x * .3, -10 + bob, x, y - 2, 1, 1, MUST); p.cap(x - 1.5, y - .8, x + 3.5, y - .8, .9, .9, MUST); });
    leg(st ? -2 : -7 * back, st ? 0 : -1); leg(st ? 4 + back * -9 : 4, 0);
    p.push(0, bob);
    p.part(() => { p.ell(0, -15, 9, 7.5, c.body); p.cap(3, -18, 7, -29, 6, 3.8, c.body); });
    p.part(() => { [[3, -35], [6, -37], [9, -35.5]].forEach(q => p.ell(q[0], q[1], 1.9, 2.4, RED)); });
    p.part(() => { p.ell(10.5, -26, 1.6, 2.6, RED); p.poly([[10, -32], [16, -30], [10, -28]], MUST); }); p.part(() => p.ell(7, -31, 4.6, 4.2, c.body));
    p.cur = p.out; p.map(8, -32, ['xx', 'xw'], { x: INK, w: WHITE }, true); p.rect(3, -22, 6, 1, c.t2); p.rect(4, -20, 4, 1, c.t2);
    if (mic) p.part(() => { p.cap(12, -20, 15, -25, 1.1, 1.1, GREY); p.ell(15.5, -26.5, 2, 2, INK); }, CREAM);
    if (!high) arm();
    p.pop();
  }
  function sonidero(p, b) {
    const t = b % 8, side = floor(b / 8) % 2 ? -1 : 1, k = floor(b * 2), st = k % 2, bob = st ? -1 : 0;
    const swap = t >= 6 ? ease((t - 6) / 1.8) : 0, spin = t >= 3.5 && t < 6, e = t < 3 ? 0 : 1;
    const A = { body: WHITE, t1: DGREEN, t2: DROSE }, B = { body: '#eac27a', t1: DBLUE, t2: BLUE };
    const ax = 44 - side * cos(swap * PI) * 17, bx = 44 + side * cos(swap * PI) * 17, dy = sin(swap * PI) * 4;
    const one = (who, x, y) => {
      const f = who ? -side : side, near = swap > 0 && swap < 1, face = near ? (swap < .5 ? f : -f) : swap === 1 ? -f : f;
      p.push(x, GROUND + y, 0, (who && spin ? spinX((t - 3.5) / 2.5, 2, face) : face) * 1.2, 1.2);
      const hold = who ? [[7, -17], [12, -20]] : [[7, -17], [12, -19]], raise = [[10, -26], [16, -38]];
      rooster(p, who ? B : A, { back: k % 4 < 2 ? 1 : .2, st: who ? st : 1 - st, bob, wing: spin ? (who ? [[-3, -27], [2, -40]] : raise) : near ? [[-5, -20], [-13, -23]] : hold, mic: !who && t < 3 });
      p.pop();
    };
    if (side * 1 > 0) { one(1, bx, -dy); one(0, ax, dy); } else { one(1, bx, -dy); one(0, ax, dy); }
    if (!p.party && t < 2.6) {
      const x = side > 0 ? 4 : 43; p.part(() => { p.rect(x, 3, 41, 11, WHITE); p.poly(side > 0 ? [[30, 14], [38, 14], [36, 19]] : [[50, 14], [58, 14], [52, 19]], WHITE); });
      word(p, '¡SALUDOS!', x + 5, 6, (k % 2) ? ROSE : INK);
    }
    if (!p.party && spin) p.map(8, 16, NOTE, { x: DBLUE });
  }

  /* ---------- Cumbiatón：無毛犬 xoloitzcuintle。帽子高高頂著，手張開、手腕放鬆，
     腳輪流往後勾，參考墨西哥城街頭的 cumbiatón 短影片 ---------- */
  function cumbiaton(p, b) {
    const t = b % 8, k = floor(b), v = b - k, n = k % 2, g = n ? 1 : -1, spin = t >= 7, low = t >= 4 && t < 7;
    const sway = lerp(-g, g, ease(v * 1.8)) * 4.5, up = sin(clamp(v * 1.3) * PI), sh = (floor(b * 4) % 2 ? 1 : -1);
    p.push(44, GROUND, 0, spin ? spinX(t - 7, 1) : 1, 1);
    const hop = v < .5 ? 0 : -1, hy = -20 + (low ? 3 : 0) + hop, lean = low ? sh * .1 : -sway * .035;
    p.part(() => { p.cap(sway + 6, hy + 2, 17 + sway, hy + 2, 2, 1.6, GREY); p.cap(17 + sway, hy + 2, 21 + sway * 1.6, hy - 6, 1.6, .9, GREY); });
    const kick = i => i === n ? [(i ? 1 : -1) * lerp(6, 14, up), -9 * up, (i ? -1 : 1) * up * .9] : [(i ? -1 : 1) * -3 + sway * .3, 0, 0];
    const nk = biped(p, {
      hip: [sway, hy], lean, feet: [kick(0), kick(1)], front: 1 - n, pants: BLUE, shirt: DROSE, skin: GREY, shoe: RED, sole: WHITE, sleeve: 1.6, belt: INK,
      hands: [[-19 + sway * .5, hy - 11 + (n ? -4 : 1) + (low ? sh * 2 : 0)], [19 + sway * .5, hy - 11 + (n ? 1 : -4) - (low ? sh * 2 : 0)]], elbow: [-1, 1],
      legs: (q) => p.rect(q[0] - 2, q[1], 4, 1, CREAM), body: () => { p.cap(-5, -13, 0, -6, .7, .7, MUST); p.cap(5, -13, 0, -6, .7, .7, MUST); p.ell(0, -4, 2.3, 2.3, MUST); }
    });
    p.push(nk[0], nk[1] - 7, -lean * .6 + sway * .02);
    p.part(() => { p.poly([[-5, -2], [-16, -13], [-9, 4]], GREY); p.poly([[5, -2], [16, -13], [9, 4]], GREY); });
    p.cur = p.out; p.poly([[-8, -1], [-13, -9], [-9, 2]], PINK); p.poly([[8, -1], [13, -9], [9, 2]], PINK);
    p.part(() => { p.ell(0, -1, 9, 8.5, GREY); p.ell(0, 5.5, 5.8, 4.6, LGREY); });
    p.cur = p.out; p.ell(0, 3.2, 2.2, 1.5, INK); p.rect(-3, 7, 6, 1, INK); p.rect(3, 6, 1, 1, INK);
    p.map(-4, 0, ['xxxx', '.xw.', '.xx.'], { x: INK, w: WHITE }); p.map(5, 0, ['xxxx', '.xw.', '.xx.'], { x: INK, w: WHITE });
    p.part(() => { p.ell(0, -11, 8.5, 6.5, WHITE); p.rect(-9, -8, 18, 2, CREAM); p.cap(-8, -7, -17, -5, 1.5, 1.2, CREAM); });
    p.cur = p.out; p.rect(0, -17, 1, 6, CREAM); p.map(3, -11, HEART, { x: ROSE });
    p.pop(); p.pop();
    if (!p.party && low) { p.map(8, 20, NOTE, { x: ROSE }); p.map(80, 14, NOTE, { x: DBLUE }); }
  }

  /* ---------- Neoperreo：貓。一手舉手機自拍、一手亮長指甲，自己跳給自己看 ---------- */
  function neoperreo(p, b) {
    const s16 = (b * 4) % 16; let i = 0; while (HITS[i + 1] <= s16) i++;
    const age = (s16 - HITS[i]) / 1.2, side = i % 2 ? 1 : -1, sway = lerp(-side, side, ease(age)) * 6;
    const t = b % 8, d = (t < 2 ? 0 : t < 5 ? ease((t - 2) / 2.6) : t < 6.5 ? 1 : 1 - ease((t - 6.5) / 1)) * 9, flash = !p.party && t % 4 >= 3 && t % 4 < 3.25;
    p.push(42, GROUND);
    const hy = -22 + d + (age < .9 ? -1.5 : 0), tw = sin(b * PI) * 5;
    p.part(() => { p.cap(sway + 5, hy + 1, 21 + sway, hy + 5, 2.4, 2.3, LAV); p.cap(21 + sway, hy + 5, 30, hy - 5 + tw, 2.3, 2.1, LAV); p.cap(30, hy - 5 + tw, 25 + tw, hy - 11, 2.1, 1.7, DLAV); });
    const nails = (x, y, l) => { for (let q = -1; q < 2; q++) p.cap(x + q * 2.2, y, x + q * 3.6 + (l ? -3 : 0), y - 7, .8, .5, ROSE); };
    const claw = sin(b * PI * 2) > 0 ? 0 : 1;
    const nk = biped(p, {
      hip: [sway, hy], lean: -sway * .03, feet: [[-13 - d * .3, 0], [13 + d * .3, 0]], pants: INK, shirt: ROSE, skin: LAV, shoe: INK, sole: LGREY, sleeve: 0, torso: 15, legR: 4,
      hands: [[-17, hy - 13 - claw * 2], [21, hy - 27 + d * .4]], elbow: [-1, 1], legs: (q, x, y) => { p.rect(q[0] - 4, q[1] + 3, 8, 1, LGREY); p.rect(x - 4, y - 6, 8, 1, LGREY); },
      hand: (x, y, j) => { if (!j) nails(x, y - 1, 1); }, body: () => { p.rect(-7, -2, 15, 4, LAV); p.map(0, -9, HEART, { x: WHITE }); }
    });
    const hx = nk[0] - 1, hh = nk[1] - 8, whip = -sway * 1.4;
    p.push(hx, hh, .1 + sway * .012);
    p.part(() => { for (const g of [-1, 1]) { p.cap(g * 7, -8, g * 15 + whip * .5, -4, 3, 2.8, INK); p.cap(g * 15 + whip * .5, -4, g * 15 + whip, 14, 2.8, 1.2, INK); } }, DLAV);
    p.part(() => { p.poly([[-10, -2], [-10, -15], [-2, -8]], LAV); p.poly([[10, -2], [10, -15], [2, -8]], LAV); p.ell(0, 0, 11.5, 9.5, LAV); });
    p.cur = p.out; p.poly([[-8, -6], [-9, -12], [-4, -8]], PINK); p.poly([[8, -6], [9, -12], [4, -8]], PINK);
    p.map(-5, 0, ['x......', '.xxxxx.', '.xgwxx.', '..gxx..'], { x: INK, w: WHITE, g: MUST }); p.map(6, 0, ['......x', '.xxxxx.', '.xgwxx.', '..gxx..'], { x: INK, w: WHITE, g: MUST });
    p.map(0, 5, ['..r..', '.....', 'x.x.x', '.xxx.', '..w..'], { x: INK, r: ROSE, w: WHITE }); p.rect(-9, 4, 3, 1, PINK); p.rect(7, 4, 3, 1, PINK); p.rect(3, 4, 1, 1, WHITE); p.rect(9, -11, 1, 1, MUST);
    p.pop();
    p.push(21, hy - 31 + d * .4, .12); p.part(() => { p.rect(-3.5, -8, 8, 14, INK); }, LGREY); p.cur = p.out; p.rect(-2.5, -7, 6, 11, BLUE); p.rect(-1.5, -5, 3, 4, LAV); p.map(1, 1, ['x.x', '.x.'], { x: ROSE }); p.pop();
    for (let q = -1; q < 2; q++) { p.rect(17 + (q + 1), hy - 28 + d * .4 + q * 2, 5, 1, ROSE); }
    if (flash) p.part(() => { p.poly([[21, hy - 52], [24, hy - 43], [33, hy - 40], [24, hy - 37], [21, hy - 28], [18, hy - 37], [9, hy - 40], [18, hy - 43]], WHITE); }, MUST);
    p.pop();
    if (!p.party) { const q = (b % 4) / 4; p.map(80, 50 - q * 26, HEART, { x: ROSE }); p.map(75, 58 - ((q + .5) % 1) * 24, ['x.x', '.x.'], { x: DLAV }); }
  }

  /* ---------- Latincore：uwu 兔子。每一拍都跳，畫面還會故障錯位 ---------- */
  function latincore(p, b) {
    const k = floor(b), v = b - k, n = k % 2, g = n ? 1 : -1, t = b % 8, air = sin(v * PI), y = -air * 5, star = t >= 4 && t < 6;
    p.push(44, GROUND + y, 0, 1, 1);
    p.map(0, 0, ['.'], {});
    const hy = -19 + (air < .3 ? 3 : 0), h = star ? air : 0;
    const foot = i => { const s = i ? 1 : -1; return star ? [s * lerp(6, 16, h), -h * 4, s * -.3 * h] : i === n ? [s * 13 * air + s * 5, -9 * air, -s * .7 * air] : [s * 5, 0, 0]; };
    const nk = biped(p, {
      hip: [0, hy], lean: g * .07, feet: [foot(0), foot(1)], pants: PINK, shirt: BLUE, skin: WHITE, shoe: MUST, sole: INK, sleeve: 1.7, torso: 13,
      hands: star ? [[-17, hy - 16 - h * 8], [17, hy - 16 - h * 8]] : [[-15, hy - (n ? 24 : 6)], [15, hy - (n ? 6 : 24)]], elbow: [-1, 1], body: () => p.map(0, -6, HEART, { x: WHITE })
    });
    const e = (v < .5 ? 5 : 0);
    p.push(nk[0], nk[1] - 8, -g * .08);
    p.part(() => { for (const s of [-1, 1]) { p.cap(s * 5, -7, s * 7, -17, 3.4, 3.2, WHITE); p.cap(s * 7, -17, s * (11 + (e > 0 ? 3 : 0)), -22 + e + (s === g ? 3 : 0), 3.2, 2.4, WHITE); } });
    p.cur = p.out; for (const s of [-1, 1]) p.cap(s * 5.5, -9, s * 7, -16, 1.4, 1.3, PINK);
    p.part(() => { p.ell(0, 0, 13, 10.5, WHITE); });
    p.cur = p.out; const U = ['x...x', 'x...x', 'xx.xx', '.xxx.']; p.map(-6, 0, U, { x: INK }); p.map(6, 0, U, { x: INK });
    p.map(0, 4, ['x..x..x', '.xx.xx.'], { x: INK }); p.rect(-11, 3, 4, 2, PINK); p.rect(8, 3, 4, 2, PINK);
    p.part(() => { p.ell(9, -9, 2.4, 2.4, MUST); });
    p.pop(); p.pop();
    if (air > .4) { p.part(() => p.ell(44, GROUND, 12 - air * 4, 1.2, LGREY), null); }
    if (!p.party) {
      if (star) { word(p, 'uwu', 5, 12, ROSE); word(p, 'uwu', 71, 22, DBLUE); }
      if (t >= 7 && v < .75) for (let r = 0; r < H; r++) {                     // 故障錯位
        const q = floor(r / 6 + b * 4) % 4, dx = q === 0 ? 5 : q === 2 ? -4 : 0; if (!dx) continue;
        const row = p.out.slice(r * W, r * W + W); for (let x = 0; x < W; x++) p.out[r * W + x] = row[x - dx] || (row[x + dx] ? (q ? BLUE : ROSE) : 0);
      }
    }
  }

  /* ---------- Bubbling：倉鼠站在唱片上。前半照 33 轉慢慢跳，切到 45 轉突然加速 ---------- */
  function bubbling(p, b) {
    const m = b % 16, fast = m >= 8, k = floor(b), v = b - k, w = sin(b * PI), open = (sin(b * PI * (fast ? 2 : 1)) + 1) / 2;
    if (!p.party) {
      p.part(() => { p.ell(44, 67, 37, 6, INK); }, LGREY); p.cur = p.out; p.ell(44, 67, 30, 4.6, '#3a332d'); p.ell(44, 67, 24, 3.5, INK);
      for (let i = 0; i < 4; i++) { const a = -b * (fast ? 1.5 : 1.1) + i * TAU / 4; p.rect(44 + cos(a) * 26, 67 + sin(a) * 4.4, 3, 1, LGREY); }
    }
    p.push(44 + w * 2, GROUND);
    const hy = -17 + open * 3 + (fast && v % .5 < .25 ? -1 : 0), sway = w * 3, pop = sin(b * PI + 1) * 6;
    const wide = fast && m >= 12, a1 = wide ? sin(b * TAU) * 8 : pop;
    const nk = biped(p, {
      hip: [sway, hy], lean: w * .1, feet: [[-9 + (open < .5 ? 1 : 0), 0, .2 * open], [9 - (open < .5 ? 1 : 0), 0, -.2 * open]], knee: open > .5 ? [1, -1] : [-1, 1], thigh: 9, shin: 9, legR: 5.4, flare: 1,
      pants: ORANGE, shirt: WHITE, skin: GOLD, shoe: BLUE, sole: WHITE, sleeve: 1.4, torso: 12, hands: [[-18, hy - 10 + a1], [18, hy - 10 - a1]], elbow: [a1 > 0 ? 1 : -1, a1 > 0 ? 1 : -1],
      hand: (x, y) => p.ell(x, y, 3, 3, WHITE), legs: (q, x, y) => p.cap(...q, x, y - 5, .8, .8, WHITE), body: () => { p.rect(-8, -7, 16, 2, ORANGE); p.rect(-8, -4, 16, 1, DBLUE); }
    });
    p.push(nk[0] - w, nk[1] - 7, -w * .12);
    p.part(() => { p.ell(-9, -8, 4, 4, GOLD); p.ell(9, -8, 4, 4, GOLD); }); p.cur = p.out; p.ell(-9, -8, 2, 2, PINK); p.ell(9, -8, 2, 2, PINK);
    p.part(() => { p.ell(0, 0, 13.5, 10.5, GOLD); p.ell(-7, 4, 6.5, 5.5, WHITE); p.ell(7, 4, 6.5, 5.5, WHITE); p.poly([[-3, -10], [3, -10], [2, 3], [-2, 3]], WHITE); });
    p.cur = p.out;
    if (fast) { p.map(-6, -1, ['x...', '.xx.', 'x...'], { x: INK }); p.map(6, -1, ['...x', '.xx.', '...x'], { x: INK }); p.ell(0, 7, 2.5, 2, INK); p.rect(-1, 7, 2, 1, ROSE); }
    else { p.map(-6, -1, ['.xx.', 'xwxx', 'xxxx', '.xx.'], { x: INK, w: WHITE }); p.map(6, -1, ['.xx.', 'xwxx', 'xxxx', '.xx.'], { x: INK, w: WHITE }); p.map(0, 5, ['x.x.x', '.x.x.', '.www.'], { x: INK, w: WHITE }); }
    p.map(0, 2, ['xxx', '.x.'], { x: ROSE }); p.rect(-12, 4, 3, 2, PINK); p.rect(10, 4, 3, 2, PINK);
    p.part(() => { p.cap(-9, -8, 9, -8, 2, 2, BLUE); }); p.cur = p.out; p.rect(-1, -9, 3, 2, WHITE);
    p.pop(); p.pop();
    if (!p.party) {
      const hot = m >= 8 && m < 9.5; p.part(() => p.rect(68, 5, hot ? 15 : 13, 9, hot ? ROSE : WHITE)); word(p, fast ? '45' : '33', 71, 7, hot ? WHITE : INK); if (hot) word(p, '!', 80, 7, WHITE);
      if (fast) for (let i = 0; i < 3; i++) { p.rect(3 + (floor(b * 8) + i * 3) % 6, 22 + i * 9, 8, 1, INK); p.rect(76 - (floor(b * 8) + i * 2) % 6, 26 + i * 9, 8, 1, INK); }
    }
  }

  /* ---------- Kuduro：安哥拉大黑馬羚。高抬膝、寬蹲、屁股繃緊頓點 ---------- */
  function kuduro(p, b) {
    const k = floor(b), v = b - k, n = k % 2, g = n ? 1 : -1, t = b % 8, squat = t >= 4 && t < 7, hit = v < .5;
    const up = sin(clamp(v * 1.2) * PI), pop = squat ? (floor(b * 2) % 2 ? 1 : -1) * 5 : g * 1.5;
    p.push(44, GROUND, 0, t >= 7 ? spinX(t - 7, 1) : 1, 1);
    const hy = squat ? -13 + (hit ? 1 : -1) : -20 + (hit ? 0 : 1);
    const foot = i => { const s = i ? 1 : -1; return squat ? [s * 17, 0, 0] : i === n ? [s * lerp(6, 9, up), -13 * up, s * .3 * up] : [s * 6, 0, 0]; };
    p.part(() => { p.cap(pop - 6, hy + 1, pop * 1.4 - 14, hy + 5, 1.6, 1.2, DARK); p.ell(pop * 1.4 - 15, hy + 7, 2.2, 3, INK); });
    const nk = biped(p, {
      hip: [pop, hy], lean: squat ? -pop * .03 : -g * .1, feet: [foot(0), foot(1)], pants: INK, shirt: MUST, skin: LDARK, shoe: WHITE, sole: RED, sleeve: 0, torso: 14,
      hands: squat ? [[-21 + pop * .4, hy - 11 + (hit ? 0 : 4)], [21 + pop * .4, hy - 11 + (hit ? 4 : 0)]] : n ? [[-13, hy - 20 + up * 4], [15, hy - 4]] : [[-15, hy - 4], [13, hy - 20 + up * 4]], elbow: [-1, 1],
      body: () => { p.rect(-7, -8, 15, 3, RED); p.rect(-7, 4, 15, 1, RED); }, legs: q => p.rect(q[0] - 3, q[1] + 1, 6, 1, RED)
    });
    p.push(nk[0], nk[1] - 7, squat ? pop * .02 : g * .06);
    p.part(() => { for (const s of [-1, 1]) { [[3, -7, 6, -14, 2.4, 2.2], [6, -14, 11, -19, 2.2, 1.8], [11, -19, 17, -20, 1.8, 1.2], [17, -20, 21, -17, 1.2, .5]].forEach(([a, c, d, e, r, q]) => p.cap(s * a, c, s * d, e, r, q, LGREY)); } });
    p.cur = p.out; for (const s of [-1, 1]) [[4, -10], [6, -13], [8, -16], [11, -19]].forEach(q => p.rect(s * q[0] - 1, q[1], 2, 1, GREY));
    p.part(() => { p.cap(-7, -3, -14, -5, 2.6, 1.2, DARK); p.cap(7, -3, 14, -5, 2.6, 1.2, DARK); });
    p.part(() => { p.cap(0, -3, 0, 6, 7.8, 5, DARK); });
    p.cur = p.out; p.cap(-5, -2, -3, 7, 1.4, 1.2, WHITE); p.cap(5, -2, 3, 7, 1.4, 1.2, WHITE); p.ell(0, 9, 4, 2.4, WHITE); p.rect(-3, 7, 2, 1, INK); p.rect(2, 7, 2, 1, INK); p.rect(-2, 10, 4, 1, INK);
    p.map(-4, -2, ['.xxx', 'xxwx', '.xxx'], { x: INK, w: WHITE }); p.map(5, -2, ['xxx.', 'xwxx', 'xxx.'], { x: INK, w: WHITE });
    p.pop(); p.pop();
    if (!p.party && hit && !squat) { const x = 44 - g * 6; [-13, 10].forEach(q => { p.rect(x + q, GROUND - 3, 3, 1, INK); p.rect(x + q, GROUND, 3, 1, INK); }); }
    if (!p.party && squat) [[-1, 12], [1, 73]].forEach(([s, x]) => { p.rect(x + pop, 50, 3, 1, INK); p.rect(x + pop, 54, 3, 1, INK); });
  }

  /* ---------- Tribal guarachero：犰狳。參考 VICE 2011 的舞團：雙膝併攏左右扭、鞋尖跟著甩 →
     摘下帽子揮舞、輪流抬腳 → 帽子拋起來，用尖頭靴的鞋尖接住再彈回頭上 → 轉一圈 ---------- */
  const ARMA = '#b58f6c', DARMA = '#8a6749', LARMA = '#dcc09a', DENIM = '#43526f';
  const curl = (s, m) => [m * (4 + 21 * sin(s * 1.75)), -21 * (1 - cos(s * 2.05)) * .8];   // 靴尖的弧線，m = 朝哪邊、伸多長
  function cowboyHat(p, x, y, a) {
    p.push(x, y, a);
    p.part(() => { p.cap(-12, -1.5, 0, 1, 1.4, 1.8, WHITE); p.cap(12, -1.5, 0, 1, 1.4, 1.8, WHITE); p.poly([[-7, 1], [-6, -7], [-2, -8], [0, -6], [2, -8], [6, -7], [7, 1]], WHITE); });
    p.cur = p.out; p.rect(-6, -2, 13, 2, ROSE); p.rect(0, -6, 1, 3, CREAM); p.pop();
  }
  function tribal(p, b) {
    const t = b % 8, k = floor(b), v = b - k, n = k % 2, g = n ? 1 : -1, twist = t < 4, spin = t >= 7;
    const q = twist ? lerp(-g, g, ease(v * 2)) : 0, up = sin(clamp(v * 1.15) * PI), bounce = v < .5 ? 1 : 0;
    const hx = twist ? -q * 3 : spin ? 0 : g * -2, hy = (twist ? -17 : -20) + bounce;
    const lift = t >= 4 && t < 6 ? n : t >= 6 && t < 7 ? 1 : -1, high = t >= 6 ? sin(clamp((t - 6) * 1.05) * PI) : up;
    const feet = [0, 1].map(i => { const s = i ? 1 : -1; return i === lift ? [s * lerp(6, 13, high), -11 * high, -s * .3 * high] : [s * (twist ? 4 : 5) + hx * .2, 0, 0]; });
    const m = i => { const s = i ? 1 : -1; return twist ? clamp(s * .62 + q * .42, -1, 1) : s * .95; };
    const tipAt = i => { const s = i ? 1 : -1, [fx, fy, a] = feet[i], [x, y] = curl(1, m(i)); return [fx + s * 1.5 + x * cos(a) - y * sin(a), fy - 1.6 + x * sin(a) + y * cos(a)]; };
    p.push(44 - (t >= 5 && t < 7.5 ? 5 * sin((t - 5) / 2.5 * PI) : 0), GROUND, 0, spin ? spinX(t - 7, 1) : 1, 1);
    // 尾巴和背上的殼
    p.part(() => { p.cap(hx + 4, hy + 2, hx + 15, hy + 5, 2.6, 2, DARMA); p.cap(hx + 15, hy + 5, hx + 22, hy + 1 - q * 2, 2, .8, DARMA); });
    p.part(() => p.ell(hx, hy - 8, 12.5, 13.5, ARMA));
    p.cur = p.out; for (let i = -2; i < 3; i++) { const e = 12 * Math.sqrt(1 - (i * 4 / 13.5) ** 2); p.rect(hx - e, hy - 8 + i * 4, e * 2, 1, DARMA); }
    const wave = b * PI * 2, hand = [hx + 17 + cos(wave) * 4, hy - 25 + sin(wave) * 5];
    const belt = [[hx - 5, hy], [hx + 5, hy]];
    const hands = twist || spin ? belt : t < 5.7 ? [belt[0], hand] : [belt[0], [hx + 17, hy - 24]];
    const nk = biped(p, {
      hip: [hx, hy], lean: twist ? q * .1 : g * .05, feet, front: lift === 0 ? 0 : 1, legR: 3.4, pants: DENIM, shirt: ROSE, skin: ARMA, shoe: RED, sole: INK, sleeve: 1.7, belt: INK, torso: 13,
      knee: twist ? (q > 0 ? [-1, -1] : [1, 1]) : [1, -1], elbow: [1, hands === belt ? -1 : 1], hands,
      body: () => { p.poly([[-7, -13], [7, -13], [4, -8], [0, -10], [-4, -8]], CREAM); p.rect(0, -8, 1, 11, CREAM); p.rect(-4, -5, 2, 1, MUST); p.rect(4, -5, 2, 1, MUST); p.rect(-2, 3, 5, 4, MUST); p.rect(0, 4, 1, 2, INK); },
      boot: i => {
        const c = m(i), N = 9;
        p.part(() => { for (let j = 0; j < N; j++) { const a = curl(j / N, c), z = curl((j + 1) / N, c); p.cap(...a, ...z, lerp(2.6, 1, j / N), lerp(2.6, 1, (j + 1) / N), RED); } });
        p.cur = p.out; for (let j = 1; j < 6; j++) { const a = curl(j / 5.3, c); p.rect(a[0] - .5, a[1] - .5, 1.4, 1.4, (floor(b * 4) + j) % 3 ? MUST : WHITE); }   // 靴子上的 LED
      }
    });
    // 頭
    const ha = twist ? -q * .08 : g * .05, hd = [nk[0], nk[1] - 6];
    p.push(...hd, ha);
    p.part(() => { p.cap(-6, -5, -11, -13, 2.6, 2.4, ARMA); p.cap(6, -5, 11, -13, 2.6, 2.4, ARMA); });
    p.cur = p.out; p.cap(-7, -7, -10, -12, 1, 1, PINK); p.cap(7, -7, 10, -12, 1, 1, PINK);
    p.part(() => { p.ell(0, -2, 8.5, 7.5, ARMA); p.cap(0, 1, 0, 8, 5.4, 3, LARMA); });
    p.cur = p.out; p.rect(-5, -7, 11, 1, DARMA); p.rect(-6, -5, 13, 1, DARMA); p.rect(-1, 9, 3, 2, INK); p.rect(-2, 6, 5, 1, DARMA);
    const wink = b % 4 > 3.7 ? ['...', 'xxx', '...'] : ['xxx', 'xwx', 'xxx'];
    p.map(-5, 0, wink, { x: INK, w: WHITE }); p.map(5, 0, wink, { x: INK, w: WHITE }); p.rect(-8, 3, 3, 1, PINK); p.rect(6, 3, 3, 1, PINK);
    p.pop();
    // 帽子：頭上 → 手裡 → 飛到鞋尖 → 彈回頭上
    const on = [hd[0], hd[1] - 9], tip = tipAt(1), toss = [hx + 17, hy - 29];
    let hat, a = ha;
    if (t < 4 || t >= 7) hat = on;
    else if (t < 4.25) hat = [lerp(on[0], hand[0], (t - 4) * 4), lerp(on[1], hand[1] - 3, (t - 4) * 4)];
    else if (t < 5.7) { hat = [hand[0], hand[1] - 3]; a = sin(wave) * .5; }
    else if (t < 6.35) { const u = (t - 5.7) / .65; hat = [lerp(toss[0], tip[0], u), lerp(toss[1], tip[1] - 2, u) - sin(u * PI) * 10]; a = u * TAU; }
    else if (t < 6.6) hat = [tip[0], tip[1] - 2];
    else { const u = (t - 6.6) / .4; hat = [lerp(tip[0], on[0], u), lerp(tip[1] - 2, on[1], u) - sin(u * PI) * 9]; a = -u * TAU; }
    cowboyHat(p, ...hat, a);
    p.pop();
    if (!p.party && t >= 6.35 && t < 6.6) p.map(82, 24, ['x.x', '...', 'x.x'], { x: ROSE });
    if (!p.party && twist && bounce) [-1, 1].forEach(s => { p.rect(44 + s * 13 - 1, GROUND + 2, 3, 1, INK); });
  }

  /* ---------- 酷兒拉丁派對：全部動物一起跳（螢幕解析度加倍） ---------- */
  function party(p, b) {
    p.party = true;
    [[sonidero, 88, 74, 1], [guaracha, 30, 76, 0], [kuduro, 146, 78, 0], [neoperreo, 90, 112, 1], [cumbia, 36, 114, 0], [cumbiaton, 142, 114, 1], [bubbling, 30, 154, 0], [reggaeton, 88, 154, 1], [latincore, 145, 154, 0]]
      .forEach(([f, x, y, o]) => { p.push(x - 44, y - GROUND); f(p, b + o * 4); p.pop(); });
  }

  /* ---------- 螢幕裡的淡色背景 ---------- */
  const SCENE = {
    cumbia(r) {
      for (let i = 0; i < 9; i++) { const x = i * 10 + 1, y = 3 + round(sin(i / 8 * PI) * 4); r(x, y, 8, 1, 1); for (let j = 0; j < 4; j++) r(x + j, y + 1 + j, 8 - j * 2, 1, i % 2 ? 2 : 1); }
      for (let x = 0; x < W; x++) { const h = floor(5 + sin(x / 7) * 2 + sin(x / 3) * 1); r(x, 58 - h, 1, h, 1); }
      for (let i = 0; i < 6; i++) { const x = 5 + i * 15; r(x, 53, 2, 5, 2); r(x, 51, 1, 1, 2); }
    },
    wepa(r) {                                     // 加油站
      r(0, 6, W, 7, 1); r(0, 13, W, 1, 2);
      for (const x of [26, 74]) r(x, 14, 4, 44, 1);
      for (const x of [4, 60]) { r(x, 33, 16, 25, 2); r(x + 3, 36, 10, 7, 0); r(x + 3, 46, 4, 3, 1); r(x + 16, 38, 2, 14, 2); r(x + 14, 52, 3, 1, 2); }
    },
    reggaeton(r) {
      for (const x of [2, 66]) for (const y of [14, 36]) {
        r(x, y, 20, 21, 1);
        for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const d = i * i + j * j; if ((d < 66 && d > 44) || d < 9) r(x + 10 + i, y + 10 + j, 1, 1, 2); }
      }
    },
    sonidero(r) {
      for (const x of [1, 63]) for (let j = 0; j < 3; j++) { r(x, 13 + j * 15, 24, 14, 1); for (const c of [6, 17]) { r(x + c - 3, 16 + j * 15, 7, 7, 2); r(x + c - 1, 18 + j * 15, 3, 3, 0); } }
      for (let i = 0; i < 15; i++) r(i * 6 + 1, 8 + (i % 2), 2, 2, i % 2 ? 1 : 2);
    },
    cumbiaton(r) {
      for (let j = 0; j < 7; j++) for (let i = -1; i < 7; i++) r(i * 15 + (j % 2) * 7, 30 + j * 4, 14, 3, 1);
      for (let x = 0; x < W; x++) r(x, 11 + round(sin(x / W * PI) * 4), 1, 1, 2);
      for (let i = 0; i < 8; i++) { const x = i * 11 + 2; r(x, 12 + round(sin(x / W * PI) * 4), 5, 7, i % 2 ? 2 : 1); }
      r(6, 38, 14, 20, 2); r(8, 41, 10, 6, 0);
    },
    neoperreo(r) {
      for (let y = 6; y < 58; y += 7) r(0, y, W, 1, 1); for (let x = 4; x < W; x += 10) r(x, 0, 1, 58, 1);
      for (const [x, y, w, h] of [[3, 14, 22, 16], [62, 32, 23, 17], [58, 6, 17, 12]]) { r(x, y, w, h, 2); r(x + 1, y + 3, w - 2, h - 4, 0); r(x + w - 3, y + 1, 1, 1, 0); }
    },
    latincore(r) {
      for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) r(i * 10 - 1, j * 12 - 2, 10, 12, 1);
      for (const [x, y] of [[10, 40], [72, 46], [66, 6], [22, 6]]) { r(x + 2, y, 1, 5, 2); r(x, y + 2, 5, 1, 2); }
    },
    party(r) {
      for (let i = 0; i < 7; i++) for (let y = 8; y < 58; y++) { const x = 44 + (i - 3) * (y - 6) * .42; r(floor(x), y, 2, 1, i % 2 ? 2 : 1); }
      for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (i * i + j * j < 30) r(44 + i, 6 + j, 1, 1, (i + j) & 1 ? 2 : 1);
      for (let i = 0; i < 40; i++) r((i * 37) % 87, (i * 23) % 58, 1, 1, 2);
    },
    bubbling(r) {
      for (let i = 0; i < 8; i++) { const x = i * 11, h = [14, 20, 17, 23, 15, 21, 18, 16][i], y = 58 - h; r(x, y, 10, h, 1); r(x + 2, y - 2, 6, 2, 1); r(x + 4, y - 4, 2, 2, 1); for (let q = y + 4; q < 55; q += 6) { r(x + 2, q, 2, 3, 2); r(x + 6, q, 2, 3, 2); } }
    },
    kuduro(r) {
      for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) if (i * i + j * j < 170) r(66 + i, 20 + j, 1, 1, 1);
      for (const [x, h] of [[2, 11], [15, 15], [27, 10], [41, 13], [56, 9], [68, 14], [79, 11]]) { r(x, 58 - h, 11, h, 1); r(x - 1, 57 - h, 13, 1, 2); r(x + 4, 58 - h + 4, 3, 3, 2); }
    },
    tribal(r) {                                   // 沙漠裡的牛仔競技場
      for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) if (i * i + j * j < 82) r(16 + i, 17 + j, 1, 1, 1);
      for (let x = 0; x < W; x++) { const h = floor(9 + sin(x / 11 + 2) * 5 + sin(x / 5) * 1.5); r(x, 58 - h, 1, h, 1); }
      for (const [x, h] of [[5, 24], [77, 30]]) { r(x, 58 - h, 5, h, 2); r(x - 5, 58 - h + 7, 3, 8, 2); r(x - 5, 58 - h + 13, 6, 3, 2); r(x + 7, 58 - h + 4, 3, 8, 2); r(x + 4, 58 - h + 10, 6, 3, 2); }
      for (let x = 18; x < 74; x += 9) r(x, 48, 2, 10, 2); r(18, 50, 56, 1, 2); r(18, 54, 56, 1, 2);
    },
    guaracha(r) {
      for (let j = -17; j <= 0; j++) for (let i = -17; i <= 17; i++) if (i * i + j * j < 290 && (j < -11 || j % 3)) r(44 + i, 46 + j, 1, 1, 2);
      for (let x = 0; x < W; x++) { const h = floor(10 + sin(x / 9 + 1) * 5 + sin(x / 4) * 2 + abs(x - 44) / 7); r(x, 58 - h, 1, h, 1); }
      for (let i = 0; i < 26; i++) r((i * 37) % 86, 51 + (i * 5) % 6, 2, 1, 2);
    }
  };

  const ROSEPX = ['...ddddd....', '..drrrrrd...', '.drrpprrrd..', 'drrprrprrrd.', 'drprddrprrd.', 'drprdrrprrd.', 'drrprrprrrd.', '.drrpprrrd..', '..drrrrrdgg.', 'gg.ddddd.ggg', 'ggg..g..ggg.', '.gg..g......'];
  const CUP = ['..w...w.....', '...w...w....', '..w...w.....', '............', 'dddddddddd..', 'dwwwwwwwwddd', 'dwrwrwwwwd.d', 'dwrrrwwwwd.d', 'dwwrwwwwwddd', '.dwwwwwwd...', '..dddddd....', 'cccccccccc..'];
  const SHOE = ['............', '..ddd.......', '..dwdd......', '..dwwwd.....', '..dwrwdd....', '..dwwrwwddd.', '..dwwwrwwwwd', '..dwwwwwwwwd', '..drrrrrrrrd', '..dddddddddd'];
  const CANDLE = ['.....m......', '....mm......', '....mmm.....', '....mwm.....', '.....d......', '...wwwww....', '...wccww....', '...wccww....', '...wccww....', '...wccww....', '.mmmmmmmmm..', '..mmmmmmm...'];
  const bmp = (rows, x, y, s, pal, cls = '') => `<g class="${cls}" transform="translate(${x} ${y})">` + rows.map((r, j) => r.replace(/(.)\1*/g, (m, ch, i) => pal[ch] ? `<rect x="${i * s}" y="${j * s}" width="${m.length * s + .3}" height="${s + .3}" fill="${pal[ch]}"/>` : '')).join('') + '</g>';
  const star = (x, y, r, c, i) => `<path class="tw" style="animation-delay:${-(i * .37) % 2}s" transform="translate(${x} ${y})" d="M0 ${-r}Q${r * .14} ${-r * .14} ${r} 0Q${r * .14} ${r * .14} 0 ${r}Q${-r * .14} ${r * .14} ${-r} 0Q${-r * .14} ${-r * .14} 0 ${-r}Z" fill="${c}"/>`;

  const VINYL = ['...ddddd....', '..dcddddd...', '.dcdddddcd..', 'ddddmmmdddd.', 'dddmmmmmddd.', 'dddmmwmmddd.', 'dddmmmmmddd.', 'ddddmmmdddd.', '.dcdddddcd..', '..dddddcd...', '...ddddd....', '............'];
  const MIC = ['....ccc.....', '...cdcdc....', '...dcdcd....', '...cdcdc....', '....ccc.....', '....ddd.....', '....drd.....', '....ddd.....', '....ddd.....', '....ddd.....', '....ddd.....', '.....d......'];
  const PHONE = ['.ddddddd....', '.dwwwwwd....', '.dwrwrwd....', '.drrrrrd....', '.drrrrrd....', '.dwrrrwd....', '.dwwrwwd....', '.dwwwwwd....', '.dccwccd....', '.dwwwwwd....', '.dddwddd....', '.ddddddd....'];
  const BOOT = ['.........dd.', '..........rd', '..........rd', 'ddddd.....rd', 'drrrd....drd', 'dwrwd....drd', 'drwrd...drd.', 'drrrdddddrd.', 'drmrmrmrrd..', 'drrrrrrrd...', 'dddddddd....', 'ddd.........'];
  const DANCES = {
    cumbia: {
      draw: cumbia, bpm: 90, sub: 8, still: 2.5, title: '¡Feliz cumbia!', bless: 'Que Dios ilumine tu camino', caption: 'Cumbia 快樂！願上帝照亮你的路',
      alt: '像素鱷魚穿著大圓裙，舉著蠟燭繞圈跳 cumbia，把想扣到牠頭上的草帽趕走',
      bg: ['#5d1f3c', '#7a2a4d'], box: [MUST, DMUST, '#f0d486'], prop: CANDLE,
      rows: [[0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15], [2, 6, 10, 14]], kick: [0, 8]
    },
    wepa: {
      draw: wepa, bpm: 96, sub: 8, still: .75, title: '¡Weeepaaa!', bless: 'Dios bendiga tus tenis', caption: '嗨起來！上帝保佑你的球鞋',
      alt: '同一隻像素鱷魚換上棒球帽、寬褲和球鞋，在加油站跳 cumbia wepa，後仰、踢腳跟、轉身換邊',
      bg: ['#3f5b65', '#4e6f7b'], box: ['#e6dbc4', '#b5a482', WHITE], prop: SHOE,
      rows: [[0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15], [0, 4, 8, 12]], kick: [0, 4, 8, 12]
    },
    reggaeton: {
      draw: reggaeton, bpm: 96, sub: 8, still: .5, title: '¡Feliz perreo!', bless: 'Dios te bendiga', caption: 'Perreo 快樂！上帝保佑你',
      alt: '像素小狗手撐膝蓋，跟著 dembow 左右甩屁股，越蹲越低',
      bg: ['#e9a9be', '#f2c3d1'], box: [ROSE, DROSE, '#e67ca2'], prop: CUP,
      rows: [[3, 6, 11, 14], [0, 4, 8, 12]], kick: [0, 4, 8, 12]
    },
    guaracha: {
      draw: guaracha, bpm: 128, sub: 4, still: 4.5, title: '¡Feliz guaracha!', bless: 'Buenos días, ¿ya dormiste?', caption: 'Guaracha 快樂！早安，你睡了沒？',
      alt: '戴墨鏡的像素鸚鵡拍著翅膀，兩腳輪流踏地，像在踩蒼蠅',
      bg: ['#e0bd57', '#ebcf7f'], box: [BLUE, DBLUE, '#a9c3c9'], prop: CUP,
      rows: [[2, 6, 10, 14], [0, 4, 8, 12]], kick: [0, 4, 8, 12]
    }
    ,
    sonidero: {
      draw: sonidero, bpm: 92, sub: 8, still: 1, title: '¡Saludos!', bless: 'Saludos a toda la familia', caption: '大家好！向你們全家人問好',
      alt: '兩隻像素公雞牽著翅膀跳 cumbia sonidera，一隻拿麥克風喊 saludos，另一隻在翅膀下轉圈',
      bg: ['#b93c6b', '#cc4b7a'], box: ['#4f443b', '#332c26', '#6d6055'], prop: MIC,
      rows: [[0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15], [2, 6, 10, 14]], kick: [0, 8]
    },
    cumbiaton: {
      draw: cumbiaton, bpm: 108, sub: 8, still: .375, title: '¡Feliz cumbiatón!', bless: 'San Juditas te cuide', caption: 'Cumbiatón 快樂！願聖猶達照顧你',
      alt: '像素墨西哥無毛犬頂著白帽子，張開雙手、腳輪流往後勾，跳 cumbiatón',
      bg: ['#dccfb2', '#e9dfc9'], box: [RED, '#7f211f', '#d86a62'], prop: CANDLE,
      rows: [[3, 6, 11, 14], [0, 4, 8, 12]], kick: [0, 4, 8, 12]
    },
    neoperreo: {
      draw: neoperreo, bpm: 96, sub: 8, still: .5, title: '¡Feliz neoperreo!', bless: 'Dios te bendiga, reina', caption: 'Neoperreo 快樂！女王，上帝保佑你',
      alt: '像素貓留著長指甲，一手舉手機自拍，一邊蹲低甩臀',
      bg: ['#33293f', '#453852'], box: [LAV, DLAV, '#d9cae3'], prop: PHONE,
      rows: [[3, 6, 11, 14], [0, 4, 8, 12]], kick: [0, 4, 8, 12]
    },
    latincore: {
      draw: latincore, bpm: 160, sub: 4, still: 4.5, title: '¡Feliz latincore!', bless: 'Dios te bendiga uwu', caption: 'Latincore 快樂！上帝保佑你 uwu',
      alt: '像素兔子一臉 uwu，每一拍都跳起來，畫面偶爾故障錯位',
      bg: ['#a9cdd0', '#c0dddf'], box: [PINK, '#c96f91', '#fbd3e0'], prop: PHONE,
      rows: [[2, 6, 10, 14], [0, 4, 8, 12]], kick: [0, 4, 8, 12]
    },
    party: {
      draw: party, bpm: 120, sub: 4, still: .5, res: 2, title: '¡Feliz fiesta!', bless: 'Dios les bendiga a todes', caption: '派對快樂！上帝保佑每一個人（todes 是不分性別的「大家」）',
      alt: '全部的像素動物擠在一個螢幕裡一起跳舞',
      bg: [ROSE, MUST, BLUE, PINK], box: ['#e6dbc4', '#b5a482', WHITE], prop: CUP,
      rows: [], kick: [0, 4, 8, 12]
    },
    bubbling: {
      draw: bubbling, bpm: 140, sub: 8, still: 8.5, title: 'Bon bubbling!', bless: 'Bon dia, dushi', caption: 'Bubbling 快樂！早安，親愛的（庫拉索的 Papiamentu 語）',
      warp: b => { const n = floor(b / 18.8), t = b - n * 18.8; return n * 16 + (t < 10.8 ? t / 1.35 : 8 + t - 10.8); }, unwarp: m => { const n = floor(m / 16), t = m - n * 16; return n * 18.8 + (t < 8 ? t * 1.35 : 10.8 + t - 8); },
      alt: '像素倉鼠站在轉動的唱片上開合膝蓋，唱片從 33 轉切到 45 轉，倉鼠突然加速',
      bg: ['#cf6f33', '#df8549'], box: [BLUE, DBLUE, '#a9c3c9'], prop: VINYL,
      rows: [[3, 6, 11, 14], [0, 4, 8, 12]], kick: [0, 4, 8, 12]
    },
    kuduro: {
      draw: kuduro, bpm: 140, sub: 4, still: .5, title: 'Feliz kuduro!', bless: 'Bom dia, família!', caption: 'Kuduro 快樂！早安，各位家人（葡萄牙文）',
      alt: '長角的像素大黑馬羚高抬膝、寬蹲、頓點甩臀，跳 kuduro',
      bg: ['#852b28', '#9b3a34'], box: [MUST, DMUST, '#f0d486'], prop: CUP,
      rows: [[3, 6, 10, 14], [0, 4, 8, 12]], kick: [0, 4, 8, 12]
    },
    tribal: {
      draw: tribal, bpm: 130, sub: 8, still: 1.5, title: '¡Feliz tribal!', bless: 'Que Dios guíe tus pasos', caption: 'Tribal 快樂！願上帝指引你的舞步',
      alt: '像素犰狳穿著超長尖頭靴和牛仔襯衫，併攏膝蓋左右扭，把帽子拋起來用鞋尖接住',
      bg: ['#4b6a5a', '#5b7d6b'], box: [ORANGE, '#a4531f', '#f0a878'], prop: BOOT,
      rows: [[0, 3, 6, 8, 11, 14], [0, 4, 8, 12]], kick: [0, 4, 8, 12]
    }
  };

  const CSS = `.tia{position:relative;display:block;aspect-ratio:400/520;overflow:hidden;container-type:inline-size}
.tia svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.tia canvas{position:absolute;left:16.725%;top:19.23%;width:66.55%;height:46.54%;display:block;border-radius:1.4cqw}
.tia text{font-family:Fraunces,Georgia,serif;font-style:italic;font-weight:900;text-anchor:middle}
.tia .tw{transform-box:fill-box;transform-origin:center;animation:tiatw 1.6s steps(5) infinite}
@keyframes tiatw{0%,100%{scale:.35;opacity:.4}50%{scale:1;opacity:1}}
.tia.off .tw{animation-play-state:paused}
@media(prefers-reduced-motion:reduce){.tia .tw{animation:none}}`;
  let uid = 0;

  function frame(d, id) {
    const [c, dk, lt] = d.box;
    const rays = Array.from({ length: 12 }, (_, i) => { const a = i * TAU / 12, w = TAU / 48; return `<path d="M200 255L${200 + cos(a - w) * 520} ${255 + sin(a - w) * 520}L${200 + cos(a + w) * 520} ${255 + sin(a + w) * 520}Z" fill="${d.bg[1 + i % (d.bg.length - 1)]}"/>`; }).join('');
    const cone = x => `<circle cx="${x}" cy="387" r="37" fill="${dk}"/><circle cx="${x}" cy="387" r="33" fill="${INK}"/><g class="cone" style="transform-origin:${x}px 387px"><circle cx="${x}" cy="387" r="27" fill="#3a332d"/><circle cx="${x}" cy="387" r="21" fill="#2a2520"/><circle cx="${x}" cy="387" r="10" fill="${c}"/><path d="M${x - 6} 383a7 7 0 0 1 6-4" stroke="${WHITE}" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;
    const big = (t, y, size, rot) => `<g transform="rotate(${rot} 200 ${y})" font-size="${size}" stroke-linejoin="round"><text x="203" y="${y + 5}" stroke="${INK}" stroke-width="13" fill="${INK}">${t}</text><text x="200" y="${y}" stroke="${WHITE}" stroke-width="9" fill="${WHITE}">${t}</text><text x="200" y="${y}" ${size > 40 ? `stroke="${DROSE}" stroke-width="2.5" fill="url(#${id}g)"` : `fill="${DROSE}"`}>${t}</text></g>`;
    return `<svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${d.alt}"><defs>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset=".12" stop-color="#ffd1e0"/><stop offset=".5" stop-color="${ROSE}"/><stop offset=".52" stop-color="#b43365"/><stop offset=".9" stop-color="${MUST}"/></linearGradient>
<linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lt}"/><stop offset=".4" stop-color="${c}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>
<rect width="400" height="540" fill="${d.bg[0]}"/>${rays}
<g transform="translate(-20 -26.5) scale(1.1)"><path d="M120 100V62a16 16 0 0 1 16-16h128a16 16 0 0 1 16 16v38" fill="none" stroke="${INK}" stroke-width="14"/>
<rect x="60" y="96" width="292" height="346" rx="20" fill="${INK}"/>
<rect x="52" y="88" width="296" height="346" rx="20" fill="${dk}" stroke="${INK}" stroke-width="4"/>
<rect x="54" y="90" width="286" height="336" rx="18" fill="url(#${id}b)"/>
<rect x="67" y="103" width="264" height="242" rx="13" fill="${INK}"/>
${cone(118)}${cone(282)}
<rect x="178" y="362" width="44" height="6" rx="3" fill="${dk}"/><rect x="178" y="376" width="44" height="6" rx="3" fill="${dk}"/><rect x="178" y="390" width="44" height="6" rx="3" fill="${dk}"/>
<circle class="led" cx="200" cy="411" r="5" fill="${INK}" stroke="${dk}" stroke-width="2"/></g>
${bmp(ROSEPX, 4, 414, 5.2, { d: '#5e1734', r: ROSE, p: '#f6b3ca', g: DGREEN })}${bmp(ROSEPX, 40, 450, 3.8, { d: '#5e1734', r: '#e67ca2', p: '#fbd6e2', g: DGREEN })}
${bmp(d.prop, 336, 414, 5.2, { d: INK, w: WHITE, r: ROSE, c: '#cdbfa3', m: '#ffcf4d' })}
${big(d.title, 68, d.title.length > 16 ? 41 : d.title.length > 15 ? 44 : 51, -4)}${big(d.bless, 495, d.bless.length > 21 ? 27 : 32, 0)}
${[[30, 40, 15], [374, 34, 20], [24, 200, 13], [378, 250, 16], [366, 150, 9], [30, 330, 9], [352, 82, 10], [58, 92, 11], [376, 366, 10]].map(([x, y, r], i) => star(x, y, r, i % 3 ? WHITE : d.bg[0] === MUST ? ROSE : MUST, i)).join('')}</svg>`;
  }

  const LUM = c => { const [r, g, b] = hex(c); return (r * .3 + g * .59 + b * .11) / 255; };
  const LCD = ['#2c3327', '#5d6a4c', '#8f9c74', '#b9c49b'];
  const mono = c => { const l = LUM(c); return hex(l < .2 ? LCD[0] : l < .52 ? LCD[1] : l < .74 ? LCD[2] : '#d3dbb9'); };

  tiaDance.has = name => Object.hasOwn(DANCES, name);
  return tiaDance;
  function tiaDance(el, name, opt = {}) {
    const d = DANCES[name], id = 'tia' + uid++, k2 = d.res || 1, w = W * k2, h = H * k2;
    if (!document.getElementById('tia-css')) { const s = document.createElement('style'); s.id = 'tia-css'; s.textContent = CSS; document.head.append(s); }
    el.classList.add('tia', 'off'); el.innerHTML = frame(d, id) + `<canvas width="${W * S}" height="${H * S}" aria-hidden="true"></canvas>`;
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), cones = el.querySelectorAll('.cone'), led = el.querySelector('.led');
    const small = document.createElement('canvas'); small.width = w; small.height = h; const sg = small.getContext('2d');
    const shade = document.createElement('canvas'); shade.width = w; shade.height = h; const hg = shade.getContext('2d');
    const p = new Pix(w, h); let isMono = !!opt.mono, back, last = -1, raf = 0, t0 = 0, at = d.still, on = false, seen = false;

    function buildBack() {
      back = document.createElement('canvas'); back.width = W * S; back.height = H * S; const k = back.getContext('2d');
      const pal = isMono ? ['#c5cfa8', '#b7c299', '#a5b187'] : ['#ece9d2', '#dcdcc4', '#c6cbb4'];
      const r = (x, y, w, h, c) => { k.fillStyle = pal[c]; k.fillRect(x * S, y * S, w * S, h * S); };
      r(0, 0, W, H, 0); SCENE[name](r);
      r(0, 58, W, 16, 1); for (let i = 0; i < 24; i++) r((i * 29) % W, 60 + (i * 7) % 12, 3, 1, 2);
      r(0, 74, W, 6, 0);
    }
    function draw(b) {
      p.clear(); d.draw(p, b);
      const im = sg.createImageData(w, h), sh = hg.createImageData(w, h);
      p.out.forEach((c, i) => { if (!c) return; const q = isMono ? mono(c) : hex(c); im.data.set([q[0], q[1], q[2], 255], i * 4); sh.data.set([40, 45, 30, 60], i * 4); });
      const s = floor(b * 4) % 16, ink = isMono ? hex(LCD[0]) : hex(INK), dim = isMono ? hex(LCD[2]) : hex('#b3b59c'), hot = isMono ? ink : hex(ROSE);
      d.rows.forEach((row, j) => { for (let i = 0; i < 16; i++) { const has = row.includes(i), c = has ? (i === s ? hot : ink) : i === s ? dim : null; if (c) for (let x = 0; x < 4 * k2; x++) for (let y = 0; y < 2 * k2; y++) im.data.set([c[0], c[1], c[2], 255], (((74 + j * 3) * k2 + y) * w + (4 + i * 5) * k2 + x) * 4); } });
      sg.putImageData(im, 0, 0); hg.putImageData(sh, 0, 0);
      g.imageSmoothingEnabled = false; g.drawImage(back, 0, 0);
      g.drawImage(shade, 3 / k2, 3 / k2, W * S, H * S); g.drawImage(small, 0, 0, W * S, H * S);
      g.fillStyle = 'rgba(255,255,255,.13)';      // 液晶格線
      for (let x = 0; x < w; x++) g.fillRect(x * S / k2, 0, 1 / k2, H * S); for (let y = 0; y < h; y++) g.fillRect(0, y * S / k2, W * S, 1 / k2);
      const hit = d.kick.some(q => ((b * 4) % 16 - q + 16) % 16 < 1);
      cones.forEach(c => { c.style.transform = hit && on ? 'scale(1.09)' : 'none'; }); led.setAttribute('fill', hit ? '#ffcf4d' : INK);
    }
    const tick = now => {
      raf = requestAnimationFrame(tick);
      const q = max(0, (now - t0) / 60000 * d.bpm), n = floor((d.warp ? d.warp(q) : q) * d.sub); if (n === last) return; last = n; at = n / d.sub; draw(at);
    };
    const still = matchMedia('(prefers-reduced-motion:reduce)');
    let want = false;
    const stop = () => { on = false; el.classList.add('off'); cancelAnimationFrame(raf); };
    const motion = e => e.matches ? (at = d.still, api.pause()) : api.play();
    const api = {
      caption: d.caption,                         // 西文的中文翻譯，放在圖外
      play() { want = true; if (on || !seen) return; on = true; el.classList.remove('off'); t0 = performance.now() - (d.unwarp ? d.unwarp(at) : at) * 60000 / d.bpm; raf = requestAnimationFrame(tick); },
      pause() { want = false; stop(); draw(at); },
      setMono(v) { isMono = v; buildBack(); draw(at); },
      get running() { return on; },
      show(b) { api.pause(); at = b; draw(b); },
      destroy() { want = false; stop(); io.disconnect(); still.removeEventListener('change', motion); el.innerHTML = ''; }
    };
    const io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (!seen) stop(); else if (want) api.play(); }); io.observe(el);
    buildBack(); draw(at); if (!still.matches) api.play(); else api.pause();
    still.addEventListener('change', motion);
    return api;
  };
})();
