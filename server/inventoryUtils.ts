export type RequestedInventoryLine = { externalId: string; quantity: number };
export type InventoryLevel = { externalId: string; stock: number; lowStockThreshold: number };

export function aggregateRequestedQuantities(lines: RequestedInventoryLine[]) {
  const totals = new Map<string, number>();
  for (const line of lines) totals.set(line.externalId, (totals.get(line.externalId) || 0) + line.quantity);
  return Array.from(totals, ([externalId, quantity]) => ({ externalId, quantity }));
}

export function isLowStock(item: InventoryLevel) {
  return item.stock <= item.lowStockThreshold;
}
