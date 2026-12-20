/**
 * Splits an integer amount in centavos into display parts, using integer math
 * only so no floating-point error can reach the screen.
 */
export function splitCentavos(amount: number) {
  const absolute = Math.abs(amount);
  const whole = Math.floor(absolute / 100);
  const cents = absolute % 100;

  return {
    sign: amount < 0 ? "-" : "",
    whole: String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ","),
    cents: String(cents).padStart(2, "0"),
  };
}

export function formatCentavos(amount: number) {
  const { sign, whole, cents } = splitCentavos(amount);

  return `${sign}₱${whole}.${cents}`;
}
