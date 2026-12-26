/** The jobs section's colours and sizes, for tailwind.config.ts. Every name starts with `site-`. */
const sans = ["ui-sans-serif", "system-ui", "sans-serif"];

type Size = [string, { lineHeight: string; letterSpacing?: string }];

export const siteTheme = {
  colors: {
    "site-band": "#0f2441",
    "site-deep": "#03101f",
    "site-ink": "#0f2441",
    "site-accent": "#23bdc8",
    "site-accent-hover": "#62d3db",
    "site-accent-ink": "#03101f",
    "site-accent-light": "#62d3db",
    "site-mark": "#0b7e87",
    "site-tint": "#e6f8fa",
    "site-tint-line": "#bfeef1",
    "site-paper": "#fafaf7",
    "site-mist": "#f4f4ee",
    "site-line": "#d9d6cc",
    "site-line-soft": "#e6e3d9",
    "site-body": "#253047",
    "site-mute": "#4f5a6e",
    "site-good": "#1f6b45",
    "site-good-soft": "#e8f2ec",
    "site-bad": "#a4282c",
  },
  fontFamily: {
    "site-display": ["var(--font-dm-sans)", ...sans],
  },
  borderRadius: {
    "site-sm": "4px",
    "site-md": "8px",
    "site-lg": "14px",
    "site-xl": "22px",
  },
  boxShadow: {
    "site-card": "0 1px 2px rgb(15 36 65 / 0.04), 0 8px 24px -12px rgb(15 36 65 / 0.14)",
    "site-lift": "0 2px 4px rgb(15 36 65 / 0.06), 0 24px 48px -20px rgb(15 36 65 / 0.28)",
  },
  fontSize: {
    "site-md": "0.9375rem",
    "site-xl": "1.625rem",
    "site-lg": ["clamp(2.5rem, 4.6vw, 4rem)", { lineHeight: "1.05", letterSpacing: "-0.02em" }] as Size,
    "site-sm": ["clamp(1.5rem, 2.2vw, 1.875rem)", { lineHeight: "1.2", letterSpacing: "-0.01em" }] as Size,
    "site-lead": ["clamp(1.125rem, 1.4vw, 1.3125rem)", { lineHeight: "1.6" }] as Size,
  },
};
