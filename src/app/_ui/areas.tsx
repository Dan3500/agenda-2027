import type { Area } from "@/domain/progress";

export type RingArea = Exclude<Area, "ahorro">;

/** Colores de cada área. `ring` va sobre fondo claro o neutro, y `glow`, sobre su panel. */
export const AREAS: Record<
  RingArea,
  {
    name: string;
    text: string;
    stroke: string;
    track: string;
    glowTrack: string;
    ring: [string, string];
    glow: [string, string];
    panel: string;
    marked: string;
  }
> = {
  fisico: {
    name: "Físico",
    text: "text-fisico",
    stroke: "stroke-fisico",
    track: "stroke-[#ff0080]/18",
    glowTrack: "stroke-[#ff6bb5]/30",
    ring: ["#ff0080", "#ff6bb5"],
    glow: ["#ff6bb5", "#ff8ac6"],
    panel: "bg-panel-fisico",
    marked: "bg-white/90 text-[#a8005a]",
  },
  aprendizaje: {
    name: "Aprendizaje",
    text: "text-aprendizaje",
    stroke: "stroke-aprendizaje",
    track: "stroke-aprendizaje/18",
    glowTrack: "stroke-[#8fb0ff]/30",
    ring: ["#325fcf", "#7da2ff"],
    glow: ["#8fb0ff", "#a9c2ff"],
    panel: "bg-panel-aprendizaje",
    marked: "bg-white/90 text-[#2450c8]",
  },
  proyectos: {
    name: "Proyectos",
    text: "text-proyectos",
    stroke: "stroke-proyectos",
    track: "stroke-proyectos/18",
    glowTrack: "stroke-[#cf8df5]/30",
    ring: ["#8f12a3", "#cf7be6"],
    glow: ["#cf8df5", "#dba8f8"],
    panel: "bg-panel-proyectos",
    marked: "bg-white/90 text-[#5b35b8]",
  },
};

export const RING_AREAS: RingArea[] = ["fisico", "aprendizaje", "proyectos"];

/** Los degradados de los anillos: basta con ponerlos una vez en la página. */
export function RingGradients() {
  return (
    <svg aria-hidden="true" className="absolute size-0">
      {Object.entries(AREAS).flatMap(([area, { ring, glow }]) =>
        Object.entries({ ring, glow }).map(([kind, [from, to]]) => (
          <linearGradient key={`${kind}-${area}`} id={`${kind}-${area}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        )),
      )}
    </svg>
  );
}
