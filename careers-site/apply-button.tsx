"use client";

import { Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useApplied } from "./applied";
import { ApplyForm } from "./apply-form";
import { CAREERS_API_URL, HIRING_COMPANY } from "./client";
import { Press, primaryButton } from "./pieces";
import type { JobQuestion, StandardField } from "./types";
import { visitSource } from "./visit-source";

export type Problem = { message?: string; errors?: Record<string, string> };
const failed = "That did not go through. Try again in a moment.";

/**
 * Applying without leaving the page: a window with the form. It goes from the visitor's own browser to
 * Hyrstack, so its limit on repeats counts each visitor and not this website. The posting's own address
 * names it.
 */
export function ApplyButton({
  jobId,
  posting,
  title,
  place,
  fields,
  questions,
}: {
  jobId: string;
  /** The posting: this title in this place. */
  posting: string;
  title: string;
  place: string;
  fields: readonly StandardField[];
  questions: JobQuestion[];
}) {
  const { applied, markApplied } = useApplied();
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [problem, setProblem] = useState<Problem>({});
  // Kept on the page once opened, so closing the window loses nothing they typed.
  const [form, setForm] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const done = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (form) dialog.current?.showModal();
  }, [form]);
  useEffect(() => {
    if (state === "sent") done.current?.focus();
  }, [state]);

  if (applied.has(jobId) || state === "sent")
    return (
      <div
        ref={done}
        tabIndex={-1}
        role="status"
        className="mt-7 rounded-site-md bg-site-good-soft p-4 text-site-md outline-none"
      >
        <p className="flex items-center gap-2 font-semibold text-site-good">
          <Check aria-hidden className="size-5" />
          {state === "sent" ? "Applied" : "You've applied for this job"}
        </p>
        <p className="mt-1 text-site-body">
          {HIRING_COMPANY} will email you
          {sentTo ? (
            <>
              {" "}
              at <span className="[overflow-wrap:anywhere]">{sentTo}</span>
            </>
          ) : null}{" "}
          about what&apos;s next.
        </p>
      </div>
    );

  async function submit(body: FormData): Promise<Problem | null> {
    setState("sending");
    setProblem({});
    body.set("key", posting);
    body.set("from", visitSource() ?? "");
    let wrong: Problem | null = null;
    try {
      const answer = await fetch(`${CAREERS_API_URL}/api/v1/applications`, {
        method: "POST",
        body,
      });
      if (!answer.ok) {
        const said = (await answer.json().catch(() => ({}))) as Problem;
        wrong = { message: said.message ?? failed, errors: said.errors ?? {} };
      }
    } catch {
      wrong = { message: failed };
    }
    if (wrong) {
      setState("idle");
      setProblem(wrong);
      return wrong;
    }
    setSentTo(String(body.get("email") ?? ""));
    dialog.current?.close();
    setState("sent");
    markApplied(jobId);
    return null;
  }

  return (
    <div className="mt-7">
      <Press
        className={primaryButton}
        data-apply-trigger
        onClick={() => (form ? dialog.current?.showModal() : setForm(true))}
      >
        Apply for this job
      </Press>
      {form ? (
        <dialog
          ref={dialog}
          aria-labelledby="apply-title"
          onClose={() => setProblem({})}
          onCancel={(e) => state === "sending" && e.preventDefault()}
          className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(50rem,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-site-xl bg-white p-0 text-site-body shadow-site-lift backdrop:bg-site-deep/70 open:flex open:flex-col"
        >
          <div className="flex items-start justify-between gap-4 border-b border-site-line p-5 sm:px-8">
            <div>
              <h2
                id="apply-title"
                className="font-site-display text-xl font-semibold text-site-ink sm:text-site-sm"
              >
                {title}
              </h2>
              <p className="mt-0.5 text-sm text-site-mute">{place}</p>
            </div>
            <Press
              disabled={state === "sending"}
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="grid size-11 flex-none cursor-pointer place-items-center rounded-site-md text-site-ink ring-1 ring-site-line hover:ring-site-ink"
            >
              <X aria-hidden className="size-5" />
            </Press>
          </div>
          <ApplyForm
            fields={fields}
            questions={questions}
            problem={problem}
            sending={state === "sending"}
            onSubmit={submit}
          />
        </dialog>
      ) : null}
    </div>
  );
}

export function Spinner() {
  return (
    <span
      aria-hidden
      className="size-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
    />
  );
}
