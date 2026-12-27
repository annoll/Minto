import { nextMood, reactionToEntry, reactionToTransfer } from "../reactions";

const expense = (amount: number) =>
  reactionToEntry({ type: "expense", amount, categoryId: "cat_food" });
const income = (categoryId: string) =>
  reactionToEntry({ type: "income", amount: 100, categoryId });

describe("mascot reactions", () => {
  it("is sad only above 2,000 pesos", () => {
    expect(expense(200_000).mood).toBe("excited");
    expect(expense(200_001).mood).toBe("sad");
  });

  it("is sad over budget, however small the expense", () => {
    const entry = { type: "expense" as const, amount: 100, categoryId: "cat_food" };

    expect(reactionToEntry({ ...entry, overBudget: true }).mood).toBe("sad");
  });

  it("celebrates salary and is excited by other income", () => {
    expect(income("cat_salary")).toEqual({ mood: "celebrate", cheers: true });
    expect(income("cat_bonus")).toEqual({ mood: "excited", cheers: true });
  });

  it("celebrates a card paid off and likes saving", () => {
    const card = { type: "credit", balance: -5000 };

    expect(reactionToTransfer(5000, card)?.mood).toBe("celebrate");
    expect(reactionToTransfer(4999, card)).toBeNull();
    expect(reactionToTransfer(1, { type: "savings", balance: 0 })?.mood).toBe("excited");
    expect(reactionToTransfer(1, { type: "ewallet", balance: 0 })).toBeNull();
  });

  it("stays sad until good news", () => {
    expect(nextMood("sad", expense(100))).toBe("sad");
    expect(nextMood("sad", income("cat_bonus"))).toBe("excited");
    expect(nextMood("celebrate", expense(300_000))).toBe("sad");
    expect(nextMood("idle", expense(100))).toBe("excited");
  });
});
