import { useEffect, useRef, useState } from 'react';

/**
 * A short screen recording laid over a step's screenshot. It plays (muted, looping) while it is on
 * screen and pauses when it leaves; the screenshot stays underneath until the first frame plays.
 * With reduced motion it never starts by itself: the screenshot shows with a play button.
 */
export function StepClip({ src, label }: { src: string; label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Set once the visitor pauses or plays it themselves, so scrolling never overrides their choice.
  const chosen = useRef(false);
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el || reduced || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (chosen.current) return;
        if (entry.intersectionRatio >= 0.4) el.play().catch(() => {});
        else el.pause();
        // Fully off screen: start from the beginning next time, so each visit shows the whole flow.
        if (!entry.isIntersecting && el.currentTime > 0) el.currentTime = 0;
      },
      { threshold: [0, 0.4] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    chosen.current = true;
    setUserPaused(!el.paused);
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  return (
    <>
      <video
        ref={video}
        className={`mk-clip${shown ? ' is-shown' : ''}`}
        src={src}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden
        onPlaying={() => {
          setShown(true);
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
      />
      <button type="button" className={`mk-clip__toggle${!playing && (reduced || userPaused) ? ' is-paused' : ''}`} aria-label={`${playing ? 'Pause' : 'Play'} video: ${label}`} onClick={toggle}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          {playing ? <path d="M3.5 2h2.5v10H3.5zM8 2h2.5v10H8z" fill="currentColor" /> : <path d="M4 2.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L4.9 1.7a.6.6 0 0 0-.9.5z" fill="currentColor" />}
        </svg>
      </button>
    </>
  );
}
