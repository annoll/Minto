import {
  calculateGoalBalance,
  calculateGoalStatus,
  canWithdraw,
} from "../goal-calculations";

describe("Goal calculations", () => {
  test("calculates balance from contributions and withdrawals", () => {
    expect(
      calculateGoalBalance([
        { type: "contribution", amount: 10000 },
        { type: "contribution", amount: 5000 },
        { type: "withdrawal", amount: 2000 },
      ]),
    ).toBe(13000);
  });

  test("marks a goal as completed when target is reached", () => {
    expect(calculateGoalStatus(10000, 10000, "active")).toBe("completed");
  });

  test("returns active when balance is below target", () => {
    expect(calculateGoalStatus(5000, 10000, "completed")).toBe("active");
  });

  test("preserves archived status", () => {
    expect(calculateGoalStatus(15000, 10000, "archived")).toBe("archived");
  });

  test("allows valid withdrawals", () => {
    expect(canWithdraw(5000, 2000)).toBe(true);
  });

  test("rejects withdrawals above available balance", () => {
    expect(canWithdraw(5000, 6000)).toBe(false);
  });

  test("rejects zero, negative, or invalid withdrawal amounts", () => {
    expect(canWithdraw(5000, 0)).toBe(false);
    expect(canWithdraw(5000, -100)).toBe(false);
    expect(canWithdraw(5000, 1.5)).toBe(false);
  });
});
