/** Datos estructurados para buscadores y agentes. Se escapa "<" para que ningún texto pueda cerrar el script. */
export const JsonLd = ({ data }: { data: object }) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
);
