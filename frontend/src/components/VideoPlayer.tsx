"use client";

import { useEffect, useRef } from "react";
import videojs from "video.js";
import "video.js/dist/video-js.css";
import type Player from "video.js/dist/types/player";

interface VideoPlayerProps {
  src: string;
  poster?: string;
  autoplay?: boolean;
}

export function VideoPlayer({ src, poster, autoplay = true }: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<Player | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (!playerRef.current) {
      // video.js needs the element mounted before init.
      const videoEl = document.createElement("video-js");
      videoEl.classList.add("vjs-big-play-centered");
      containerRef.current.appendChild(videoEl);

      playerRef.current = videojs(videoEl, {
        controls: true,
        autoplay,
        muted: autoplay, // browsers block unmuted autoplay
        preload: "auto",
        responsive: true,
        fluid: true,
        liveui: true,
        poster,
        sources: [{ src, type: "application/x-mpegURL" }],
        html5: {
          vhs: { overrideNative: true },
        },
      });
    } else {
      const player = playerRef.current;
      player.src({ src, type: "application/x-mpegURL" });
      if (poster) player.poster(poster);
    }
  }, [src, poster, autoplay]);

  useEffect(() => {
    return () => {
      const player = playerRef.current;
      if (player && !player.isDisposed()) {
        player.dispose();
        playerRef.current = null;
      }
    };
  }, []);

  return (
    <div className="overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
      <div ref={containerRef} data-vjs-player />
    </div>
  );
}
