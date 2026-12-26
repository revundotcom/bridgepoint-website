"use client";

import { Play } from "lucide-react";
import { useApplied } from "./applied";
import { search, videosOf } from "./filters";
import { Press } from "./pieces";
import { useFilters, useWatched, videoStart } from "./search-parts";
import type { Job } from "./types";

/** The first few circles load a still from their video; the rest wait, so a long row stays light. */
const STILLS = 8;

/**
 * On phones, at the top of the jobs pages where the header's two buttons sit elsewhere: the jobs as a row of
 * story circles, like a social app. Each shows a still from its video in a turning ring; a press opens the
 * videos at that job, and "Watch all" at the first. Circles of videos already watched turn grey.
 * It follows the page's search and filters, and leaves out jobs they have applied to, like the list.
 */
export function JobStories({ jobs: all }: { jobs: Job[] }) {
  const { applied } = useApplied();
  const [f, update] = useFilters();
  const watched = useWatched();
  const jobs = all.filter((job) => !applied.has(job.id));
  const videos = videosOf(search(jobs, f));
  if (!videos.length) return null;

  const open = (src = "") => {
    videoStart.src = src;
    update({ view: "videos" });
  };

  return (
    <section aria-label="Job videos" className="border-b border-site-line bg-site-paper sm:hidden">
      <ul className="flex gap-3.5 overflow-x-auto px-5 pt-1 pb-3 [scrollbar-width:none]">
        <li className="shrink-0">
          <Press
            onClick={() => open()}
            aria-haspopup="dialog"
            className="flex w-[4.25rem] flex-col items-center gap-1.5"
          >
            <span className="story-ring rounded-full p-[3px]">
              <span className="grid size-[3.75rem] place-items-center rounded-full border-2 border-site-paper bg-site-band text-white">
                <Play
                  aria-hidden
                  className="ml-0.5 size-6 fill-site-accent-light stroke-site-accent-light"
                />
              </span>
            </span>
            <span className="w-full truncate text-center text-xs font-semibold text-site-ink">
              Watch all
            </span>
          </Press>
        </li>
        {videos.map(({ job, video }, i) => {
          const src = video.src;
          const seen = watched.has(src);
          return (
            <li key={src} className="shrink-0">
              <Press
                onClick={() => open(src)}
                aria-haspopup="dialog"
                aria-label={`Watch the video about ${job.title}${seen ? " (watched)" : ""}`}
                className="flex w-[4.25rem] flex-col items-center gap-1.5"
              >
                <span className={`rounded-full p-[3px] ${seen ? "bg-site-line" : "story-ring"}`}>
                  <span className="relative block size-[3.75rem] overflow-hidden rounded-full border-2 border-site-paper bg-site-band">
                    {/* A moment in, so a phone draws the first picture instead of nothing. */}
                    <video
                      src={`${src}#t=0.1`}
                      preload={i < STILLS ? "metadata" : "none"}
                      muted
                      playsInline
                      tabIndex={-1}
                      aria-hidden="true"
                      className="pointer-events-none size-full object-cover"
                    />
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={`w-full truncate text-center text-xs ${seen ? "text-site-mute" : "font-medium text-site-ink"}`}
                >
                  {job.title}
                </span>
              </Press>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
