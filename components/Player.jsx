'use client';
import { useEffect, useRef } from 'react';

export default function Player({ src }) {
  const ref = useRef(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || !src) return;
    let hls;
    (async () => {
      const Hls = (await import('hls.js')).default;
      if (Hls.isSupported()) {
        hls = new Hls();
        hls.loadSource(src);
        hls.attachMedia(video);
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src; // Safari / iOS играют HLS нативно
      }
    })();
    return () => hls?.destroy();
  }, [src]);

  return (
    <video
      ref={ref}
      controls
      playsInline
      muted
      autoPlay
      className="aspect-video w-full bg-ink"
    />
  );
}
