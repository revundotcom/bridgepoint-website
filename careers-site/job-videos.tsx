"use client";

import { ChevronDown, MapPin, SlidersHorizontal, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { type choices, type Filters, noFilters, type VideoResult } from "./filters";
import { Press } from "./pieces";
import { FilterFields, markWatched, SearchBoxes, videoStart } from "./search-parts";
import { plural } from "./types";

type Props = {
  videos: VideoResult[];
  f: Filters;
  update: (patch: Partial<Filters>, typing?: boolean) => void;
  options: ReturnType<typeof choices>;
  here?: string;
  onClose: () => void;
};

/**
 * The jobs as full-screen videos, one after another, like a phone's short videos: swipe up for the next job.
 * They follow the same search and filters as the list. Videos start muted, as browsers require; one press
 * turns the sound on for all of them. Visitors who ask for less motion start each one themselves.
 */
export function JobVideos({ videos, f, update, options, here, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reel = useRef<HTMLDivElement>(null);
  // Opened from a job's circle: start at that job.
  const [start] = useState(() =>
    Math.max(
      videos.findIndex((r) => r.video.src === videoStart.src),
      0,
    ),
  );
  const [current, setCurrent] = useState(start);
  const [muted, setMuted] = useState(true);
  const [filtering, setFiltering] = useState(false);
  // Only ever drawn in the browser (the page is built without the videos open).
  const [calm] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const id = useId();
  const extra = [
    f.q,
    f.where,
    f.workplace,
    f.hours,
    f.field,
    f.posted,
    f.pay,
    here ? "" : f.country,
  ].filter(Boolean).length;

  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    box.showModal();
    const lock = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = lock;
      if (box.open) box.close();
    };
  }, []);

  useEffect(() => {
    videoStart.src = "";
    if (start > 0)
      reel.current
        ?.querySelector(`[data-slide="${start}"]`)
        ?.scrollIntoView({ behavior: "instant" });
  }, [start]);

  const shown = videos[current]?.video.src;
  useEffect(() => {
    if (shown) markWatched(shown);
  }, [shown]);

  // The video most in view plays; the others stop. A new search brings new slides to watch.
  const slidesKey = videos.map((v) => v.video.src).join("|");
  useEffect(() => {
    const slides = [...(reel.current?.querySelectorAll<HTMLElement>("[data-slide]") ?? [])];
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setCurrent(Number((entry.target as HTMLElement).dataset.slide));
      },
      { root: reel.current, threshold: 0.6 },
    );
    for (const slide of slides) seen.observe(slide);
    return () => seen.disconnect();
  }, [slidesKey]);

  // A new search starts again from the first video.
  const searchKey = `${f.q}|${f.where}|${f.country}|${f.workplace}|${f.hours}|${f.field}|${f.posted}|${f.pay}`;
  const [lastKey, setLastKey] = useState(searchKey);
  if (lastKey !== searchKey) {
    setLastKey(searchKey);
    setCurrent(0);
  }
  const scrolledFor = useRef(searchKey);
  useEffect(() => {
    if (scrolledFor.current === searchKey) return;
    scrolledFor.current = searchKey;
    reel.current?.scrollTo({ top: 0 });
  }, [searchKey]);

  const go = (step: number) => {
    const next = Math.min(Math.max(current + step, 0), videos.length - 1);
    reel.current
      ?.querySelector(`[data-slide="${next}"]`)
      ?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Job videos"
      onCancel={(e) => {
        e.preventDefault();
        if (filtering) setFiltering(false);
        else onClose();
      }}
      onKeyDown={(e) => {
        if (filtering || (e.target as HTMLElement).closest("input, select, button, a")) return;
        if (e.key === "ArrowDown" || e.key === "PageDown") {
          e.preventDefault();
          go(1);
        }
        if (e.key === "ArrowUp" || e.key === "PageUp") {
          e.preventDefault();
          go(-1);
        }
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-site-deep p-0 text-white backdrop:bg-site-deep"
    >
      {/* Top bar, over the video. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 bg-gradient-to-b from-site-deep/80 to-transparent p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Press
          onClick={onClose}
          className="pointer-events-auto grid size-11 place-items-center rounded-full bg-site-deep/60 ring-1 ring-white/25"
        >
          <X aria-hidden className="size-5" />
          <span className="sr-only">Back to the job list</span>
        </Press>
        <p role="status" className="text-sm font-medium text-white/85 tabular-nums">
          {videos.length ? `${current + 1} of ${plural(videos.length, "job")}` : "No videos"}
        </p>
        <Press
          onClick={() => setFiltering(true)}
          aria-haspopup="dialog"
          className="pointer-events-auto inline-flex h-11 items-center gap-2 rounded-full bg-site-deep/60 px-4 text-sm font-semibold ring-1 ring-white/25"
        >
          <SlidersHorizontal aria-hidden className="size-4" />
          Filters{extra > 0 && ` (${extra})`}
        </Press>
      </div>

      <div
        ref={reel}
        tabIndex={-1}
        className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain focus:outline-none [scrollbar-width:none]"
      >
        {videos.map((r, i) => (
          <Slide
            key={r.video.src}
            index={i}
            result={r}
            active={i === current}
            near={Math.abs(i - current) <= 1}
            muted={muted}
            calm={calm}
            onSound={() => setMuted(!muted)}
          />
        ))}
        {videos.length === 0 && (
          <div className="grid h-full place-items-center p-8 text-center">
            <div>
              <p className="font-site-display text-site-sm font-semibold">No videos match</p>
              <p className="mt-2 text-white/75">Try fewer filters.</p>
              <Press
                onClick={() => update({ ...noFilters, view: f.view })}
                className="mt-6 h-12 rounded-site-md bg-site-accent ring-1 ring-white/25 px-6 font-semibold text-site-accent-ink"
              >
                Clear the search
              </Press>
            </div>
          </div>
        )}
      </div>

      {filtering && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${id}-title`}
          className="absolute inset-0 z-30 flex items-end bg-site-deep/60"
          onClick={(e) => e.target === e.currentTarget && setFiltering(false)}
        >
          <div className="max-h-[85dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-site-ink">
            <div className="flex items-center justify-between">
              <h2 id={`${id}-title`} className="font-site-display text-site-sm font-semibold text-site-ink">
                Filter the videos
              </h2>
              <Press
                onClick={() => setFiltering(false)}
                className="grid size-11 place-items-center rounded-full ring-1 ring-site-line"
              >
                <X aria-hidden className="size-5" />
                <span className="sr-only">Close the filters</span>
              </Press>
            </div>
            <div className="mt-4 grid gap-3">
              <SearchBoxes id={id} f={f} update={update} options={options} here={here} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <FilterFields
                id={id}
                f={f}
                update={update}
                options={options}
                here={here}
                sort={false}
              />
            </div>
            <div className="mt-5 flex items-center gap-3">
              <Press
                onClick={() => setFiltering(false)}
                className="h-12 flex-1 rounded-site-md bg-site-accent ring-1 ring-white/25 px-5 font-semibold text-site-accent-ink"
              >
                {videos.length ? `Show ${plural(videos.length, "video")}` : "No videos match"}
              </Press>
              {extra > 0 && (
                <Press
                  onClick={() => update({ ...noFilters, view: f.view })}
                  className="h-12 px-3 font-semibold text-site-ink underline"
                >
                  Clear all
                </Press>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

/** One job, full screen: its video, and over it the job's main facts and a way to it. */
function Slide({
  index,
  result: { job, places, video: file },
  active,
  near,
  muted,
  calm,
  onSound,
}: {
  index: number;
  result: VideoResult;
  active: boolean;
  near: boolean;
  muted: boolean;
  calm: boolean;
  onSound: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);
  const [choosing, setChoosing] = useState(false);
  const listId = useId();

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active && !calm) v.play().catch(() => setPaused(true));
    if (!active) v.pause();
  }, [active, calm]);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  const many = places.length > 1;
  // The place list closes when they move on to another job.
  const open = choosing && active;

  return (
    <section
      data-slide={index}
      aria-label={job.title}
      className="relative h-dvh snap-start snap-always overflow-hidden"
    >
      <video
        ref={video}
        src={file.src}
        muted={muted}
        loop
        playsInline
        preload={near ? "auto" : "none"}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onClick={toggle}
        aria-label={`Video about ${job.title}`}
        className="mx-auto h-full w-full max-w-[calc(100dvh*9/16)] object-cover"
      />
      {paused && (
        <Press
          onClick={toggle}
          className="absolute inset-0 m-auto grid size-20 place-items-center rounded-full bg-site-deep/55 ring-1 ring-white/30"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="ml-1 size-8 fill-current">
            <path d="M7 4.5v15l12-7.5z" />
          </svg>
          <span className="sr-only">Play the video</span>
        </Press>
      )}

      <Press
        onClick={onSound}
        aria-pressed={!muted}
        className="absolute top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] right-3 z-10 grid size-12 place-items-center rounded-full bg-site-deep/60 ring-1 ring-white/25"
      >
        {muted ? (
          <VolumeX aria-hidden className="size-5" />
        ) : (
          <Volume2 aria-hidden className="size-5" />
        )}
        <span className="sr-only">Sound</span>
      </Press>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-site-deep via-site-deep/85 to-transparent px-4 pt-24 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-[calc(100dvh*9/16)]">
          <div className="flex flex-wrap gap-2">
            {[job.workplace, job.hours].filter(Boolean).map((tag) => (
              <span key={tag} className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium">
                {tag}
              </span>
            ))}
            {file.byAi && (
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium">
                AI presenter
              </span>
            )}
          </div>
          <h2 className="mt-3 font-site-display text-site-xl leading-tight font-semibold text-balance text-white">
            {job.title}
          </h2>
          {job.client && <p className="mt-1 text-site-md text-white/85">{job.client}</p>}
          <p className="mt-1 font-semibold text-site-accent-light tabular-nums">
            {job.pay ?? "Pay discussed on the call"}
          </p>
          <p className="mt-2 flex gap-2 text-site-md text-white/85">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
            {many
              ? `${places
                  .slice(0, 2)
                  .map((p) => p.city || p.full)
                  .join(
                    ", ",
                  )}${places.length > 2 ? ` and ${plural(places.length - 2, "more place")}` : ""}`
              : places[0]?.full}
          </p>
          {many ? (
            <>
              <Press
                aria-expanded={open}
                aria-controls={listId}
                onClick={() => setChoosing(!open)}
                className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-site-md bg-site-accent ring-1 ring-white/25 font-semibold text-site-accent-ink"
              >
                {open ? "Hide places" : "Pick your place and apply"}
                <ChevronDown aria-hidden className={`size-4 ${open ? "rotate-180" : ""}`} />
              </Press>
              <ul
                id={listId}
                hidden={!open}
                className="mt-2 max-h-[30dvh] overflow-y-auto rounded-site-md bg-white text-site-ink"
              >
                {places.map((p) => (
                  <li key={p.posting + p.full} className="border-b border-site-line-soft last:border-0">
                    <Link
                      href={p.path}
                      prefetch={false}
                      className="block px-4 py-3 text-site-md"
                    >
                      {p.full}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            places[0] && (
              <Link
                href={places[0].path}
                prefetch={false}
                className="mt-4 flex h-12 items-center justify-center rounded-site-md bg-site-accent ring-1 ring-white/25 font-semibold text-site-accent-ink"
              >
                See the job and apply
              </Link>
            )
          )}
        </div>
      </div>
    </section>
  );
}
