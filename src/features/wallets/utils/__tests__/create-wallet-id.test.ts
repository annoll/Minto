import { createWalletId } from "../create-wallet-id";

describe("createWalletId", () => {
  it("returns a non-empty prefixed id", () => {
    expect(createWalletId()).toMatch(/^wal_[a-z0-9]+$/);
  });

  it("returns different ids on each call", () => {
    const ids = new Set(Array.from({ length: 200 }, () => createWalletId()));

    expect(ids.size).toBe(200);
  });
});
