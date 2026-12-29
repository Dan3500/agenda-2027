import { AREAS, type RingArea } from "../../_ui/areas";
import { RingArc } from "../../_ui/ring";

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
        {ratios.map(([area, ratio], index) => (
          <g key={area} transform={`translate(${(STEP / 2) * index} ${(STEP / 2) * index})`}>
            <RingArc
              size={SIZE - STEP * index}
              width={15}
              ratio={ratio}
              track={AREAS[area].track}
              gradient={`ring-${area}`}
            />
          </g>
        ))}
      </svg>
      <dl className="min-w-0 flex-1 divide-y divide-ink/10">
        {ratios.map(([area, ratio]) => (
          <div key={area} className="flex flex-wrap items-baseline justify-between gap-x-2 py-2">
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
