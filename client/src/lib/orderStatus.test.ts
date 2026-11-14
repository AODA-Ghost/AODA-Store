import { describe, expect, it } from "vitest";
import { getOrderStatusLabel, getOrderStatusTone } from "./orderStatus";

describe("status da encomenda", () => {
  it("mapa os estados de forma clara para o cliente", () => {
    expect(getOrderStatusLabel("pending")).toBe("A confirmar");
    expect(getOrderStatusLabel("confirmed")).toBe("Confirmada");
    expect(getOrderStatusLabel("shipped")).toBe("Em trânsito");
    expect(getOrderStatusLabel("delivered")).toBe("Entregue");
    expect(getOrderStatusLabel("cancelled")).toBe("Cancelada");
  });

  it("atribui uma variante visual consistente ao estado", () => {
    expect(getOrderStatusTone("pending")).toBe("pending");
    expect(getOrderStatusTone("shipped")).toBe("in-transit");
    expect(getOrderStatusTone("delivered")).toBe("delivered");
    expect(getOrderStatusTone("unknown")).toBe("default");
  });
});
