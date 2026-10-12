import { describe, expect, it } from "vitest";
import { aggregateRequestedQuantities, isLowStock } from "./inventoryUtils";

describe("inventory utilities", () => {
  it("combina linhas do mesmo produto antes de reservar stock", () => {
    expect(aggregateRequestedQuantities([{ externalId: "tee", quantity: 1 }, { externalId: "tee", quantity: 2 }, { externalId: "polo", quantity: 1 }])).toEqual([{ externalId: "tee", quantity: 3 }, { externalId: "polo", quantity: 1 }]);
  });

  it("identifica o nível de stock igual ou abaixo do limiar", () => {
    expect(isLowStock({ externalId: "tee", stock: 5, lowStockThreshold: 5 })).toBe(true);
    expect(isLowStock({ externalId: "tee", stock: 6, lowStockThreshold: 5 })).toBe(false);
  });
});
