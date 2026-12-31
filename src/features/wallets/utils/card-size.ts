/** The large wallet card on the carousel. */
export const WALLET_CARD_HEIGHT = 164;

/** The card on the details is smaller, to leave room for what is under it. */
export const DETAILS_CARD_HEIGHT = 148;

export function getDetailsCardWidth(windowWidth: number) {
  return Math.round(windowWidth * 0.8);
}

/** The selected card's width: the rest of the screen shows its neighbours. */
export function getWalletCardWidth(windowWidth: number) {
  return Math.round(windowWidth * 0.7);
}
