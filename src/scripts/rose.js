/* ==========================================================================
   PARI Residence — живые розы (WebGL), как видео бугенвиллеи у ERA.
   09.10.2026 владелец попросил вместо веток «объёмные французские цветы, чтобы двигались как в стоке,
   качество — как у ERA»: стоковое видео плетистых роз (Pexels 38709407), небо вырезано
   (renders/make-rose-video.py). Видео «сложенное» — верх кадра цвет, низ прозрачность: так оно идёт
   во всех браузерах, включая Safari (WebM с прозрачностью Safari не показывает); собирается здесь в WebGL.
   Движение — только то, что в самом видео (ветер); прокрутка лишь сдвигает рамку по глубине (blossom.js).
   Один контекст WebGL на страницу: видимый куст рисуется в нём и копируется в свой холст внутри .flower —
   слои страницы сохраняются (цветы за фото, перед текстом). Кусты вне экрана не рисуются, видео стоит;
   нет WebGL или «меньше движения» — первый кадр петли картинкой.
   ========================================================================== */
import { onFrame, hold, release, desktop, lowPower, onLowPower } from './ticker.js';
import vdata from '../data/rose-video.json';

const MOTION = document.documentElement.classList.contains('has-motion');
/* варианты Flower.astro: lb — как в исходнике (срез снизу и слева), rb — зеркало; l / r — розы свисают сверху */
const FLIP = { lb: [1, 1], rb: [-1, 1], l: [1, -1], r: [-1, -1] };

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
  let gl = null, glc = null, failed = false, tex = null, quad, prog, uFlip, uTex, aP;
  const items = els.map((el) => ({ el, side: el.dataset.side in FLIP ? el.dataset.side : 'lb', on: false, cv: null, ctx: null, cw: 0, ch: 0, dirty: true, drawn: false }));

  /* видео: без звука, по кругу, в документ не вставляется — кадры идут в текстуру.
     Новый кадр — по requestVideoFrameCallback (где есть), иначе — при смене currentTime */
  let vid = null, vFresh = false, vLast = -1, active = 0;
  const onVFrame = () => { vFresh = true; if (vid && vid.requestVideoFrameCallback) vid.requestVideoFrameCallback(onVFrame); };
  const playPause = () => {
    if (!vid) return;
    if (active > 0 && !failed && !document.hidden) vid.play().catch(() => {}); else vid.pause();
  };
  document.addEventListener('visibilitychange', playPause);
  const startVideo = (src) => {
    vid = document.createElement('video');
    vid.muted = true; vid.defaultMuted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'auto';
    vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('disablepictureinpicture', '');
    vid.addEventListener('loadeddata', () => {
      if (!gl) return;
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, vid);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);     /* стороны не степени двойки — без мипмапов */
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (vid.requestVideoFrameCallback) vid.requestVideoFrameCallback(onVFrame);
    }, { once: true });
    vid.addEventListener('error', fail);
    vid.src = src;
    playPause();
  };
  /* новый кадр видео — в текстуру (один раз за кадр страницы, для всех кустов сразу) */
  const upload = () => {
    if (!vid || !tex || vid.readyState < 2) return false;
    const fresh = vid.requestVideoFrameCallback ? vFresh : vid.currentTime !== vLast;
    if (!fresh) return false;
    vFresh = false; vLast = vid.currentTime;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, vid);
    return true;
  };

  const setup = (bigW) => {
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
    /* видео по размеру самого крупного куста на экране: на телефоне 768 px не нужно */
    startVideo(bigW > 520 ? vdata.src.desk : vdata.src.mob);
    glc.addEventListener('webglcontextlost', fail);
  };
  /* видео не загрузилось или видеокарта потеряла контекст: остаётся картинка, холсты убираются */
  function fail() {
    if (failed) return;
    failed = true;
    if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); }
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
      it.el.appendChild(it.cv);
      it.ctx = it.cv.getContext('2d');
    }
    if (it.cv.width !== it.cw || it.cv.height !== it.ch) { it.cv.width = it.cw; it.cv.height = it.ch; }
    it.dirty = false;
    return true;
  };
  window.addEventListener('resize', () => items.forEach((it) => { it.dirty = true; }));
  onLowPower(() => items.forEach((it) => { it.dirty = true; }));

  const draw = (it) => {
    if (it.dirty && !measure(it)) return;
    if (glc.width < it.cw || glc.height < it.ch) {                  /* общий холст — по самому большому кусту */
      glc.width = Math.max(glc.width, it.cw); glc.height = Math.max(glc.height, it.ch);
    }
    const [fx, fy] = FLIP[it.side];
    gl.viewport(0, 0, it.cw, it.ch);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(aP);
    gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(uTex, 0);
    gl.uniform2f(uFlip, fx, fy);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    /* в свой холст: отрисованное лежит в нижнем левом углу общего холста */
    it.ctx.clearRect(0, 0, it.cw, it.ch);
    it.ctx.drawImage(glc, 0, glc.height - it.ch, it.cw, it.ch, 0, 0, it.cw, it.ch);
    if (!it.drawn) { it.drawn = true; it.el.classList.add('is-gl'); }
  };

  /* видимость: рисуются только кусты у экрана. WebGL и видео — не раньше, чем раскрыт первый экран
     и браузер свободен; до этого — картинка, потом холст проявляется поверх неё (styles/global.css) */
  const key = {};
  let armed = false;
  const bigW = () => Math.max(...items.map((x) => x.el.offsetWidth * dpr()));
  Promise.resolve(window.__pariLoader).then(() => (window.requestIdleCallback || setTimeout)(() => {
    armed = true;
    if (active > 0 && !gl && !failed) setup(bigW());
  }, { timeout: 1200 }));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const it = items.find((x) => x.el === e.target);
    if (!it || it.on === e.isIntersecting) return;
    it.on = e.isIntersecting;
    active += it.on ? 1 : -1;
    if (it.on) { it.dirty = true; if (armed && !gl && !failed) setup(bigW()); }
    if (active > 0 && !failed) hold(key); else release(key);
    playPause();
  }), { rootMargin: '15% 0px 15% 0px' });
  items.forEach((it) => io.observe(it.el));

  /* кадр страницы: новый кадр видео — перерисовать видимые кусты; облегчённый режим — через кадр */
  let odd = false;
  onFrame('write', () => {
    if (!active || failed || !gl || !tex) return;
    if (lowPower() && (odd = !odd)) return;
    const fresh = upload();
    items.forEach((it) => { if (it.on && (fresh || it.dirty || !it.drawn)) draw(it); });
  });
}
