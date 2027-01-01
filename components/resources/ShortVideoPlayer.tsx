"use client";

import { useState } from "react";

export default function ShortVideoPlayer({ id, title, playOnMount = false, onStart }: { id: string; title: string; playOnMount?: boolean; onStart?: () => void }) {
  const [playing, setPlaying] = useState(false);

  if (playing || playOnMount) {
    return (
      <iframe
        title={title}
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1`}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        className="block aspect-video w-full bg-black"
        ref={playing ? (frame) => frame?.focus() : undefined}
      />
    );
  }

  return (
    <button
      type="button"
      aria-label={`Play ${title}`}
      onClick={() => {
        setPlaying(true);
        onStart?.();
      }}
      className="group flex aspect-video w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-gold-400/10 to-ink-950 px-4 text-cream-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-400"
    >
      <span aria-hidden className="grid size-14 place-items-center rounded-full border border-gold-400/50 text-gold-400 group-hover:bg-gold-400 group-hover:text-ink-950">
        <span className="ml-1 size-0 border-y-[7px] border-l-[11px] border-y-transparent border-l-current" />
      </span>
      <span className="text-sm text-copy-secondary">Play video</span>
    </button>
  );
}
