import type { Area } from "@/domain/progress";
import { RingArc } from "./ring";

const AREAS = {
  fisico: { name: "Físico", text: "text-fisico", from: "#ff0080", to: "#ff6bb5" },
  aprendizaje: { name: "Aprendizaje", text: "text-aprendizaje", from: "#325fcf", to: "#7da2ff" },
  proyectos: { name: "Proyectos", text: "text-proyectos", from: "#8f12a3", to: "#cf7be6" },
};
export type RingArea = Exclude<Area, "ahorro">;
const SIZE = 148;
const STEP = 36;

/** Los tres anillos de la semana, uno dentro de otro, y sus porcentajes. */
export function WeekRings({ ratios }: { ratios: [RingArea, number][] }) {
  return (
    <section
      aria-label="Resumen de la semana"
      className="flex items-center gap-5 rounded-3xl bg-frost p-4 text-ink glass"
    >
      <svg aria-hidden="true" viewBox={`0 0 ${SIZE} ${SIZE}`} fill="none" className="w-36 flex-none">
        <defs>
          {ratios.map(([area]) => (
            <linearGradient key={area} id={`ring-${area}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={AREAS[area].from} />
              <stop offset="1" stopColor={AREAS[area].to} />
            </linearGradient>
          ))}
        </defs>
        {ratios.map(([area, ratio], index) => (
          <g key={area} transform={`translate(${(STEP / 2) * index} ${(STEP / 2) * index})`}>
            <RingArc
              size={SIZE - STEP * index}
              width={15}
              ratio={ratio}
              track="stroke-fill"
              gradient={`ring-${area}`}
            />
          </g>
        ))}
      </svg>
      <dl className="flex flex-col gap-2">
        {ratios.map(([area, ratio]) => (
          <div key={area}>
            <dt className={`text-sm font-semibold ${AREAS[area].text}`}>{AREAS[area].name}</dt>
            <dd className="text-2xl leading-tight font-extrabold tracking-tight">
              {Math.round(ratio * 100)} %
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
