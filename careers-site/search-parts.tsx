"use client";

import { MapPin, Search } from "lucide-react";
import { useMemo, useSyncExternalStore } from "react";
import {
  type choices,
  type Filters,
  postedOptions,
  readFilters,
  sortOptions,
  writeFilters,
} from "./filters";

/** The pieces the job list and the job videos share: the search in the address, and its boxes and filters. */
/* ---------- the search lives in the address ---------- */

const changed = "jobsearch";
const subscribe = (listener: () => void) => {
  window.addEventListener("popstate", listener);
  window.addEventListener(changed, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(changed, listener);
  };
};
/** The page is built without a search; the browser then reads the one in the address. */
export function useFilters(): [Filters, (patch: Partial<Filters>, typing?: boolean) => void] {
  const query = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );
  const filters = useMemo(() => readFilters(query), [query]);
  const update = (patch: Partial<Filters>, typing = false) => {
    const next = writeFilters({ ...filters, ...patch });
    const url = `${window.location.pathname}${next}${window.location.hash}`;
    // Each choice is a step Back can undo; typing is not, or Back would go letter by letter.
    if (typing) window.history.replaceState(window.history.state, "", url);
    else window.history.pushState(window.history.state, "", url);
    window.dispatchEvent(new Event(changed));
  };
  return [filters, update];
}

/* ---------- pieces ---------- */

const field =
  "h-12 w-full rounded-site-md bg-white text-site-md text-site-ink ring-1 ring-inset ring-site-line placeholder:text-site-mute focus:outline-none focus:ring-2 focus:ring-site-ink";
const select = `${field} site-arrow px-3 pr-9`;
const label = "mb-1.5 block text-sm font-medium text-site-body";

const day = new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric", timeZone: "UTC" });
/** "Dec 17" */
export const opened = (on: string) => day.format(new Date(on));

function Choice({
  id,
  name,
  value,
  all,
  options,
  onChange,
}: {
  id: string;
  name: string;
  value: string;
  all: string;
  options: ReadonlyArray<string | { value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className={label}>
        {name}
      </label>
      <select
        id={id}
        value={value}
        className={select}
        onChange={(e) => onChange(e.target.value)}
      >
        {all && <option value="">{all}</option>}
        {options.map((o) =>
          typeof o === "string" ? (
            <option key={o}>{o}</option>
          ) : (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ),
        )}
      </select>
    </div>
  );
}

type Options = ReturnType<typeof choices>;
type Props = {
  id: string;
  f: Filters;
  update: (patch: Partial<Filters>, typing?: boolean) => void;
  options: Options;
  here?: string;
};

/** "What" and "Where". */
export function SearchBoxes({ id, f, update, options, here }: Props) {
  return (
    <>
      <div>
        <label htmlFor={`${id}-q`} className={label}>
          What
        </label>
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-site-mute"
          />
          <input
            id={`${id}-q`}
            name="q"
            type="search"
            value={f.q}
            autoComplete="off"
            placeholder="Job title, skill or field"
            className={`${field} pr-4 pl-11`}
            onChange={(e) => update({ q: e.target.value }, true)}
          />
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-where`} className={label}>
          Where{here && <span className="sr-only"> in {here}</span>}
        </label>
        <div className="relative">
          <MapPin
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-site-mute"
          />
          <input
            id={`${id}-where`}
            name="where"
            type="search"
            value={f.where}
            autoComplete="off"
            list={`${id}-places`}
            placeholder={here ? "City" : "City, province or country"}
            className={`${field} pr-4 pl-11`}
            onChange={(e) => update({ where: e.target.value }, true)}
          />
          <datalist id={`${id}-places`}>
            {options.places.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </div>
      </div>
    </>
  );
}

/** The filters, each only when it would narrow the list. `sort` leaves out sorting (the videos keep the list's order). */
export function FilterFields({
  id,
  f,
  update,
  options,
  here,
  sort = true,
}: Props & { sort?: boolean }) {
  return (
    <>
      {!here && options.countries.length > 1 && (
        <Choice
          id={`${id}-c`}
          name="Country"
          value={f.country}
          all="All countries"
          options={options.countries}
          onChange={(country) => update({ country })}
        />
      )}
      {options.workplaces.length > 1 && (
        <Choice
          id={`${id}-w`}
          name="Workplace"
          value={f.workplace}
          all="Any"
          options={options.workplaces}
          onChange={(workplace) => update({ workplace })}
        />
      )}
      {options.hours.length > 1 && (
        <Choice
          id={`${id}-h`}
          name="Hours"
          value={f.hours}
          all="Any"
          options={options.hours}
          onChange={(hours) => update({ hours })}
        />
      )}
      {options.fields.length > 1 && (
        <Choice
          id={`${id}-f`}
          name="Field"
          value={f.field}
          all="Any"
          options={options.fields}
          onChange={(field) => update({ field })}
        />
      )}
      <Choice
        id={`${id}-p`}
        name="Posted"
        value={f.posted}
        all="Any time"
        options={postedOptions}
        onChange={(posted) => update({ posted })}
      />
      {sort && (
        <Choice
          id={`${id}-s`}
          name="Sort by"
          value={f.sort}
          all=""
          options={sortOptions}
          onChange={(sort) => update({ sort })}
        />
      )}
      {options.anyPay && (
        <label className="col-span-2 flex h-12 items-center gap-2.5 self-end rounded-site-md px-1 text-site-md text-site-ink">
          <input
            type="checkbox"
            checked={!!f.pay}
            onChange={(e) => update({ pay: e.target.checked ? "1" : "" })}
            className="size-5 accent-site-band"
          />
          Only jobs that show pay
        </label>
      )}
    </>
  );
}

/* ---------- the job videos: where to start, and which were watched ---------- */

/** The video to open the videos at, set by a press on its circle just before they open. */
export const videoStart = { src: "" };

const watchedKey = "careers-watched-videos";
const watchedEvent = "jobvideowatched";
const readWatched = () => {
  try {
    return window.sessionStorage.getItem(watchedKey) ?? "";
  } catch {
    return "";
  }
};
const onWatched = (listener: () => void) => {
  window.addEventListener(watchedEvent, listener);
  return () => window.removeEventListener(watchedEvent, listener);
};

/** Videos seen in this visit, like stories: their circles turn grey. Kept until the browser tab closes. */
export function useWatched(): ReadonlySet<string> {
  const text = useSyncExternalStore(onWatched, readWatched, () => "");
  return useMemo(() => new Set(text.split("\n").filter(Boolean)), [text]);
}

export function markWatched(src: string) {
  const seen = readWatched().split("\n").filter(Boolean);
  if (seen.includes(src)) return;
  try {
    window.sessionStorage.setItem(watchedKey, [...seen, src].slice(-100).join("\n"));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(watchedEvent));
}
