import { CAREERS_API_URL } from "./client";
import { getCareers, keyOf } from "./feed";

const missing = () => new Response("Not found", { status: 404 });

/** Hyrstack itself, or the file store it keeps its videos in. */
const trusted = (url: URL) =>
  url.origin === new URL(CAREERS_API_URL).origin ||
  (url.protocol === "https:" && url.hostname.endsWith(".blob.vercel-storage.com"));

/**
 * A job's video by its address here, always passed through from here: the browser is never given
 * Hyrstack's own address for it, nor the file's.
 */
export async function jobVideo(request: Request, slug: string): Promise<Response> {
  const source = (await getCareers())?.videos.get(keyOf(slug));
  if (!source || !trusted(new URL(source))) return missing();
  const range = request.headers.get("range");
  const headers: HeadersInit = range ? { range } : {};
  const ask = (url: string) =>
    fetch(url, { headers, redirect: "manual", cache: "no-store", signal: request.signal });
  try {
    let answer = await ask(source);
    const file = answer.headers.get("location");
    if (answer.status >= 300 && answer.status < 400 && file) {
      const to = new URL(file, source);
      if (!trusted(to)) return missing();
      answer = await ask(to.href);
    }
    if (!answer.ok || !answer.body) return missing();
    const out = new Headers({ "Cache-Control": "public, max-age=3600" });
    for (const name of ["content-type", "content-length", "content-range", "accept-ranges"]) {
      const value = answer.headers.get(name);
      if (value) out.set(name, value);
    }
    return new Response(answer.body, { status: answer.status, headers: out });
  } catch (error) {
    console.error("[careers] a video could not be read", error instanceof Error ? error.name : "");
    return missing();
  }
}
