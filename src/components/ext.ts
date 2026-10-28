/** Atributos de un enlace: los externos (https://…) se abren en pestaña nueva y sin referencia. */
export const ext = (external: boolean) => (external ? ({ target: "_blank", rel: "noopener noreferrer" } as const) : {});
