import type { FranchiseState, OwnerPromotion } from '../franchise';

export function ownerPromotionCost(promo: OwnerPromotion): number {
  switch (promo) {
    case 'bobblehead': return 50;
    case 'tshirt': return 75;
    case 'mittens': return 60;
    case 'alumni': return 90;
    case 'scarf': return 45;
    case 'hoodie': return 95;
    case 'hat': return 40;
    case 'beanie': return 35;
    case 'poster': return 25;
    case 'pennant': return 30;
    default: return 0;
  }
}

export function ownerPromotionOperatingExpense(promo: OwnerPromotion): number {
  switch (promo) {
    case 'bobblehead': return 3.5;
    case 'tshirt': return 4.5;
    case 'mittens': return 2.5;
    case 'alumni': return 5.0;
    case 'scarf': return 2.0;
    case 'hoodie': return 5.5;
    case 'hat': return 1.5;
    case 'beanie': return 1.5;
    case 'poster': return 1.0;
    case 'pennant': return 1.0;
    default: return 0;
  }
}

export function ownerPromotionImpact(promo: OwnerPromotion): number {
  switch (promo) {
    case 'bobblehead': return 8;
    case 'tshirt': return 12;
    case 'mittens': return 6;
    case 'alumni': return 10;
    case 'scarf': return 7;
    case 'hoodie': return 13;
    case 'hat': return 5;
    case 'beanie': return 4;
    case 'poster': return 3;
    case 'pennant': return 4;
    default: return 0;
  }
}

export function ownerPromotionLabel(promo: OwnerPromotion): string {
  switch (promo) {
    case 'bobblehead': return 'BOBBLE';
    case 'tshirt': return 'TEE';
    case 'mittens': return 'MITTENS';
    case 'alumni': return 'ALUMNI';
    case 'scarf': return 'SCARF';
    case 'hoodie': return 'HOODIE';
    case 'hat': return 'HAT';
    case 'beanie': return 'BEANIE';
    case 'poster': return 'POSTER';
    case 'pennant': return 'PENNANT';
    default: return 'NONE';
  }
}

export function ownerPromotionCode(promo: OwnerPromotion): string {
  switch (promo) {
    case 'bobblehead': return 'BOB';
    case 'tshirt': return 'TEE';
    case 'mittens': return 'MIT';
    case 'alumni': return 'ALM';
    case 'scarf': return 'SCA';
    case 'hoodie': return 'HOD';
    case 'hat': return 'HAT';
    case 'beanie': return 'BNE';
    case 'poster': return 'PST';
    case 'pennant': return 'PNT';
    default: return '---';
  }
}

function ownerCurrencyCents(value: number | null | undefined): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.round(numeric * 100) : 0;
}

export function roundOwnerCurrency(value: number | null | undefined): number {
  return ownerCurrencyCents(value) / 100;
}

export function addOwnerCurrency(
  current: number | null | undefined,
  delta: number | null | undefined,
): number {
  return (ownerCurrencyCents(current) + ownerCurrencyCents(delta)) / 100;
}

/** Mutate the selected franchise balance without reading or writing browser storage. */
export function awardFranchiseGridironCoinsInState(fr: FranchiseState, amount: number): number {
  const safeAmount = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
  if (safeAmount === 0) return 0;
  fr.gridironCoins = (fr.gridironCoins ?? 0) + safeAmount;
  return safeAmount;
}

export function spendFranchiseGridironCoinsInState(fr: FranchiseState, amount: number): boolean {
  const safeAmount = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
  if (safeAmount === 0 || (fr.gridironCoins ?? 0) < safeAmount) return false;
  fr.gridironCoins = (fr.gridironCoins ?? 0) - safeAmount;
  return true;
}

export function normalizeSharedGridironCoinsInState(fr: FranchiseState): number {
  const balance = Math.max(0, Math.round(fr.gridironCoins ?? 0));
  fr.gridironCoins = balance;
  return balance;
}