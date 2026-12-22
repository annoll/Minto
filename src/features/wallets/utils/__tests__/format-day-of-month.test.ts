import { formatDayOfMonth } from "../format-day-of-month";

describe("formatDayOfMonth", () => {
  it.each([
    [1, "1st"],
    [2, "2nd"],
    [3, "3rd"],
    [4, "4th"],
    [10, "10th"],
    [11, "11th"],
    [12, "12th"],
    [13, "13th"],
    [15, "15th"],
    [21, "21st"],
    [22, "22nd"],
    [23, "23rd"],
    [30, "30th"],
    [31, "31st"],
  ])("formats %i as %s", (day, expected) => {
    expect(formatDayOfMonth(day)).toBe(expected);
  });
});
