import { RINGS, type RingKind } from "./areas";
import { RingArc } from "./ring";

const SIZE = 148;
const STEP = 32;

/** `change` son los puntos que cambia respecto a la semana anterior. */
export type RingValue = { kind: RingKind; ratio: number; change?: number | null };

/** Los anillos de la semana, uno dentro de otro, y sus porcentajes. */
export function WeekRings({ values }: { values: RingValue[] }) {
  return (
    <section
      aria-label="Resumen de la semana"
      className="flex items-center gap-5 rounded-3xl bg-frost p-4 text-ink glass"
    >
      <svg aria-hidden="true" viewBox={`0 0 ${SIZE} ${SIZE}`} fill="none" className="w-36 flex-none">
        {values.map(({ kind, ratio }, index) => (
          <g key={kind} transform={`translate(${(STEP / 2) * index} ${(STEP / 2) * index})`}>
            <RingArc
              size={SIZE - STEP * index}
              width={13}
              ratio={ratio}
              track={RINGS[kind].track}
              gradient={`ring-${kind}`}
            />
          </g>
        ))}
      </svg>
      <dl className="min-w-0 flex-1 divide-y divide-ink/10">
        {values.map(({ kind, ratio, change }) => (
          <div key={kind} className="flex flex-wrap items-baseline justify-between gap-x-2 py-1.5">
            <dt className={`text-sm font-semibold ${RINGS[kind].text}`}>{RINGS[kind].name}</dt>
            <dd className="text-2xl leading-tight font-extrabold tracking-tight">
              {Math.round(ratio * 100)} %
            </dd>
            {typeof change === "number" && (
              <dd className="w-full text-right text-[13px] text-soft">{describe(change)}</dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}

function describe(change: number): string {
  if (change === 0) return "Igual";
  const points = Math.abs(change);
  return `${points} ${points === 1 ? "punto" : "puntos"} ${change > 0 ? "más" : "menos"}`;
}
