/**
 * Private B2B Franchisee pricing helper.
 * Used ONLY inside the Franchisee Partner Panel, Admin Catalog Manager, and Developer Master Catalog.
 * Never import this inside consumer-facing storefront components.
 */
export function getFranchisePrice(item: { price: number; franchisePrice?: number }): number {
  if (typeof item.franchisePrice === 'number' && Number.isFinite(item.franchisePrice) && item.franchisePrice > 0) {
    return Math.round(item.franchisePrice);
  }
  return Math.max(10, Math.round((item.price * 0.48) / 10) * 10);
}

export function getPartnerMargin(retailPrice: number, franchisePrice: number): {
  marginAmount: number;
  discountPercent: number;
} {
  const marginAmount = Math.max(0, Math.round(retailPrice - franchisePrice));
  const discountPercent = retailPrice > 0 ? Math.round((marginAmount / retailPrice) * 100) : 0;
  return { marginAmount, discountPercent };
}
