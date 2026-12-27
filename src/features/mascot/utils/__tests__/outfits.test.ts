import { dressMascot } from "../../../../components/ui/dress-mascot";
import { OUTFITS } from "../../data/outfits";
import { getWornOutfits } from "../worn-outfits";

const idle = require("../../../../../assets/lottie/minto-idle.json");
const wave = require("../../../../../assets/lottie/minto-wave.json");

describe("Minto's outfits", () => {
  it("each find their place on the mascot", () => {
    const plain = JSON.stringify(idle);

    for (const outfit of OUTFITS) {
      const added = Object.entries(outfit.parts).filter(
        ([rig]) => rig !== "arm-wave",
      );
      const dressed = JSON.stringify(dressMascot(idle, [outfit]));

      expect(added.length).toBeGreaterThan(0);
      for (const [, groups] of added) {
        expect(dressed).toContain(JSON.stringify(groups[0]));
      }
    }
    // The original is left as it was.
    expect(JSON.stringify(idle)).toBe(plain);
  });

  it("dresses the waving arm where there is one", () => {
    const hoodie = OUTFITS.find((outfit) => outfit.id === "hoodie")!;

    expect(JSON.stringify(dressMascot(wave, [hoodie]))).toContain("hoodie-arm-wave");
  });

  it("lists the worn ones from the top down and drops unknown ids", () => {
    const worn = getWornOutfits({
      clothes: "hoodie",
      neck: "cape",
      feet: "rain-boots",
      head: "gone",
    });

    expect(worn.map((outfit) => outfit.id)).toEqual(["rain-boots", "cape", "hoodie"]);
  });
});
