import type { ComponentProps, ReactNode } from "react";

/** The small pieces of the jobs pages, in this company's colours (site.css). */

export const cn = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");

/** A button with no look of its own: each place gives it one. */
export function Press({ type = "button", ...rest }: ComponentProps<"button">) {
  return <button type={type} {...rest} />;
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-site-md font-semibold transition-colors active:translate-y-px disabled:pointer-events-none disabled:opacity-50";
export const primaryButton = `${base} h-14 w-full bg-site-band px-7 text-base text-white shadow-site-card hover:bg-site-band/90`;
export const secondaryButton = `${base} h-11 bg-white px-5 text-site-ink text-site-md ring-1 ring-site-line ring-inset hover:ring-site-ink`;

export function SiteTitle({ className, ...rest }: ComponentProps<"h1">) {
  return (
    <h1
      className={cn("text-balance font-semibold font-site-display text-site-lg", className)}
      {...rest}
    />
  );
}

export function SectionTitle({ className, ...rest }: ComponentProps<"h2">) {
  return (
    <h2
      className={cn(
        "text-balance font-semibold font-site-display text-site-ink text-site-lg",
        className,
      )}
      {...rest}
    />
  );
}

export function Section({
  white,
  className,
  children,
  ...rest
}: ComponentProps<"section"> & { white?: boolean }) {
  return (
    <section
      className={cn(white ? "bg-white" : "bg-site-paper", "py-16 md:py-24", className)}
      {...rest}
    >
      <div className="site-page">{children}</div>
    </section>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string | undefined }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2 text-sm">
        {items.map((item, i) => (
          <li key={item.href ?? item.label} className="flex items-center gap-2">
            {i > 0 ? (
              <span aria-hidden className="text-site-mute">
                /
              </span>
            ) : null}
            {item.href ? (
              <a href={item.href} className="text-site-mute hover:text-site-ink hover:underline">
                {item.label}
              </a>
            ) : i < items.length - 1 ? (
              <span className="text-site-mute">{item.label}</span>
            ) : (
              <span aria-current="page" className="font-semibold text-site-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** A small label over a pair of words: how it is done and the hours, on a job's card. */
export function Tags({ of }: { of: (string | null)[] }): ReactNode {
  return of.filter(Boolean).map((tag) => (
    <span
      key={tag}
      className="rounded-full bg-site-tint px-2.5 py-1 font-medium text-site-ink text-xs"
    >
      {tag}
    </span>
  ));
}
