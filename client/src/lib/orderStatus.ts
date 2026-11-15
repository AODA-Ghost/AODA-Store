export type OrderStatusKey = "pending" | "confirmed" | "in-transit" | "delivered" | "cancelled" | "default";

const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "A confirmar",
  confirmed: "Confirmada",
  shipped: "Em trânsito",
  delivered: "Entregue",
  cancelled: "Cancelada",
};

const ORDER_STATUS_TONE: Record<string, OrderStatusKey> = {
  pending: "pending",
  confirmed: "default",
  shipped: "in-transit",
  delivered: "delivered",
  cancelled: "default",
};

export function getOrderStatusLabel(status?: string): string {
  if (!status) return "A confirmar";
  return ORDER_STATUS_LABEL[status] ?? "A confirmar";
}

export function getOrderStatusTone(status?: string): OrderStatusKey {
  if (!status) return "pending";
  return ORDER_STATUS_TONE[status] ?? "default";
}
