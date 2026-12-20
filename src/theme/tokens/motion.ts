export const duration = {
  instant: 100,
  fast: 150,
  normal: 220,
  moderate: 300,
  slow: 450,
} as const;

export const easing = {
  standard: "easeInOut",
  enter: "easeOut",
  exit: "easeIn",
} as const;

export const motion = {
  duration,
  easing,
} as const;
