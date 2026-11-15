import { describe, expect, it } from "vitest";
import { canTransition } from "../../../../server/orderRules";
import { ORDER_STATUSES, ORDER_STATUS_LABEL, ORDER_STATUS_TRANSITIONS, STATUS_FILTERS } from "./types";

describe("estúdio / estados de encomenda", () => {
  it("mantém as transições da UI alinhadas com as regras do servidor", () => {
    for (const from of ORDER_STATUSES) {
      for (const to of ORDER_STATUSES) {
        expect(ORDER_STATUS_TRANSITIONS[from].includes(to)).toBe(canTransition(from, to));
      }
    }
  });

  it("tem rótulo e filtro para todos os estados", () => {
    for (const status of ORDER_STATUSES) {
      expect(ORDER_STATUS_LABEL[status]).toBeTruthy();
    }
    expect(STATUS_FILTERS.map((filter) => filter.value)).toEqual([null, ...ORDER_STATUSES]);
  });
});
