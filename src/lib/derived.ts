export function totalStock(sizes: { stock: number }[]): number {
  return sizes.reduce((sum, s) => sum + s.stock, 0);
}

export type PriceInput = { basePrice: number; discountPrice: number | null; flashPrice?: number | null };

/** The special-offer-day price takes priority over the regular discount while the campaign is running. */
function activeDiscountPrice(product: PriceInput, flashActive: boolean): number | null {
  if (flashActive && product.flashPrice != null && product.flashPrice < product.basePrice) {
    return product.flashPrice;
  }
  if (product.discountPrice != null && product.discountPrice < product.basePrice) {
    return product.discountPrice;
  }
  return null;
}

export function isOffer(product: PriceInput, flashActive = false): boolean {
  return activeDiscountPrice(product, flashActive) != null;
}

export function isFlashPrice(product: PriceInput, flashActive: boolean): boolean {
  return flashActive && product.flashPrice != null && product.flashPrice < product.basePrice;
}

export function discountPct(product: PriceInput, flashActive = false): number {
  const price = activeDiscountPrice(product, flashActive);
  if (price == null) return 0;
  return Math.round((1 - price / product.basePrice) * 100);
}

export function effectivePrice(product: PriceInput, flashActive = false): number {
  return activeDiscountPrice(product, flashActive) ?? product.basePrice;
}

export function isFlashSaleActive(settings: { flashSaleEnabled: boolean; flashSaleEndsAt: Date | null }): boolean {
  return settings.flashSaleEnabled && !!settings.flashSaleEndsAt && settings.flashSaleEndsAt.getTime() > Date.now();
}
