import glyphs from "@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json";

import { categories } from "../schema";
import { createSqliteDatabase, sqlite } from "./sqlite-database";

(sqlite ? it : it.skip)("gives every default category a real Ionicons icon", () => {
  const rows = createSqliteDatabase().select().from(categories).all();

  expect(rows).toHaveLength(15);
  for (const { icon } of rows) {
    expect(glyphs).toHaveProperty([icon!]);
  }
});
