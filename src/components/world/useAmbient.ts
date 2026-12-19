import { useCallback, useEffect, useRef, useState } from "react";

/** Ambiance sonore minimale (Web Audio) : nappe grave filtrée. Coupée par défaut ; ne démarre qu'après un clic. */
export function useAmbient() {
  const [on, setOn] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  const live = useRef(false);

  const toggle = useCallback(() => {
    if (!ctx.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const c = new AC();
      const g = c.createGain(); g.gain.value = 0;
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 380;
      const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
      const lfoGain = c.createGain(); lfoGain.gain.value = 120;
      lfo.connect(lfoGain).connect(lp.frequency); lfo.start();
      [55, 82.41, 110.3].forEach((f, i) => {
        const o = c.createOscillator(); o.type = i ? "sine" : "triangle"; o.frequency.value = f; o.detune.value = i * 4;
        o.connect(lp); o.start();
      });
      lp.connect(g).connect(c.destination);
      ctx.current = c; master.current = g;
    }
    const c = ctx.current, g = master.current!;
    const next = !live.current; live.current = next; setOn(next);
    void c.resume();
    g.gain.cancelScheduledValues(c.currentTime);
    g.gain.linearRampToValueAtTime(next ? 0.05 : 0, c.currentTime + 1.2);
  }, []);

  useEffect(() => () => { void ctx.current?.close(); }, []);
  return { on, toggle };
}
