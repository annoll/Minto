/** The large wallet card, on the carousel and on its details. */
export const WALLET_CARD_HEIGHT = 164;

/** The selected card's width: the rest of the screen shows its neighbours. */
export function getWalletCardWidth(windowWidth: number) {
  return Math.round(windowWidth * 0.7);
}
