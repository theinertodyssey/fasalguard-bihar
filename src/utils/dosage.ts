import { CropCondition, PlotContext } from "../types";

export interface DosagePlan {
  sqFt: number;
  acres: number;
  decimals: number;
  waterNeededLiters: number;
  tanksNeeded: number;
  dosePerTank: number;
  totalDoseNeeded: number;
  doseUnit: "ml" | "g";
  estimatedCostRangeINR: [number, number];
}

export const SQFT_PER_ACRE = 43560;

export function plotToSqFt(plot: PlotContext): number {
  const size = Math.max(0.01, plot.landSize || 1);
  switch (plot.landUnit) {
    case "acre":
      return size * SQFT_PER_ACRE;
    case "decimal":
      return size * 435.6;
    case "katha":
      return size * (plot.kathaSqFt || 1361.25);
    case "bigha":
      return size * 20 * (plot.kathaSqFt || 1361.25);
  }
}

export function calculateDosagePlan(
  plot: PlotContext,
  condition: CropCondition
): DosagePlan {
  const sqFt = plotToSqFt(plot);
  const acres = sqFt / SQFT_PER_ACRE;
  const decimals = sqFt / 435.6;
  const tankSize = Math.max(5, plot.tankSizeLiters || 15);

  const waterNeededLiters = acres * condition.waterLitersPerAcre;
  const tanksNeeded = waterNeededLiters / tankSize;
  const dosePerTank =
    condition.dosePerAcreValue <= 0
      ? 0
      : (condition.dosePerAcreValue / condition.waterLitersPerAcre) * tankSize;
  const totalDoseNeeded =
    condition.dosePerAcreValue <= 0 ? 0 : acres * condition.dosePerAcreValue;

  const isZeroCost =
    condition.estimatedCostPerAcreINR[0] === 0 &&
    condition.estimatedCostPerAcreINR[1] === 0;
  const minCost = isZeroCost
    ? 0
    : Math.max(15, Math.round(acres * condition.estimatedCostPerAcreINR[0]));
  const maxCost = isZeroCost
    ? 0
    : Math.max(
        minCost + 15,
        Math.round(acres * condition.estimatedCostPerAcreINR[1])
      );

  return {
    sqFt,
    acres,
    decimals,
    waterNeededLiters,
    tanksNeeded,
    dosePerTank,
    totalDoseNeeded,
    doseUnit: condition.doseUnit,
    estimatedCostRangeINR: [minCost, maxCost],
  };
}

export function formatNum(val: number, decimals = 1): string {
  if (val >= 100) return Math.round(val).toString();
  return Number(val.toFixed(decimals)).toString();
}
