import { useEffect, useRef, useState } from 'react';

const PLAYBACK_RATE = 2;
const FADE_LEAD_SECONDS = 1;
const FADE_LEAD_MEDIA_SECONDS = FADE_LEAD_SECONDS * PLAYBACK_RATE;
const INITIAL_DELAY_MS = 1200;
const REPLAY_DELAY_MS = 1500;

export function StepVideo({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let inView = false;
    let timer: number | undefined;

    const schedulePlayback = () => {
      window.clearTimeout(timer);
      if (!inView || document.hidden || !video.paused) return;

      const delay = video.ended ? REPLAY_DELAY_MS : INITIAL_DELAY_MS;
      timer = window.setTimeout(() => {
        if (!inView || document.hidden) return;
        if (video.ended) video.currentTime = 0;
        video.defaultPlaybackRate = PLAYBACK_RATE;
        video.playbackRate = PLAYBACK_RATE;
        video.play().catch(() => setVisible(false));
      }, delay);
    };

    const onEnded = () => {
      setVisible(false);
      schedulePlayback();
    };

    const observer = new IntersectionObserver((entries) => {
      inView = entries[entries.length - 1].intersectionRatio >= 0.5;
      schedulePlayback();
    }, { threshold: 0.5 });

    video.addEventListener('ended', onEnded);
    document.addEventListener('visibilitychange', schedulePlayback);
    observer.observe(video);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      video.removeEventListener('ended', onEnded);
      document.removeEventListener('visibilitychange', schedulePlayback);
      video.pause();
    };
  }, []);

  return (
    <video
      ref={videoRef}
      className={`mk-shot__video${visible ? ' is-playing' : ''}`}
      src={src}
      preload="none"
      muted
      playsInline
      aria-hidden="true"
      onPlaying={({ currentTarget: video }) => {
        setVisible(video.duration - video.currentTime > FADE_LEAD_MEDIA_SECONDS);
      }}
      onTimeUpdate={({ currentTarget: video }) => {
        if (video.duration - video.currentTime <= FADE_LEAD_MEDIA_SECONDS) setVisible(false);
      }}
      onError={() => setVisible(false)}
    />
  );
}
