import type { Order, OrderStatus } from "../drizzle/schema";

export type MaybeUser = { id?: string | null; role?: string | null } | null;

export const ORDER_STATUSES: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export const PROOF_UPLOAD_STATUSES: OrderStatus[] = ["pending", "confirmed"];

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isAdminUser(user: MaybeUser): boolean {
  return user?.role === "admin";
}

export function isOrderOwner(order: Pick<Order, "userId">, userId: string | null | undefined): boolean {
  return Boolean(order.userId && order.userId === userId);
}

export function canAccessOrder(
  order: Pick<Order, "userId" | "customerEmail">,
  user: MaybeUser,
  email?: string,
): boolean {
  if (isAdminUser(user)) return true;
  if (order.userId) return order.userId === user?.id;
  return Boolean(email && email.toLowerCase() === order.customerEmail.toLowerCase());
}

export function canUploadProof(order: Pick<Order, "userId" | "customerEmail" | "status">, user: MaybeUser, email?: string): boolean {
  if (!PROOF_UPLOAD_STATUSES.includes(order.status)) return false;
  return canAccessOrder(order, user, email);
}

export function canViewProof(order: Pick<Order, "userId" | "customerEmail">, user: MaybeUser, email?: string): boolean {
  return canAccessOrder(order, user, email);
}