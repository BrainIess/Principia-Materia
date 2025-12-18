// Procedural Sound Engine using Web Audio API

let audioCtx: AudioContext | null = null;
let isMuted = false;

/**
 * Initializes or resumes the audio context. 
 * Must be called as a result of a user gesture.
 */
export const initAudio = async () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
      latencyHint: 'interactive',
      sampleRate: 44100,
    });
  }
  
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  return audioCtx;
};

export const setMuted = (muted: boolean) => {
  isMuted = muted;
};

const createNoiseBuffer = (ctx: AudioContext) => {
  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
};

const triggerSound = async (callback: (ctx: AudioContext) => void) => {
  if (isMuted) return;
  // Ensure context is ready on every trigger
  const ctx = await initAudio();
  if (ctx.state !== 'running') {
    // Attempt one last resume if still not running
    await ctx.resume();
  }
  if (ctx.state === 'running') {
    callback(ctx);
  }
};

export const playSound = {
  click: () => triggerSound((ctx) => {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.08);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(t + 0.08);
  }),

  hover: () => triggerSound((ctx) => {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(1000, t);
    osc.frequency.linearRampToValueAtTime(1400, t + 0.04);
    gain.gain.setValueAtTime(0.03, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(t + 0.04);
  }),

  bubbles: () => triggerSound((ctx) => {
    const t = ctx.currentTime;
    for(let i=0; i<10; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = t + Math.random() * 1.5;
        osc.frequency.setValueAtTime(200 + Math.random() * 600, start);
        osc.frequency.exponentialRampToValueAtTime(800 + Math.random() * 400, start + 0.1);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.04, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.15);
    }
  }),

  fire: () => triggerSound((ctx) => {
      const t = ctx.currentTime;
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300, t);
      filter.frequency.linearRampToValueAtTime(1000, t + 1.5);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.3);
      gain.gain.linearRampToValueAtTime(0, t + 2);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 2);
  }),

  crush: () => triggerSound((ctx) => {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(40, t);
      osc.frequency.exponentialRampToValueAtTime(10, t + 0.5);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.5);
  }),

  pour: () => triggerSound((ctx) => {
      const t = ctx.currentTime;
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(600, t);
      filter.frequency.exponentialRampToValueAtTime(1200, t + 1.2);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.1);
      gain.gain.linearRampToValueAtTime(0, t + 1.2);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 1.2);
  }),
  
  success: () => triggerSound((ctx) => {
      const t = ctx.currentTime;
      [440, 554.37, 659.25, 880].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0, t + i * 0.1);
          gain.gain.linearRampToValueAtTime(0.1, t + 0.1 + i * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 1.0 + i * 0.1);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t + i * 0.1);
          osc.stop(t + 1.2 + i * 0.1);
      });
  })
};
