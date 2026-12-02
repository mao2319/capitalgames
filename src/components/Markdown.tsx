import { Fragment, type ReactNode } from "react";
import { ext } from "@/components/ext";
import { parseMarkdown } from "@/lib/markdown";

const INLINE = /(\*\*.+?\*\*|\[[^\]]+\]\((?:https?:\/\/|mailto:|\/|#)[^)\s]*\))/g;

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const bold = /^\*\*(.+)\*\*$/.exec(part);
    if (bold) return <strong key={i}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(((?:https?:\/\/|mailto:|\/|#)[^)\s]*)\)$/.exec(part);
    if (link) return <a key={i} href={link[2]} {...ext(/^https?:/i.test(link[2]))}>{link[1]}</a>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function Markdown({ source }: { source: string }) {
  return parseMarkdown(source).map((b, i) => {
    if (b.type === "ul") return <ul key={i}>{b.items.map((t, k) => <li key={k}>{inline(t)}</li>)}</ul>;
    const Tag = b.type;
    return <Tag key={i}>{inline(b.text)}</Tag>;
  });
}
