// Minimal inline-markup renderer for approved copy bodies: [label](href)
// links become anchors, everything else stays plain text. Approved copy is
// never paraphrased, so no other transformation is allowed here.
export default function Prose({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)\s]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (m) {
          const external = m[2].startsWith("http");
          return (
            <a key={i} href={m[2]} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {m[1]}
            </a>
          );
        }
        return part;
      })}
    </>
  );
}
