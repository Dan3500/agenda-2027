type Props = {
  size: number;
  width: number;
  ratio: number;
  /** Clases del círculo de fondo. */
  track: string;
  /** Id del degradado de la parte hecha. */
  gradient: string;
};

/** Un anillo de progreso. Sin `style`: la política de contenido no lo permite. */
export function RingArc({ size, width, ratio, track, gradient }: Props) {
  const center = size / 2;
  const radius = (size - width) / 2;
  const length = 2 * Math.PI * radius;
  return (
    <>
      <circle cx={center} cy={center} r={radius} strokeWidth={width} className={track} />
      {ratio > 0 && (
        <circle
          cx={center}
          cy={center}
          r={radius}
          strokeWidth={width}
          strokeLinecap="round"
          strokeDasharray={`${(Math.min(ratio, 1) * length).toFixed(1)} ${(length * 2).toFixed(1)}`}
          transform={`rotate(-90 ${center} ${center})`}
          stroke={`url(#${gradient})`}
          className="animate-ring"
        />
      )}
    </>
  );
}

/** `done` pone una marca en el centro. */
export function Ring({ done = false, ...props }: Props & { done?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width={props.size}
      height={props.size}
      viewBox={`0 0 ${props.size} ${props.size}`}
      fill="none"
      className="flex-none"
    >
      <RingArc {...props} />
      {done && (
        <path
          d="M-5.5 0.5l3.7 3.7L5.5 -3.8"
          transform={`translate(${props.size / 2} ${props.size / 2})`}
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
