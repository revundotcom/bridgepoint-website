"use client";

import { type ReactNode, useMemo, useSyncExternalStore } from "react";

/** Which jobs this visitor has applied for in this browser tab, so the lists can leave them out. */
const KEY = "careers-applied";
const EVENT = "careersapplied";
const subscribe = (listener: () => void) => {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
};
const read = () => {
  try {
    return window.sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

export function useApplied() {
  const here = useSyncExternalStore(subscribe, read, () => "");
  const applied = useMemo(() => new Set(here.split("\n").filter(Boolean)), [here]);
  const markApplied = (jobId: string) => {
    try {
      window.sessionStorage.setItem(KEY, [read(), jobId].filter(Boolean).join("\n"));
    } catch {
      return;
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return { applied, markApplied };
}

/** Gone once they have applied for all of these jobs: one application covers a job's every place. */
export function UnlessApplied({ jobs, children }: { jobs: string[]; children: ReactNode }) {
  const { applied } = useApplied();
  return jobs.every((id) => applied.has(id)) ? null : <>{children}</>;
}
