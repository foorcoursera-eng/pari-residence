/* ==========================================================================
   PARI Residence — живые белые розы (WebGL), как видео бугенвиллеи у ERA.
   09.10.2026 владелец попросил вместо веток «объёмные французские цветы, чтобы двигались как в стоке,
   качество — как у ERA»; розовые розы не подошли — белые розы (Pexels 12535494 и 12535491 — два ролика
   одного куста, чтобы соседние углы не повторялись), небо вырезано (renders/make-flower-video.py),
   квадрат в углу секции (components/Flower.astro). Видео «сложенное» — верх кадра цвет, низ прозрачность:
   так оно идёт во всех браузерах, включая Safari (WebM с прозрачностью Safari не показывает); собирается здесь в WebGL.
   Движение — только то, что в самом видео (ветер); прокрутка лишь сдвигает рамку по глубине (blossom.js).
   Один контекст WebGL на страницу: видимый куст рисуется в нём и копируется в свой холст внутри .flower —
   слои страницы сохраняются (цветы за фото, перед текстом). Ролик грузится, только когда его куст у экрана;
   кусты вне экрана не рисуются, видео стоит; нет WebGL или «меньше движения» — первый кадр петли картинкой.
   ========================================================================== */
import { onFrame, hold, release, desktop, lowPower, onLowPower } from './ticker.js';
import clips from '../data/flower-video.json';

const MOTION = document.documentElement.classList.contains('has-motion');

const VS = `attribute vec2 p; varying vec2 v;
void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FS = `precision mediump float;
varying vec2 v;
uniform sampler2D tex;
uniform vec2 flip;
void main(){
  vec2 q = vec2(flip.x > 0. ? v.x : 1. - v.x, flip.y > 0. ? v.y : 1. - v.y);
  float y = clamp(q.y, .002, .998) * .5;                      /* без затекания половин друг в друга на стыке */
  float a = texture2D(tex, vec2(q.x, y + .5)).r;
  gl_FragColor = vec4(texture2D(tex, vec2(q.x, y)).rgb * a, a);
}`;

const els = [...document.querySelectorAll('[data-flower]')];
if (MOTION && els.length) {
  let gl = null, glc = null, failed = false, quad, prog, uFlip, uTex, aP, active = 0;
  /* у правых углов куст зеркальный (data-flip); ролик — data-clip; холст — внутри повёрнутого квадрата .flower_in */
  const items = els.map((el) => ({ el, box: el.querySelector('.flower_in') || el, fx: el.dataset.flip === '1' ? -1 : 1,
    clip: el.dataset.clip in clips ? el.dataset.clip : Object.keys(clips)[0], on: false, cv: null, ctx: null, cw: 0, ch: 0, dirty: true, drawn: false }));

  /* ролики: без звука, по кругу, в документ не вставляются — кадры идут в текстуру.
     Новый кадр — по requestVideoFrameCallback (где есть), иначе — при смене currentTime */
  const vids = {};
  const near = (k) => items.some((it) => it.on && it.clip === k);
  const playPause = () => Object.entries(vids).forEach(([k, V]) => {
    if (near(k) && !failed && !document.hidden) V.vid.play().catch(() => {}); else V.vid.pause();
  });
  document.addEventListener('visibilitychange', playPause);
  const startVideo = (k) => {
    if (vids[k] || !gl) return;
    const V = vids[k] = { vid: document.createElement('video'), tex: null, fresh: false, last: -1 };
    const vid = V.vid;
    const onVFrame = () => { V.fresh = true; vid.requestVideoFrameCallback(onVFrame); };
    vid.muted = true; vid.defaultMuted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'auto';
    vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('disablepictureinpicture', '');
    vid.addEventListener('loadeddata', () => {
      if (!gl) return;
      V.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, V.tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, vid);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);     /* стороны не степени двойки — без мипмапов */
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (vid.requestVideoFrameCallback) vid.requestVideoFrameCallback(onVFrame);
    }, { once: true });
    vid.addEventListener('error', fail);
    /* размер ролика — по самому крупному кусту на экране: на телефоне 1080 px не нужно */
    vid.src = bigW() > 600 ? clips[k].src.desk : clips[k].src.mob;
    playPause();
  };
  /* новые кадры роликов — в текстуры (один раз за кадр страницы, для всех кустов ролика сразу) */
  const upload = (V) => {
    if (!V.tex || V.vid.readyState < 2) return false;
    const fresh = V.vid.requestVideoFrameCallback ? V.fresh : V.vid.currentTime !== V.last;
    if (!fresh) return false;
    V.fresh = false; V.last = V.vid.currentTime;
    gl.bindTexture(gl.TEXTURE_2D, V.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, V.vid);
    return true;
  };

  const setup = () => {
    if (gl || failed) return;
    glc = document.createElement('canvas');
    gl = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
    if (!gl) { fail(); return; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; fail(); return; }
    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    uFlip = gl.getUniformLocation(prog, 'flip'); uTex = gl.getUniformLocation(prog, 'tex'); aP = gl.getAttribLocation(prog, 'p');
    gl.clearColor(0, 0, 0, 0);
    glc.addEventListener('webglcontextlost', fail);
    items.forEach((it) => { if (it.on) startVideo(it.clip); });
  };
  /* ролик не загрузился или видеокарта потеряла контекст: остаётся картинка, холсты убираются */
  function fail() {
    if (failed) return;
    failed = true;
    Object.values(vids).forEach((V) => { V.vid.pause(); V.vid.removeAttribute('src'); V.vid.load(); });
    items.forEach((it) => { it.el.classList.remove('is-gl'); if (it.cv) { it.cv.remove(); it.cv = it.ctx = null; } });
    release(key);
  }

  const dpr = () => Math.min(window.devicePixelRatio || 1, lowPower() ? 1 : desktop() ? 2 : 1.5);
  const measure = (it) => {
    const w = it.el.offsetWidth, h = it.el.offsetHeight;
    if (!w || !h) return false;
    const k = dpr();
    it.cw = Math.round(w * k); it.ch = Math.round(h * k);
    if (!it.cv) {
      it.cv = document.createElement('canvas');
      it.cv.className = 'flower_gl';
      it.cv.setAttribute('aria-hidden', 'true');
      it.box.appendChild(it.cv);
      it.ctx = it.cv.getContext('2d');
    }
    if (it.cv.width !== it.cw || it.cv.height !== it.ch) { it.cv.width = it.cw; it.cv.height = it.ch; }
    it.dirty = false;
    return true;
  };
  window.addEventListener('resize', () => items.forEach((it) => { it.dirty = true; }));
  onLowPower(() => items.forEach((it) => { it.dirty = true; }));

  const draw = (it, tex) => {
    if (it.dirty && !measure(it)) return;
    if (glc.width < it.cw || glc.height < it.ch) {                  /* общий холст — по самому большому кусту */
      glc.width = Math.max(glc.width, it.cw); glc.height = Math.max(glc.height, it.ch);
    }
    gl.viewport(0, 0, it.cw, it.ch);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(aP);
    gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(uTex, 0);
    gl.uniform2f(uFlip, it.fx, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    /* в свой холст: отрисованное лежит в нижнем левом углу общего холста */
    it.ctx.clearRect(0, 0, it.cw, it.ch);
    it.ctx.drawImage(glc, 0, glc.height - it.ch, it.cw, it.ch, 0, 0, it.cw, it.ch);
    if (!it.drawn) { it.drawn = true; it.el.classList.add('is-gl'); }
  };

  /* видимость: рисуются только кусты у экрана. WebGL и ролики — не раньше, чем раскрыт первый экран
     и браузер свободен; до этого — картинка, потом холст проявляется поверх неё (styles/global.css) */
  const key = {};
  let armed = false;
  const bigW = () => Math.max(...items.map((x) => x.el.offsetWidth * dpr()));
  Promise.resolve(window.__pariLoader).then(() => (window.requestIdleCallback || setTimeout)(() => {
    armed = true;
    if (active > 0 && !gl && !failed) setup();
  }, { timeout: 1200 }));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const it = items.find((x) => x.el === e.target);
    if (!it || it.on === e.isIntersecting) return;
    it.on = e.isIntersecting;
    active += it.on ? 1 : -1;
    if (it.on) { it.dirty = true; if (armed && !failed) { if (!gl) setup(); else startVideo(it.clip); } }
    if (active > 0 && !failed) hold(key); else release(key);
    playPause();
  }), { rootMargin: '15% 0px 15% 0px' });
  items.forEach((it) => io.observe(it.el));
  /* 11.10: ролик качается заранее — за полтора экрана до куста (по горизонтали — за экран, для ленты «Района»).
     Раньше загрузка начиналась, когда куст уже у экрана: ролик в 1–3 МБ не успевал прийти, и куст проезжал
     неподвижной картинкой. Заранее — только загрузка; играет и рисуется по-прежнему лишь куст у экрана */
  const pre = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const it = items.find((x) => x.el === e.target);
    pre.unobserve(e.target);
    if (!it || failed) return;
    const go = () => { if (!gl) setup(); if (gl) startVideo(it.clip); };
    if (armed) go(); else Promise.resolve(window.__pariLoader).then(() => setTimeout(go, 1500));
  }), { rootMargin: '150% 100% 150% 100%' });
  items.forEach((it) => pre.observe(it.el));

  /* кадр страницы: новый кадр ролика — перерисовать его видимые кусты; облегчённый режим — через кадр */
  let odd = false;
  onFrame('write', () => {
    if (!active || failed || !gl) return;
    if (lowPower() && (odd = !odd)) return;
    for (const [k, V] of Object.entries(vids)) {
      if (!V.tex || !near(k)) continue;
      const fresh = upload(V);
      items.forEach((it) => { if (it.on && it.clip === k && (fresh || it.dirty || !it.drawn)) draw(it, V.tex); });
    }
  });
}
