/** Markdown mínimo y seguro (sin HTML) para las páginas y el blog: ## y ###, listas con -, párrafos, **negrita** y enlaces. */
export type Block = { type: "h2" | "h3" | "p"; text: string } | { type: "ul"; items: string[] };

export function parseMarkdown(src: string): Block[] {
  const out: Block[] = [];
  let para: string[] = [];
  const flush = () => { if (para.length) { out.push({ type: "p", text: para.join(" ") }); para = []; } };
  for (const raw of src.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    const head = /^(#{1,6})\s+(.+)$/.exec(line);
    const item = /^[-*]\s+(.+)$/.exec(line);
    if (!line) flush();
    else if (head) { flush(); out.push({ type: head[1].length <= 2 ? "h2" : "h3", text: head[2] }); }
    else if (item) {
      flush();
      const last = out[out.length - 1];
      if (last?.type === "ul") last.items.push(item[1]);
      else out.push({ type: "ul", items: [item[1]] });
    } else para.push(line);
  }
  flush();
  return out;
}

export const plainText = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

/** En la página de preguntas, cada "## título" es una pregunta y lo que sigue, su respuesta. */
export function faqItems(body: string): { q: string; a: string }[] {
  const out: { q: string; a: string }[] = [];
  for (const b of parseMarkdown(body)) {
    if (b.type === "h2") out.push({ q: plainText(b.text), a: "" });
    else if (out.length) {
      const t = b.type === "ul" ? b.items.map(plainText).join("; ") : plainText(b.text);
      const last = out[out.length - 1];
      last.a = last.a ? `${last.a} ${t}` : t;
    }
  }
  return out.filter((f) => f.a);
}
