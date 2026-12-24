// 관객 추격전: 개봉일부터 쌓인 관객을 같은 눈금의 기둥으로 그린다.
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
import { Player } from '@remotion/player';
const { brave, maverick } = window.LAB.films;
// 10위 밖이라 자료가 없는 날은 마지막으로 확인된 누적 관객을 그대로 둔다.
const accAt = (f, day) => { let v = 0; for (const d of f.daily) if (d.day <= day) v = d.acc; return v; };
const lerp = (f, x) => { const a = Math.floor(x); return a < 1 ? accAt(f, 1) * Math.max(0, x) : accAt(f, a) + (accAt(f, a + 1) - accAt(f, a)) * (x - a); };
const endB = brave.daily.at(-1).day, endM = maverick.daily.at(-1).day, ratio = Math.round(maverick.total / brave.total);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const Column = ({ img, value, max, h, w, name, day, color, big, small }) => {
  const px = Math.max(0, value / max * h);
  return <div style={{ position: 'relative', width: w, height: h }}>
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: px, overflow: 'hidden', background: color }}>
      <img src={img} style={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: h, objectFit: 'cover', objectPosition: '50% 50%', opacity: px < 12 ? 0 : 1 }} /></div>
    <div style={{ position: 'absolute', left: 0, bottom: -big * 2.75, whiteSpace: 'nowrap' }}>
      <div style={{ fontSize: small, fontWeight: 700 }}>{name} <span style={{ fontWeight: 500, color: '#566773' }}>{day ? day + '일째' : '개봉 전'}</span></div>
      <div style={{ font: `600 ${big}px "Saira Variable"`, fontStretch: '115%', fontVariantNumeric: 'tabular-nums', letterSpacing: '-.02em', color }}>{Math.round(value).toLocaleString('en-US')}</div></div>
  </div>;
};
const Race = () => {
  const f = useCurrentFrame(), { fps, width, height } = useVideoConfig(), tall = height > width;
  const db = interpolate(f, [8, 68], [0, endB], clamp);
  const hit = spring({ frame: f - 84, fps, config: { damping: 13, stiffness: 160, overshootClamping: true } });
  const dm = f < 84 ? 0 : interpolate(f, [110, 235], [1, endM], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const vb = lerp(brave, db), vm = f < 84 ? 0 : f < 110 ? accAt(maverick, 1) * hit : lerp(maverick, dm);
  // 카메라: 처음에는 5만 명 눈금, 매버릭이 천장을 뚫으면 뒤로 물러난다.
  const pull = spring({ frame: f - 92, fps, config: { damping: 18, stiffness: 90 } });
  const max = Math.max(50000 * Math.pow(6, pull), vm * (1 + .06 * pull));
  const jolt = f < 86 || f > 104 ? 0 : Math.sin((f - 86) * 2.1) * 9 * (1 - (f - 86) / 18);
  const slam = spring({ frame: f - 246, fps, config: { damping: 12, stiffness: 170 } });
  const pad = tall ? 44 : 80, h = height * (tall ? .64 : .62), top = height * (tall ? .08 : .06), big = tall ? 54 : 58, small = tall ? 29 : 31, w = tall ? 292 : 290;
  const grid = [1e4, 2e4, 5e4, 1e5, 2e5, 5e5, 1e6, 2e6, 5e6].filter(v => v < max * .98 && v > max * .16);
  return <AbsoluteFill style={{ background: '#fff', color: '#0E1B26', fontFamily: '"SUIT Variable",sans-serif', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top, height: h, transform: `translateY(${jolt}px)` }}>
      {grid.map(v => <div key={v} style={{ position: 'absolute', left: pad, right: pad, bottom: v / max * h, borderTop: '1px solid #C9D4DB' }}><span style={{ position: 'absolute', right: 0, bottom: 2, fontSize: small * .8, color: '#566773' }}>{f < 246 || tall ? v / 1e4 + '만 명' : ''}</span></div>)}
      <div style={{ position: 'absolute', left: pad, right: pad, bottom: 0, borderTop: '2px solid #0E1B26' }} />
      <div style={{ position: 'absolute', left: pad, bottom: 0, display: 'flex', gap: tall ? 48 : 70 }}>
        <Column img={window.LAB.img['fire-stand']} value={vb} max={max} h={h} w={w} name={tall ? '브레이브' : '온리 더 브레이브'} day={Math.ceil(db)} color="#D2431B" big={big} small={small} />
        <Column img={window.LAB.img['sky-stand']} value={vm} max={max} h={h} w={w} name={tall ? '매버릭' : '탑건: 매버릭'} day={f < 84 ? 0 : Math.max(1, Math.floor(dm))} color="#0B6F7E" big={big} small={small} />
      </div></div>
    {f >= 246 && <div style={{ position: 'absolute', ...(tall ? { left: pad, top: height * .36 } : { right: pad, top: height * .24 }), transform: `scale(${interpolate(slam, [0, 1], [2.4, 1])})`, transformOrigin: tall ? '0% 50%' : '100% 50%', opacity: interpolate(f, [246, 250], [0, 1], clamp), textAlign: tall ? 'left' : 'right', background: '#fff', padding: tall ? '4px 14px 8px 0' : '0 0 8px 14px' }}>
      <div style={{ font: `650 ${tall ? 104 : 190}px/1 "Saira Variable"`, fontStretch: '125%', letterSpacing: '-.05em' }}>{ratio}<span style={{ font: `800 ${tall ? 48 : 80}px "SUIT Variable"`, letterSpacing: 0 }}>배</span></div></div>}
  </AbsoluteFill>;
};
// 효과음: 파일 없이 브라우저가 화면의 순간에 맞춰 만든다. 처음에는 꺼져 있다.
const makeSound = () => {
  const ac = new AudioContext(), out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
  const hum = ac.createOscillator(), humGain = ac.createGain(); hum.type = 'triangle'; humGain.gain.value = 0; hum.connect(humGain).connect(out); hum.start();
  const tone = (from, to, sec, vol) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + sec); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + sec); o.connect(g).connect(out); o.start(); o.stop(t + sec); };
  let last = 0;
  return { ac, out, hush: () => humGain.gain.setTargetAtTime(0, ac.currentTime, .03), frame: f => {
    const crossed = n => last < n && f >= n && f - last < 15;
    for (let d = 1; d <= endB; d++) if (crossed(8 + Math.round(60 * d / endB))) tone(520 + d * 40, 500 + d * 40, .12, .35);
    if (crossed(85)) tone(170, 38, .7, 1);
    if (crossed(247)) { tone(120, 30, 1.1, 1); tone(880, 860, .6, .2); }
    const rise = f > 110 && f < 235;
    humGain.gain.setTargetAtTime(rise ? .16 : 0, ac.currentTime, .04);
    if (rise) hum.frequency.setTargetAtTime(110 + 330 * (f - 110) / 125, ac.currentTime, .04);
    last = f;
  } };
};
const App = () => {
  const ref = useRef(null), box = useRef(null), [tall, setTall] = useState(() => innerWidth < 680);
  const [playing, setPlaying] = useState(false), [frame, setFrame] = useState(0), [sound, setSound] = useState(false), audio = useRef(null);
  useEffect(() => {
    const p = ref.current, on = () => setPlaying(true), off = () => { setPlaying(false); audio.current?.hush(); }, fr = e => { setFrame(e.detail.frame); if (p.isPlaying()) audio.current?.frame(e.detail.frame); };
    p.addEventListener('play', on); p.addEventListener('pause', off); p.addEventListener('ended', off); p.addEventListener('frameupdate', fr);
    return () => { p.removeEventListener('play', on); p.removeEventListener('pause', off); p.removeEventListener('ended', off); p.removeEventListener('frameupdate', fr); };
  }, []);
  const drag = e => { ref.current.pause(); ref.current.seekTo(+e.target.value); };
  const flip = () => { const p = ref.current; if (p.isPlaying()) p.pause(); else { if (p.getCurrentFrame() >= 298) p.seekTo(0); p.play(); } };
  const mute = () => { audio.current ??= makeSound(); const a = audio.current, on = !sound; a.ac.resume(); a.out.gain.setTargetAtTime(on ? .5 : 0, a.ac.currentTime, .02); setSound(on); };
  useEffect(() => { const m = matchMedia('(max-width:679px)'), on = () => setTall(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { ref.current?.seekTo(299); return; }
    // 첫 번째 영상처럼 화면에 보이는 동안에만 흐르고, 다시 보이면 이어서 재생한다.
    let first = true, waiting = false;
    const o = new IntersectionObserver(([e]) => { const p = ref.current; if (!p) return;
      if (e.intersectionRatio >= .55 && first) { first = false; if (p.getCurrentFrame() === 0) p.play(); }
      else if (!e.isIntersecting && p.isPlaying()) { waiting = true; p.pause(); }
      else if (e.isIntersecting && waiting) { waiting = false; p.play(); }
    }, { threshold: [0, .55] });
    o.observe(box.current); return () => o.disconnect();
  }, []);
  useEffect(() => { window.racePlayer = ref.current; });
  return <><div ref={box} className="screen"><Player ref={ref} component={Race} durationInFrames={300} fps={30} compositionWidth={tall ? 720 : 1280} compositionHeight={tall ? 1060 : 800} moveToBeginningWhenEnded={false} acknowledgeRemotionLicense style={{ width: '100%' }} />
    <button type="button" className="snd" onClick={mute} aria-pressed={sound} aria-label="효과음"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9z" fill="currentColor" />{sound ? <path d="M15 8.5a5 5 0 010 7M17.6 5.5a9 9 0 010 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> : <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}</svg></button></div>
    <div className="ctrl"><button type="button" className="go" onClick={flip}>{playing ? '멈추기' : frame >= 298 ? '다시 보기' : '재생하기'}</button><input type="range" min="0" max="299" step="1" value={frame} onChange={drag} aria-label="관객 추격전 영상 위치" /></div></>;
};
createRoot(document.getElementById('race')).render(<App />);
