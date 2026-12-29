type Props = {
  size: number;
  width: number;
  ratio: number;
  /** Color de cada parte: una clase de Tailwind o el id de un degradado. */
  track: string;
  className?: string;
  gradient?: string;
};

/** Un anillo de progreso. Sin `style`: la política de contenido no lo permite. */
export function RingArc({ size, width, ratio, track, className = "", gradient }: Props) {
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
          stroke={gradient ? `url(#${gradient})` : undefined}
          className={className}
        />
      )}
    </>
  );
}

export function Ring(props: Props) {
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
    </svg>
  );
}
