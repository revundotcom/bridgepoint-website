"use client";

import { type FormEvent, type ReactNode, useId, useState } from "react";
import { type Problem, Spinner } from "./apply-button";
import { HIRING_COMPANY } from "./client";
import { Press, primaryButton } from "./pieces";
import type { JobQuestion, StandardField } from "./types";

/** Vercel refuses a request over 4.5 MB, the rest of the form included. */
const maxFile = 4 * 1024 * 1024;
const autoComplete: Record<string, string> = {
  first_name: "given-name",
  last_name: "family-name",
  email: "email",
  mobile: "tel",
  city: "address-level2",
};
const inputType = {
  text: "text",
  place: "text",
  email: "email",
  phone: "tel",
  number: "number",
  link: "url",
} as const;

const inputCls =
  "block w-full rounded-site-sm border border-site-line bg-white px-3.5 py-3 text-base text-site-ink placeholder:text-site-mute/70 transition-colors focus:border-site-ink focus:outline-none focus:ring-2 focus:ring-site-accent/60 aria-[invalid=true]:border-site-bad";

function Field({
  id,
  label,
  required,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string | undefined;
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    // Label, box and message each take a row shared with the field beside it, so boxes stay level.
    <div
      data-field
      className={`row-span-3 grid grid-cols-[minmax(0,1fr)] [grid-template-rows:subgrid] ${className ?? ""}`}
    >
      <label htmlFor={id} className="mb-1.5 block self-end text-sm font-semibold text-site-ink">
        {label}
        {required ? (
          <span className="text-site-bad"> *</span>
        ) : (
          <span className="font-normal text-site-mute"> (optional)</span>
        )}
      </label>
      {children}
      <div className="pb-5">
        {error && (
          <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-site-bad">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

/** The application form: the fields Hyrstack asks of everyone, then the job's own questions. */
export function ApplyForm({
  fields,
  questions,
  problem,
  sending,
  onSubmit,
}: {
  fields: readonly StandardField[];
  questions: JobQuestion[];
  problem: Problem;
  sending: boolean;
  onSubmit: (body: FormData) => Promise<Problem | null>;
}) {
  const uid = useId();
  const [resume, setResume] = useState<File | null>(null);
  const [mine, setMine] = useState<Record<string, string>>({});
  // An empty one here hides the app's: they have changed that field since.
  const errors: Record<string, string> = { ...problem.errors, ...mine };
  const wrongHere = Object.values(mine).some(Boolean);
  const id = (key: string) => `${uid}-${key}`;
  const a = (key: string, name = key) => ({
    id: id(key),
    name,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${id(key)}-error` : undefined,
  });

  /** To the first field that needs a look, after sending; not while they are putting things right. */
  const goToFirst = (wrong: Record<string, string> = {}) => {
    const first = [...fields.map((f) => f.key), ...questions.map((q) => q.key)].find(
      (key) => wrong[key],
    );
    if (!first) return;
    requestAnimationFrame(() => {
      const input = document.getElementById(id(first));
      input?.focus({ preventScroll: true });
      // The whole field, so what is wrong is seen as well.
      (input?.closest("[data-field]") ?? input)?.scrollIntoView({ block: "center" });
    });
  };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    const missing: Record<string, string> = {};
    for (const f of fields) {
      if (f.kind === "file") {
        if (f.required && !resume)
          missing[f.key] = "Attach your résumé (PDF or Word).";
        continue;
      }
      const value = String(body.get(f.key) ?? "").trim();
      const input = event.currentTarget.elements.namedItem(f.key);
      if (f.required && !value)
        missing[f.key] = f.kind === "choice" ? "Choose one." : "This is required.";
      else if (input instanceof HTMLInputElement && !input.validity.valid)
        missing[f.key] =
          f.kind === "link"
            ? "A full web address, starting with https://"
            : f.kind === "email"
              ? "Enter a valid email address."
              : "Enter a number, such as 16.";
    }
    setMine(missing);
    if (Object.keys(missing).length) return goToFirst(missing);
    if (resume) body.set("resume", resume);
    else body.delete("resume");
    goToFirst((await onSubmit(body))?.errors);
  }

  function fixed(event: FormEvent<HTMLFormElement>) {
    const { name } = event.target as HTMLInputElement;
    const key = name.replace(/^q:/, "");
    if (key !== "resume" && errors[key]) setMine((was) => ({ ...was, [key]: "" }));
  }

  function pick(file: File | undefined) {
    if (!file) return;
    const wrong =
      file.size > maxFile
        ? "Choose a file of 4 MB or less."
        : /\.(pdf|docx?)$/i.test(file.name)
          ? ""
          : "Choose a PDF or Word file.";
    setMine((was) => ({ ...was, resume: wrong }));
    if (!wrong) setResume(file);
  }

  const control = (f: StandardField) => {
    if (f.kind === "choice")
      return (
        <select
          {...a(f.key)}
          required={f.required}
          className={`${inputCls} site-arrow pr-10`}
        >
          <option value="">Select…</option>
          {f.choices?.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      );
    if (f.kind === "file") return null;
    return (
      <div className="relative">
        <input
          {...a(f.key)}
          type={inputType[f.kind]}
          required={f.required}
          placeholder={f.kind === "place" ? "e.g. Toronto, Ontario, Canada" : f.placeholder}
          autoComplete={autoComplete[f.key]}
          {...(f.kind === "number" && { min: 0, step: "any", inputMode: "decimal" as const })}
          className={`${inputCls} ${f.unit ? "pr-16" : ""}`}
        />
        {f.unit && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm font-semibold text-site-mute"
          >
            {f.unit}
          </span>
        )}
      </div>
    );
  };

  const file = resume?.name;
  return (
    <form onSubmit={submit} onChange={fixed} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:px-8 sm:py-6">
        <div className="grid gap-x-5 sm:grid-cols-2">
          {fields.map((f) =>
            f.kind === "file" ? (
              <Field
                key={f.key}
                id={id(f.key)}
                label={f.label}
                required={f.required}
                error={errors[f.key]}
                className="sm:col-span-2"
              >
                <div className="relative flex items-center justify-between gap-4 rounded-site-sm border border-dashed border-site-line bg-site-paper p-4 focus-within:border-site-ink focus-within:ring-2 focus-within:ring-site-accent/60">
                  <span className="min-w-0 truncate text-site-md text-site-ink">
                    {file ?? <span className="text-site-mute">PDF or Word, up to 4 MB</span>}
                  </span>
                  <label
                    htmlFor={id(f.key)}
                    className="inline-flex h-11 flex-none cursor-pointer items-center rounded-site-md bg-white px-4 text-site-md font-semibold text-site-ink ring-1 ring-inset ring-site-line hover:ring-site-ink"
                  >
                    {file ? "Replace" : "Choose a file"}
                  </label>
                  <input
                    {...a(f.key)}
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="sr-only"
                    onChange={(e) => pick(e.target.files?.[0])}
                  />
                </div>
              </Field>
            ) : (
              <Field
                key={f.key}
                id={id(f.key)}
                label={f.label}
                required={f.required}
                error={errors[f.key]}
                className={f.wide ? "sm:col-span-2" : undefined}
              >
                {control(f)}
              </Field>
            ),
          )}
          {questions.map((q) => (
            <Field
              key={q.key}
              id={id(q.key)}
              label={q.label}
              error={errors[q.key]}
              className="sm:col-span-2"
            >
              <input
                {...a(q.key, `q:${q.key}`)}
                type={q.type === "link" ? "url" : "text"}
                placeholder={q.help ?? (q.type === "link" ? "https://" : undefined)}
                className={inputCls}
              />
            </Field>
          ))}
        </div>
        <p className="mt-1 text-sm text-site-mute">
          Your application goes to {HIRING_COMPANY}, who does the hiring for this job.
        </p>
      </div>
      <div className="border-t border-site-line p-5 sm:px-8">
        {(problem.message || wrongHere) && (
          <p role="alert" className="mb-3 text-sm font-medium text-site-bad">
            {wrongHere ? "Some details need a second look." : problem.message}
          </p>
        )}
        <Press type="submit" disabled={sending} className={primaryButton}>
          {sending && <Spinner />}
          {sending ? "Applying…" : "Send application"}
        </Press>
      </div>
    </form>
  );
}
