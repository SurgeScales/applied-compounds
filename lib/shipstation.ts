/**
 * ShipStation hand-off — not connected yet. Approving an order in /admin/live-orders already
 * calls this, so the integration point exists; it becomes a real API call once ShipStation
 * credentials are configured. Until then it's a deliberate no-op, never a silent failure.
 */
export function isShipStationConnected(): boolean {
  return false;
}

export async function sendOrderToShipStation(_orderNumber: string): Promise<void> {
  // Intentionally empty — see isShipStationConnected above.
}
