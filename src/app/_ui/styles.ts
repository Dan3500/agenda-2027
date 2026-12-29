/** Clases compartidas por botones y enlaces, para que todos se vean igual. */
const button =
  "flex min-h-12 items-center justify-center rounded-2xl px-4 active:opacity-80 disabled:opacity-60";

export const primaryButton = `${button} w-full bg-action font-bold text-white`;
export const secondaryButton = `${button} bg-fill font-semibold`;
export const textLink = "inline-flex min-h-11 items-center font-medium underline underline-offset-4";
