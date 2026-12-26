/**
 * Job descriptions arrive as HTML pasted from several editors. This keeps the
 * words and the structure (headings, paragraphs, lists, bold) and nothing
 * else: no attributes, styles, links or unknown tags survive, so the result is
 * safe to render.
 */
const plain = (text: string) =>
  text
    .replace(/&(?!(?:[a-z]+|#\d+|#x[\da-f]+);)/gi, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const hasText = (html: string) => /[^\s]/.test(html.replace(/<[^>]*>|&nbsp;|​/g, ""));

export function cleanJobHtml(source: string): string {
  const input = source
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    // LinkedIn routing tags are instructions to a bot, not text for people.
    .replace(/#LI-\w+/gi, "");

  const out: string[] = [];
  const lists: Array<"ul" | "ol"> = [];
  let buffer = "";
  let bold = false;
  let inItem = false;
  let heading = false;
  let nested = 0;

  const flush = () => {
    let html = buffer.replace(/^(?:\s|&nbsp;|<br>)+|(?:\s|&nbsp;|<br>)+$/g, "");
    if (bold) html += "</strong>";
    html = html.replace(/<strong>((?:\s|&nbsp;|<br>)*)<\/strong>/g, "$1").trim();
    buffer = bold ? "<strong>" : "";
    if (!hasText(html)) return;
    if (inItem) return void out.push(html);
    const whole = html.match(/^<strong>((?:(?!<strong>|<br>)[\s\S])*)<\/strong>:?$/);
    if (heading || (whole && (whole[1] ?? "").length < 90)) {
      out.push(
        `<h3>${(whole ? (whole[1] ?? "") : html.replace(/<\/?strong>/g, "")).replace(/:\s*$/, "")}</h3>`,
      );
    } else out.push(`<p>${html}</p>`);
  };
  const closeItem = () => {
    if (!inItem) return;
    flush();
    out.push("</li>");
    inItem = false;
  };

  for (const [, closing, name, text] of input.matchAll(
    /<(\/?)([a-z][a-z0-9]*)\b[^>]*>|([^<]+|<)/gi,
  )) {
    if (text !== undefined) {
      buffer += plain(text.replace(/\s+/g, " "));
      continue;
    }
    const tag = (name ?? "").toLowerCase();
    if (tag === "b" || tag === "strong") {
      if (closing && bold) buffer += "</strong>";
      if (!closing && !bold) buffer += "<strong>";
      bold = !closing;
    } else if (tag === "br") {
      if (inItem) buffer += " ";
      else if (/<br>(?:\s|&nbsp;)*$/.test(buffer)) flush();
      else buffer += "<br>";
    } else if (/^h[1-6]$/.test(tag)) {
      if (closing) {
        heading = true;
        flush();
        heading = false;
      } else flush();
    } else if (tag === "ul" || tag === "ol") {
      if (closing && nested) {
        closeItem();
        nested--;
      } else if (closing) {
        closeItem();
        const open = lists.pop();
        if (open) out.push(`</${open}>`);
      } else if (inItem) {
        // A list inside a list item is flattened into the list around it.
        closeItem();
        nested++;
      } else {
        flush();
        lists.push(tag);
        out.push(`<${tag}>`);
      }
    } else if (tag === "li") {
      if (closing) closeItem();
      else {
        closeItem();
        buffer = bold ? "<strong>" : "";
        if (!lists.length) {
          lists.push("ul");
          out.push("<ul>");
        }
        out.push("<li>");
        inItem = true;
      }
    } else if ((tag === "p" || tag === "div") && !inItem) flush();
  }
  closeItem();
  flush();
  while (lists.length) out.push(`</${lists.pop()}>`);
  return out
    .join("")
    .replace(/<li><\/li>/g, "")
    .replace(/<(ul|ol)><\/\1>/g, "");
}
