"use client";

import { Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Press } from "./pieces";

/**
 * The job's upright social media video: a small still beside a line of words, which opens the video
 * large over the page. It starts on a press, so it plays with its sound. Nothing shows if it can't load.
 */
export function JobVideo({ src, title, byAi }: { src: string; title: string; byAi: boolean }) {
  const [broken, setBroken] = useState(false);
  const still = useRef<HTMLVideoElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  // A file that failed before the page was ready never says so to React.
  useEffect(() => {
    if (still.current?.error) setBroken(true);
  }, []);

  if (broken) return null;

  const play = () => {
    dialog.current?.showModal();
    if (!video.current) return;
    video.current.currentTime = 0;
    video.current.play().catch(() => {});
  };

  return (
    <section aria-label="A video about this job">
      <Press
        onClick={play}
        aria-label={`Play the video about ${title}`}
        className="group flex w-full cursor-pointer items-center gap-5 rounded-site-xl bg-site-band p-4 text-left text-white sm:gap-8 sm:p-6"
      >
        <span className="relative block aspect-[9/16] w-28 flex-none overflow-hidden rounded-site-lg bg-site-deep sm:w-44">
          {/* A moment in, so a phone draws the first picture instead of nothing. */}
          <video
            ref={still}
            src={`${src}#t=0.1`}
            preload="metadata"
            muted
            playsInline
            tabIndex={-1}
            aria-hidden="true"
            onError={() => setBroken(true)}
            className="size-full object-cover"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 grid place-items-center bg-site-deep/20"
          >
            <span className="grid size-12 place-items-center rounded-full bg-white text-site-ink shadow-site-lift transition-transform group-hover:scale-105 sm:size-14">
              <Play aria-hidden className="ml-0.5 size-5 fill-current sm:size-6" />
            </span>
          </span>
        </span>
        <span className="min-w-0">
          <span className="block font-site-display text-site-sm font-semibold text-balance">
            See what the job is like
          </span>
          <span className="mt-2 block text-site-md">
            A short video about the role{byAi ? ", from an AI presenter" : ""}.
          </span>
          <span className="mt-4 block font-semibold underline underline-offset-4">
            Watch the video
          </span>
        </span>
      </Press>

      {/* Closing it, with Escape too, stops the sound. A press outside the video closes it. */}
      <dialog
        ref={dialog}
        aria-label={`Video: ${title}`}
        onClose={() => video.current?.pause()}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto max-h-none max-w-none overflow-visible bg-transparent p-0 backdrop:bg-site-deep/85"
      >
        <div className="relative aspect-[9/16] h-[min(88dvh,calc(92vw*16/9))]">
          <video
            ref={video}
            src={src}
            preload="none"
            controls
            playsInline
            className="size-full rounded-site-lg bg-site-deep object-contain"
          />
          <Press
            onClick={() => dialog.current?.close()}
            aria-label="Close the video"
            className="absolute top-3 right-3 grid size-11 cursor-pointer place-items-center rounded-full bg-site-deep/60 text-white ring-1 ring-white/25 hover:bg-site-deep/85"
          >
            <X aria-hidden className="size-5" />
          </Press>
        </div>
      </dialog>
    </section>
  );
}
