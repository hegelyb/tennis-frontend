// Canvas effects (confetti for Bence, rain for Berec) and tiny Web Audio tunes.

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function fitCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const { width, height } = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

const CONFETTI_COLORS = ['#ffd166', '#ff7a33', '#ffffff', '#d7e84a', '#ef476f', '#f2a541'];

// `region` limits an effect to a horizontal slice of the canvas, e.g. [0, 0.5] for the left half.
function clipTo(ctx, region, width, height) {
  ctx.beginPath();
  ctx.rect(width * region[0], 0, width * (region[1] - region[0]), height);
  ctx.clip();
}

export function confetti(canvas, { count = 160, duration = 4200, region = [0, 1] } = {}) {
  if (!canvas || prefersReducedMotion()) return () => {};
  const { ctx, width, height } = fitCanvas(canvas);
  const mid = (region[0] + region[1]) / 2;
  const span = region[1] - region[0];
  const parts = Array.from({ length: count }, () => ({
    x: width * mid + (Math.random() - 0.5) * width * 0.3 * span,
    y: height * 0.55,
    vx: (Math.random() - 0.5) * 14 * span,
    vy: -Math.random() * 14 - 6,
    size: Math.random() * 7 + 4,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    ball: Math.random() < 0.08,
  }));
  const start = performance.now();
  let raf;
  const tick = (now) => {
    const t = now - start;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    clipTo(ctx, region, width, height);
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - duration * 0.6) / (duration * 0.4));
    parts.forEach((p) => {
      p.vy += 0.32;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.ball) {
        ctx.fillStyle = '#d7e84a';
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(-p.size, 0, p.size * 0.8, -0.9, 0.9);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      ctx.restore();
    });
    ctx.restore();
    if (t < duration) raf = requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, width, height);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    ctx.clearRect(0, 0, width, height);
  };
}

export function rain(canvas, { region = [0, 1] } = {}) {
  if (!canvas || prefersReducedMotion()) return () => {};
  let { ctx, width, height } = fitCanvas(canvas);
  const span = region[1] - region[0];
  const dropX = () => width * (region[0] + Math.random() * span) + 40 * Math.random();
  const drops = Array.from({ length: Math.round(90 * span) }, () => ({
    x: dropX(),
    y: Math.random() * height,
    len: Math.random() * 14 + 8,
    v: Math.random() * 4 + 5,
  }));
  const onResize = () => ({ ctx, width, height } = fitCanvas(canvas));
  window.addEventListener('resize', onResize);
  let raf;
  const tick = () => {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    clipTo(ctx, region, width, height);
    ctx.strokeStyle = 'rgba(210, 220, 230, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    drops.forEach((d) => {
      d.y += d.v;
      d.x -= d.v * 0.15;
      if (d.y > height) {
        d.y = -d.len;
        d.x = dropX();
      }
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.15, d.y + d.len);
    });
    ctx.stroke();
    ctx.restore();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
  };
}

// ---- Sound ---------------------------------------------------------------

let audioCtx;
const getCtx = () => {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = audioCtx || new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
};
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

function playNotes(notes, { beat, voice }) {
  const ctx = getCtx();
  if (!ctx) return;
  const master = ctx.createGain();
  master.gain.value = 0.18;
  master.connect(ctx.destination);
  let t = ctx.currentTime + 0.05;
  notes.forEach(([note, beats]) => {
    const dur = beats * beat;
    if (note !== null) voice(ctx, master, midi(note), t, dur);
    t += dur;
  });
}

// A slow, sighing violin-ish line in A minor.
function violin(ctx, out, freq, t, dur) {
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc2.type = 'sawtooth';
  osc.frequency.value = freq;
  osc2.frequency.value = freq * 1.004;
  lfo.frequency.value = 5.2;
  lfoGain.gain.setValueAtTime(0, t);
  lfoGain.gain.linearRampToValueAtTime(freq * 0.012, t + Math.min(0.4, dur));
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);
  lfoGain.connect(osc2.frequency);
  filter.type = 'lowpass';
  filter.frequency.value = 1700;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.9, t + 0.25);
  gain.gain.setValueAtTime(0.9, t + dur * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
  osc.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  [osc, osc2, lfo].forEach((o) => {
    o.start(t);
    o.stop(t + dur + 0.3);
  });
}

// A bright, slightly ridiculous brass fanfare.
function brass(ctx, out, freq, t, dur) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.value = freq;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(800, t);
  filter.frequency.linearRampToValueAtTime(3200, t + 0.06);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.7, t + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.4, t + dur * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function playMoodTune(mood) {
  if (mood === 'bence') {
    playNotes(
      [[60, 0.5], [64, 0.5], [67, 0.5], [72, 1.2], [null, 0.2], [67, 0.4], [72, 2.4]],
      { beat: 0.22, voice: brass }
    );
  } else if (mood === 'berec') {
    playNotes(
      [[69, 1], [72, 1], [71, 1], [69, 2], [64, 1], [65, 1], [64, 1], [62, 1.5], [57, 3]],
      { beat: 0.62, voice: violin }
    );
  } else {
    // A draw: the fanfare and the violin play at the same time. It sounds exactly as confused as it should.
    playMoodTune('bence');
    playMoodTune('berec');
  }
}

export function playCoo() {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime + 0.02;
  [0, 0.28].forEach((off) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t + off);
    osc.frequency.exponentialRampToValueAtTime(300, t + off + 0.22);
    gain.gain.setValueAtTime(0.0001, t + off);
    gain.gain.exponentialRampToValueAtTime(0.25, t + off + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t + off);
    osc.stop(t + off + 0.26);
  });
}
