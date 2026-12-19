// Общая логика сертификатов Art Mosaic: шрифты, отрисовка оборота, кодирование ссылки
const AM = (() => {
  const W = 2481, H = 1419, S = W / 794;
  const FONTS = [['caveat', 'Caveat', '700', 1.55], ['marck', 'Marck Script', '400', 1.35], ['bad', 'Bad Script', '400', 1.1], ['comfortaa', 'Comfortaa', '700', 1.0]];
  const DESIGNS = [['phrase', 'Всё сложится'], ['phrase_cap', 'Всё сложится + подпись'], ['logo', 'Логотип'], ['logo_cap', 'Логотип + подпись'], ['cake', 'С днём рождения'], ['phoenix', 'Феникс'], ['phoenix_phrase', 'Феникс + «Всё сложится»'], ['tree', 'Ёлка — С Новым годом'], ['sky', 'Самолёт — Мозаичное небо'], ['nsk', 'Новосибирск']];
  const img = k => 'img/' + k + '.jpg';
  const thumb = k => 'img/t_' + k + '.jpg';
  const load = src => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
  const fmtSum = v => { const n = Math.round(+v || 0); return n ? n.toLocaleString('ru-RU').replace(/ |,/g, ' ') + ' ₽' : ''; };
  const fmtDate = v => { if (!v) return ''; const [y, m, d] = v.split('-'); return `${d}.${m}.${y}`; };
  function fitText(ctx, text, x, y, maxW, size, weight, family, color) {
    let s = size; ctx.fillStyle = color;
    do { ctx.font = `${weight} ${s * S}px ${family}`; if (ctx.measureText(text).width <= maxW * S) break; s -= .5; } while (s > 10);
    ctx.fillText(text, x * S, y * S);
  }
  async function fontsReady() {
    try { await Promise.all(['700 20px Caveat', '400 20px "Marck Script"', '400 20px "Bad Script"', '700 20px Comfortaa'].map(f => document.fonts.load(f, 'Дарье ₽ 0123'))); } catch (e) {}
  }
  // d = {who, what, sum, till(YYYY-MM-DD), num, font}
  function drawBack(canvas, backImg, d) {
    const c = canvas.getContext('2d'); c.drawImage(backImg, 0, 0, W, H); c.textBaseline = 'alphabetic';
    const F = FONTS.find(f => f[0] === d.font) || FONTS[0], fam = `'${F[1]}', cursive`, w = F[2], k = F[3], col = '#7A2E92';
    fitText(c, (d.who || '').trim(), 150, 178, 600, 20 * k, w, fam, col);
    fitText(c, (d.what || '').trim(), 150, 241, 600, 20 * k, w, fam, col);
    if (d.hide) { // номинал скрыт: убираем поле «Номинал», «Действует до» переносим на его место
      c.fillStyle = '#FFFBFC'; c.fillRect(146 * S, 254 * S, 620 * S, 62 * S);
      const sx = (backImg.naturalWidth || backImg.width) / 794; c.drawImage(backImg, 462 * sx, 256 * sx, 300 * sx, 58 * sx, 148 * S, 256 * S, 300 * S, 58 * S);
      c.fillStyle = '#E3D2DA'; c.fillRect(436 * S, 309.9 * S, 314 * S, 1.1 * S);
      fitText(c, fmtDate(d.till), 150, 304, 450, 20 * k, w, fam, col);
    } else {
      fitText(c, fmtSum(d.sum), 150, 304, 286, 20 * k, w, fam, '#2B0F3D');
      fitText(c, fmtDate(d.till), 464, 304, 286, 20 * k, w, fam, col);
    }
    fitText(c, (d.num || '').trim(), 672, 51, 80, 12, 700, fam, col);
    if (d.ny) drawNY(canvas, 'back');
  }
  function drawFront(canvas, frontImg, d) { canvas.getContext('2d').drawImage(frontImg, 0, 0, W, H); if (d && d.ny) drawNY(canvas, 'front'); }
  // компактная ссылка: JSON -> UTF-8 -> base64url
  function encode(d) {
    const o = { d: d.design, w: d.who, o: d.what, s: d.sum, t: d.till, n: d.num, f: d.font }; if (d.one) o.x = 1; if (d.ny) o.y = 1; if (d.hide) { delete o.s; o.h = 1; }
    const b = new TextEncoder().encode(JSON.stringify(o)); let bin = ''; b.forEach(x => bin += String.fromCharCode(x));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(s) {
    try {
      s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
      const bin = atob(s), b = Uint8Array.from(bin, ch => ch.charCodeAt(0));
      const o = JSON.parse(new TextDecoder().decode(b));
      return { design: o.d, who: o.w, what: o.o, sum: o.s, till: o.t, num: o.n, font: o.f, one: !!o.x, ny: !!o.y, hide: !!o.h };
    } catch (e) { return null; }
  }
  function pdf(frontCanvas, backCanvas) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [210, 120], compress: true });
    doc.addImage(frontCanvas.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, 210, 120);
    doc.addPage([210, 120], 'landscape');
    doc.addImage(backCanvas.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, 210, 120);
    return doc.output('blob');
  }
  // одна страница: лицо сверху, оборот снизу — удобно переслать одним файлом
  function pdfOne(frontCanvas, backCanvas) {
    const { jsPDF } = window.jspdf, gap = 6, ph = 120 * 2 + gap;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [210, ph], compress: true });
    doc.setFillColor(255, 242, 247); doc.rect(0, 0, 210, ph, 'F');
    doc.addImage(frontCanvas.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, 210, 120);
    doc.addImage(backCanvas.toDataURL('image/jpeg', .9), 'JPEG', 0, 120 + gap, 210, 120);
    return doc.output('blob');
  }
  // универсальная компактная ссылка для любых данных
  function encodeObj(o) {
    const b = new TextEncoder().encode(JSON.stringify(o)); let bin = ''; b.forEach(x => bin += String.fromCharCode(x));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeObj(s) {
    try {
      s = (s || '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
      const b = Uint8Array.from(atob(s), ch => ch.charCodeAt(0)); return JSON.parse(new TextDecoder().decode(b));
    } catch (e) { return null; }
  }
  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const fmtLong = v => { if (!v) return ''; const [, m, d] = v.split('-'); return `${+d} ${MONTHS[+m - 1]}`; };
  function when(d) {
    const t = d.t1 ? (d.t2 ? `${d.t1}–${d.t2}` : `в ${d.t1}`) : '';
    return [fmtLong(d.date), t].filter(Boolean).join(', ');
  }
  function wrap(ctx, text, maxW) {
    const out = [];
    for (const para of String(text || '').split(/\n/)) {
      let line = '';
      for (const w of para.split(/\s+/).filter(Boolean)) {
        const t = line ? line + ' ' + w : w;
        if (ctx.measureText(t).width <= maxW || !line) line = t; else { out.push(line); line = w; }
      }
      out.push(line);
    }
    return out;
  }
  async function inviteFontsReady() {
    try { await Promise.all(['800 20px Unbounded', '500 20px Unbounded', '700 20px Manrope', '600 20px Manrope'].map(f => document.fonts.load(f, 'Приглашение ART 0123'))); } catch (e) {}
    return fontsReady();
  }
  // приглашение на ДР одной стороной, формат карточки сертификата. Слева торт из плитки (f_cake), справа плашка с текстом —
  // она закрывает надпись «С днём рождения», т.к. гостя не поздравляют, а приглашают. d = {name, date, t1, t2, note}
  function drawInvite(canvas, front, d) {
    const c = canvas.getContext('2d'), s = S;
    const INK = '#2B0F3D', PINK = '#E23C80', VIO = '#7A2E92', MUTED = '#9A7C95', LINE = '#E3C6D6';
    const UNB = 'Unbounded, "Arial Black", sans-serif', MAN = 'Manrope, sans-serif', HAND = "'Caveat', cursive";
    const font = (wt, px, f) => { c.font = `${wt} ${px * s}px ${f}`; };
    const ls = v => { try { c.letterSpacing = v; } catch (e) {} };
    const fit = (t, wt, px, f, maxW) => { do { font(wt, px, f); px -= .5; } while (c.measureText(t).width > maxW * s && px > 8); };
    const label = (t, x, y) => { font(500, 8, UNB); c.fillStyle = MUTED; ls(`${1.5 * s}px`); c.fillText(t, x * s, y * s); ls('0px'); };
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (front) c.drawImage(front, 0, 0, W, H); else { c.fillStyle = '#FBE3EE'; c.fillRect(0, 0, W, H); }
    const PX = 350, PY = 24, PW = 426, PH = 406;
    c.shadowColor = 'rgba(122,46,146,.22)'; c.shadowBlur = 18 * s; c.shadowOffsetY = 4 * s;
    c.fillStyle = '#FFFBFD'; c.beginPath(); c.roundRect(PX * s, PY * s, PW * s, PH * s, 14 * s); c.fill();
    c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
    const X = PX + 26, R = PX + PW - 24;
    font(800, 24, UNB); c.fillStyle = INK; c.fillText('Приглашение', X * s, 66 * s);
    font(800, 15.5, UNB); c.fillStyle = PINK; c.fillText('на день рождения', X * s, 89 * s);
    ['#7A2E92', '#E23C80', '#7C7CFF', '#F7841E', '#FFD92B'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.roundRect((X + i * 11) * s, 98 * s, 7 * s, 7 * s, 1.6 * s); c.fill(); });
    const name = (d.name || '').trim(), hi = name ? `${name} ждёт тебя в гости!` : 'Ждём тебя в гости!';
    fit(hi, 700, 29, HAND, R - X); c.fillStyle = VIO; c.fillText(hi, X * s, 142 * s);
    label('КОГДА', X, 172);
    const day = fmtLong(d.date), tm = d.t1 ? (d.t2 ? `${d.t1}–${d.t2}` : `в ${d.t1}`) : '';
    const wn = [day, tm].filter(Boolean).join(', ');
    if (wn) { fit(wn, 700, 29, HAND, R - X); c.fillStyle = VIO; c.fillText(wn, X * s, 201 * s); }
    c.strokeStyle = LINE; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(X * s, 209 * s); c.lineTo(R * s, 209 * s); c.stroke();
    label('ГДЕ', X, 234);
    font(700, 13, MAN); c.fillStyle = INK; c.fillText('Комсомольский пр-т, 24', X * s, 252 * s);
    font(600, 11.5, MAN); c.fillStyle = MUTED; c.fillText('8 этаж · офис 815', X * s, 268 * s);
    const note = (d.note || '').trim();
    if (note) { let px = 12; let ln; do { font(600, px, MAN); ln = wrap(c, note, (R - X) * s); px -= .5; } while (ln.length > 3 && px > 8);
      c.fillStyle = INK; ln.slice(0, 3).forEach((l, i) => c.fillText(l, X * s, (300 + i * px * 1.45) * s)); }
    font(800, 9, UNB); c.fillStyle = INK; ls(`${1 * s}px`); c.fillText('ART MOSAIC', X * s, 398 * s); ls('0px');
    font(600, 10, MAN); c.fillStyle = MUTED; c.fillText('+7 913 002-95-52', X * s, 412 * s);
    font(700, 26, HAND); c.fillStyle = PINK; c.textAlign = 'right'; c.fillText('Всё сложится!', R * s, 410 * s);
    c.restore();
  }
  // сертификат одной стороной: слева феникс или торт из плитки, справа плашка с полями (закрывает надпись на исходной картинке)
  // d = {who, what, sum, till, num, font}
  function drawCert1(canvas, front, d) {
    const c = canvas.getContext('2d'), s = S;
    const INK = '#2B0F3D', PINK = '#E23C80', VIO = '#7A2E92', MUTED = '#9A7C95', LINE = '#E3C6D6';
    const UNB = 'Unbounded, "Arial Black", sans-serif', MAN = 'Manrope, sans-serif';
    const F = FONTS.find(f => f[0] === d.font) || FONTS[0], HAND = `'${F[1]}', cursive`, HW = F[2], k = F[3];
    const font = (wt, px, f) => { c.font = `${wt} ${px * s}px ${f}`; };
    const ls = v => { try { c.letterSpacing = v; } catch (e) {} };
    const fit = (t, wt, px, f, maxW) => { do { font(wt, px, f); px -= .5; } while (c.measureText(t).width > maxW * s && px > 8); };
    const label = (t, x, y) => { font(500, 8, UNB); c.fillStyle = MUTED; ls(`${1.5 * s}px`); c.fillText(t, x * s, y * s); ls('0px'); };
    const line = (a, b, y) => { c.strokeStyle = LINE; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(a * s, y * s); c.lineTo(b * s, y * s); c.stroke(); };
    const val = (t, x, y, maxW, col) => { if (!t) return; fit(t, HW, 21 * k, HAND, maxW); c.fillStyle = col; c.fillText(t, x * s, y * s); };
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (front) c.drawImage(front, 0, 0, W, H); else { c.fillStyle = '#FBE3EE'; c.fillRect(0, 0, W, H); }
    const PX = 366, PY = 24, PW = 410, PH = 406;
    c.shadowColor = 'rgba(122,46,146,.22)'; c.shadowBlur = 18 * s; c.shadowOffsetY = 4 * s;
    c.fillStyle = '#FFFBFD'; c.beginPath(); c.roundRect(PX * s, PY * s, PW * s, PH * s, 14 * s); c.fill();
    c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
    const X = PX + 26, R = PX + PW - 24, MID = X + (R - X) / 2 + 6;
    font(800, 23, UNB); c.fillStyle = INK; c.fillText('Подарочный', X * s, 66 * s);
    c.fillStyle = PINK; c.fillText('сертификат', X * s, 93 * s);
    ['#7A2E92', '#E23C80', '#7C7CFF', '#F7841E', '#FFD92B'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.roundRect((X + i * 11) * s, 103 * s, 7 * s, 7 * s, 1.6 * s); c.fill(); });
    const num = (d.num || '').trim();
    if (num) { font(500, 8, UNB); c.fillStyle = MUTED; c.textAlign = 'right'; c.fillText('№', (R - 54) * s, 52 * s); c.textAlign = 'left'; line(R - 50, R, 56); val(num, R - 48, 52, 48, VIO); }
    label('ДЛЯ КОГО', X, 136); line(X, R, 172); val((d.who || '').trim(), X, 166, R - X, VIO);
    label('НА ЧТО', X, 190); line(X, R, 226); val((d.what || '').trim(), X, 220, R - X, VIO);
    if (d.hide) { label('ДЕЙСТВУЕТ ДО', X, 244); line(X, R, 280); val(fmtDate(d.till), X, 274, R - X, VIO); }
    else {
      label('НОМИНАЛ', X, 244); line(X, MID - 14, 280); val(fmtSum(d.sum), X, 274, MID - 14 - X, INK);
      label('ДЕЙСТВУЕТ ДО', MID, 244); line(MID, R, 280); val(fmtDate(d.till), MID, 274, R - MID, VIO);
    }
    font(700, 11.5, MAN); c.fillStyle = INK; c.fillText('Запишитесь заранее', X * s, 322 * s);
    const w1 = c.measureText('Запишитесь заранее ').width;
    font(600, 11.5, MAN); c.fillStyle = MUTED; c.fillText('по телефону +7 913 002-95-52', X * s + w1, 322 * s);
    c.fillText('Комсомольский пр-т, 24 · 8 этаж · офис 815', X * s, 339 * s);
    font(800, 9, UNB); c.fillStyle = INK; ls(`${1 * s}px`); c.fillText('ART MOSAIC', X * s, 404 * s); ls('0px');
    font(600, 10, MAN); c.fillStyle = MUTED; c.fillText('мозаичная мастерская', X * s, 417 * s);
    if (d.design !== 'brand') { font(700, 26, "'Caveat', cursive"); c.fillStyle = PINK; c.textAlign = 'right'; c.fillText('Всё сложится!', R * s, 414 * s); }
    c.restore();
    if (d.ny) drawNY(canvas, 'one');
  }
  // ── Новогоднее оформление (рисуется поверх готовой стороны) ──
  // ветки ели из «плиток»-иголок, стеклянные шары-мозаики, гирлянда-плитки, снежинки из ромбиков. Всё детерминировано (seed).
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const NY_GREEN = ['#1B6E52', '#22835F', '#2D9B70', '#39AF80', '#167A5A', '#4BBF8D', '#2A8A66'];
  const NY_BALL = ['#E23C80', '#7A2E92', '#7C7CFF', '#F7841E', '#FFC928'];
  function kite(c, x, y, ang, len, w) { // плитка-иголка
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    c.beginPath(); c.moveTo(x * S, y * S);
    c.lineTo((x + dx * len * .45 + nx * w) * S, (y + dy * len * .45 + ny * w) * S);
    c.lineTo((x + dx * len) * S, (y + dy * len) * S);
    c.lineTo((x + dx * len * .45 - nx * w) * S, (y + dy * len * .45 - ny * w) * S);
    c.closePath(); c.fill();
  }
  function branch(c, x0, y0, ang, len, r, needle = 17) {
    const pts = []; const bend = (r() - .5) * .35;
    for (let i = 0; i <= 40; i++) { const t = i / 40, a = ang + bend * t; pts.push([x0 + Math.cos(a) * len * t, y0 + Math.sin(a) * len * t, a]); }
    c.strokeStyle = '#5A3424'; c.lineWidth = 2.2 * S; c.lineCap = 'round';
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x * S, y * S) : c.moveTo(x * S, y * S)); c.stroke();
    // боковые веточки
    [[.3, 1], [.5, -1], [.68, 1]].forEach(([t, sd]) => {
      const [x, y, a] = pts[Math.round(t * 40)]; const sa = a + sd * .62, sl = len * (.42 - t * .25);
      c.strokeStyle = '#5A3424'; c.lineWidth = 1.4 * S; c.beginPath(); c.moveTo(x * S, y * S); c.lineTo((x + Math.cos(sa) * sl) * S, (y + Math.sin(sa) * sl) * S); c.stroke();
      for (let k = 1; k <= 9; k++) { const q = k / 9, px = x + Math.cos(sa) * sl * q, py = y + Math.sin(sa) * sl * q, L = needle * .8 * (1 - q * .45);
        [-1, 1].forEach(s2 => { c.fillStyle = NY_GREEN[(r() * NY_GREEN.length) | 0]; kite(c, px, py, sa + s2 * (.75 + r() * .25), L * (.85 + r() * .3), 1.5); }); }
    });
    for (let i = 2; i <= 40; i++) {
      const [x, y, a] = pts[i], q = i / 40, L = needle * (1 - q * .5);
      for (const s2 of [-1, 1]) for (const off of [.45, .8, 1.15]) {
        c.fillStyle = NY_GREEN[(r() * NY_GREEN.length) | 0];
        kite(c, x, y, a + s2 * (off + (r() - .5) * .2), L * (.8 + r() * .35), 1.9);
      }
    }
    return pts;
  }
  function ball(c, x, y, rad, col, r, hang = 0) {
    if (hang) { c.strokeStyle = '#C99A2E'; c.lineWidth = .9 * S; c.beginPath(); c.moveTo(x * S, (y - rad - hang) * S); c.lineTo(x * S, (y - rad) * S); c.stroke(); }
    c.fillStyle = '#D9A93A'; c.beginPath(); c.roundRect((x - rad * .28) * S, (y - rad - 3.2) * S, rad * .56 * S, 4 * S, 1 * S); c.fill();
    c.save(); c.beginPath(); c.arc(x * S, y * S, rad * S, 0, 7); c.fillStyle = col; c.fill(); c.clip();
    // мозаичные швы
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .9 * S;
    for (let i = 0; i < 6; i++) { const a = r() * 6.28, b = a + 1.6 + r() * 2; c.beginPath(); c.moveTo((x + Math.cos(a) * rad) * S, (y + Math.sin(a) * rad) * S); c.lineTo((x + Math.cos(b) * rad) * S, (y + Math.sin(b) * rad) * S); c.stroke(); }
    const g = c.createRadialGradient((x - rad * .35) * S, (y - rad * .4) * S, 0, x * S, y * S, rad * S);
    g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.35, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(40,0,40,.22)');
    c.fillStyle = g; c.fillRect((x - rad) * S, (y - rad) * S, rad * 2 * S, rad * 2 * S); c.restore();
  }
  function flake(c, x, y, rad, rot, col = '#FFFFFF', edge = '#8E86F2') {
    c.save(); c.translate(x * S, y * S); c.rotate(rot); c.fillStyle = col; c.strokeStyle = edge; c.lineWidth = 1.1 * S; c.lineJoin = 'round';
    c.shadowColor = 'rgba(122,46,146,.28)'; c.shadowBlur = 4 * S; c.shadowOffsetY = 1 * S;
    const rh = (d0, d1, w, a) => { const ca = Math.cos(a), sa = Math.sin(a), m = (d0 + d1) / 2;
      c.beginPath(); c.moveTo(ca * d0 * S, sa * d0 * S); c.lineTo((ca * m - sa * w) * S, (sa * m + ca * w) * S); c.lineTo(ca * d1 * S, sa * d1 * S); c.lineTo((ca * m + sa * w) * S, (sa * m - ca * w) * S); c.closePath(); c.fill(); c.stroke(); };
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3; rh(rad * .14, rad * .62, rad * .1, a); rh(rad * .64, rad, rad * .08, a);
      const bx = Math.cos(a) * rad * .5, by = Math.sin(a) * rad * .5;
      [-1, 1].forEach(sd => { const b = a + sd * .8; c.save(); c.translate(bx * S, by * S); rh(0, rad * .34, rad * .06, b); c.restore(); });
    }
    c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; c[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rad * .16 * S, Math.sin(a) * rad * .16 * S); } c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  function garland(c, x1, x2, y, sag, n, r) {
    const swags = n, sw = (x2 - x1) / swags, pt = t => { const i = Math.min(swags - 1, Math.floor(t * swags)), u = t * swags - i; return [x1 + (i + u) * sw, y + sag * 4 * u * (1 - u)]; };
    c.strokeStyle = '#3A2346'; c.lineWidth = 1.1 * S; c.beginPath();
    for (let i = 0; i <= 400; i++) { const [px, py] = pt(i / 400); i ? c.lineTo(px * S, py * S) : c.moveTo(px * S, py * S); } c.stroke();
    const per = 5; let ci = 0;
    for (let s2 = 0; s2 < swags; s2++) for (let k = 1; k <= per; k++) {
      const t = (s2 + k / (per + 1)) / swags, [px, py] = pt(t), col = NY_BALL[ci++ % NY_BALL.length];
      const [qx, qy] = pt(Math.min(1, t + .002)), ta = Math.atan2(qy - py, qx - px), rot = ta + (r() - .5) * .5;
      c.save(); c.translate(px * S, py * S); c.rotate(rot);
      c.fillStyle = '#3A2346'; c.fillRect(-2 * S, 0, 4 * S, 2.6 * S);
      c.shadowColor = col; c.shadowBlur = 9 * S; c.fillStyle = col;
      c.beginPath(); c.moveTo(0, 2.2 * S); c.lineTo(3.6 * S, 7 * S); c.lineTo(0, 13 * S); c.lineTo(-3.6 * S, 7 * S); c.closePath(); c.fill();
      c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(-.6 * S, 4 * S); c.lineTo(1.2 * S, 6.5 * S); c.lineTo(-.6 * S, 8.5 * S); c.closePath(); c.fill();
      c.restore();
    }
  }
  function snowDots(c, r, n, box) {
    for (let i = 0; i < n; i++) { const x = box[0] + r() * (box[2] - box[0]), y = box[1] + r() * (box[3] - box[1]), z = 1.2 + r() * 2.4;
      c.fillStyle = r() < .7 ? '#FFFFFF' : '#DCD6FF'; c.save(); c.translate(x * S, y * S); c.rotate(r() * 1.6); c.beginPath(); c.roundRect(-z / 2 * S, -z / 2 * S, z * S, z * S, .5 * S); c.fill(); c.restore(); }
  }
  // mode: 'front' — лицо двустороннего, 'back' — оборот, 'one' — односторонний (слева картинка до x≈366)
  function drawNY(canvas, mode) {
    const c = canvas.getContext('2d'), r = rng(mode === 'back' ? 7 : mode === 'one' ? 11 : 3);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    if (mode === 'front') {
      snowDots(c, r, 70, [0, 0, 794, 454]);
      branch(c, -8, -6, .42, 150, r); branch(c, -10, 10, 1.05, 95, r, 15);
      branch(c, 802, -6, Math.PI - .42, 150, r); branch(c, 804, 10, Math.PI - 1.05, 95, r, 15);
      ball(c, 92, 66, 12, '#E23C80', r, 16); ball(c, 42, 98, 9, '#FFC928', r, 12);
      ball(c, 702, 66, 12, '#7C7CFF', r, 16); ball(c, 752, 98, 9, '#F7841E', r, 12);
      [[24, 345, 13, .2], [26, 270, 9, .6], [118, 430, 8, .1], [740, 372, 16, .4], [700, 432, 9, .9], [772, 290, 10, .3], [396, 440, 7, .5]].forEach(([x, y, z, a]) => flake(c, x, y, z, a));
      garland(c, 132, 662, 6, 18, 4, r);
    } else if (mode === 'back') {
      snowDots(c, r, 26, [0, 0, 110, 454]);
      branch(c, -8, -8, .55, 120, r, 15); ball(c, 80, 70, 11, '#E23C80', r, 14);
      [[40, 210, 13, .3], [70, 330, 9, .8], [28, 420, 11, .1]].forEach(([x, y, z, a]) => flake(c, x, y, z, a));
      garland(c, 150, 794, -1, 13, 4, r);
    } else {
      snowDots(c, r, 40, [0, 0, 362, 454]);
      branch(c, -8, -6, .5, 140, r); branch(c, -10, 12, 1.1, 85, r, 14);
      ball(c, 88, 70, 12, '#7C7CFF', r, 14); ball(c, 38, 100, 8.5, '#FFC928', r, 12);
      [[22, 340, 12, .2], [318, 420, 10, .7], [328, 40, 11, .4], [20, 280, 8, .9]].forEach(([x, y, z, a]) => flake(c, x, y, z, a));
      garland(c, 372, 794, -3, 12, 3, r);
    }
    c.restore();
  }
  function pdfInvite(canvas) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [210, 120], compress: true });
    doc.addImage(canvas.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, 210, 120); return doc.output('blob');
  }

  function download(filename, blob) {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  return { W, H, FONTS, DESIGNS, img, thumb, load, fmtSum, fmtDate, fmtLong, when, fontsReady, inviteFontsReady, drawBack, drawFront, drawInvite, drawCert1, drawNY, pdfInvite, encode, decode, encodeObj, decodeObj, pdf, pdfOne, download };
})();
