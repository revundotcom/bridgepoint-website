import type { ReactNode } from "react";
import { RememberSource } from "./visit-source";

/** Around every jobs page: this section's own look, which touches nothing else on the site. */
export function CareersFrame({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <RememberSource />
      {children}
    </div>
  );
}
