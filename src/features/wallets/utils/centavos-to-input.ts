/** Integer centavos (125050) as the text a money field holds ("1250.50"). */
export function centavosToInput(centavos: number): string {
  const whole = Math.floor(centavos / 100);
  const cents = centavos % 100;

  return cents === 0 ? String(whole) : `${whole}.${String(cents).padStart(2, "0")}`;
}
