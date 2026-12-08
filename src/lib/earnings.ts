/**
 * Cash-flow arithmetic for the Finland earnings calculator.
 *
 * Every euro amount is derived from the inputs on the page.
 * Tax, insurance, VAT treatment, and vehicle rates are not looked up
 * from an authority. Percentages are applied exactly as entered
 * (capped at 100 for the rates). Monthly totals use 52/12 weeks,
 * a calendar convention, not a payroll rule.
 */

export const WEEKS_PER_MONTH = 52 / 12;
export const VAT_RATE = 0.255;

export const VEHICLE_RATES = {
  bicycle: 0.04,
  ebike: 0.1,
  car: 0.3,
} as const;

export type Regime = "2027" | "2026";
export type VehiclePreset = keyof typeof VEHICLE_RATES | "custom";
export type VatTreatment = "excluded" | "included";
export type Provenance = "official" | "assumption" | "illustrative";

export type Draft = {
  regime: Regime;
  hoursOnlinePerDay: string;
  daysPerWeek: string;
  deliveriesPerShift: string;
  activeMinutesPerDelivery: string;
  overrideActiveHours: boolean;
  activeHoursPerShift: string;
  averageDeliveryFee: string;
  tipsPerShift: string;
  vatTreatment: VatTreatment;
  kmPerDelivery: string;
  costPerKm: string;
  withholdingPercent: string;
  taxRatePercent: string;
  pensionUnemploymentPercent: string;
  invoicingFeePercent: string;
  yelEnabled: boolean;
  yelPerMonth: string;
  otherMonthlyExpenses: string;
};

export const initialDraft: Draft = {
  regime: "2027",
  hoursOnlinePerDay: "8",
  daysPerWeek: "5",
  deliveriesPerShift: "12",
  activeMinutesPerDelivery: "20",
  overrideActiveHours: false,
  activeHoursPerShift: "4",
  averageDeliveryFee: "5.00",
  tipsPerShift: "3.00",
  vatTreatment: "excluded",
  kmPerDelivery: "4",
  costPerKm: "0.10",
  withholdingPercent: "20",
  taxRatePercent: "20",
  pensionUnemploymentPercent: "0",
  invoicingFeePercent: "0",
  yelEnabled: false,
  yelPerMonth: "0",
  otherMonthlyExpenses: "0",
};

export type Inputs = {
  regime: Regime;
  hoursOnlinePerDay: number;
  daysPerWeek: number;
  deliveriesPerShift: number;
  activeMinutesPerDelivery: number;
  overrideActiveHours: boolean;
  activeHoursPerShift: number;
  averageDeliveryFee: number;
  tipsPerShift: number;
  vatTreatment: VatTreatment;
  kmPerDelivery: number;
  costPerKm: number;
  withholdingPercent: number;
  taxRatePercent: number;
  pensionUnemploymentPercent: number;
  invoicingFeePercent: number;
  yelEnabled: boolean;
  yelPerMonth: number;
  otherMonthlyExpenses: number;
};

export type Result = {
  regime: Regime;
  daysPerWeekUsed: number;
  daysClamped: boolean;
  taxPercentUsed: number;
  taxPercentClamped: boolean;
  pensionPercentUsed: number;
  pensionPercentClamped: boolean;
  invoicingPercentUsed: number;
  invoicingPercentClamped: boolean;
  hoursOnlinePerShift: number;
  activeHoursPerShift: number;
  activeHoursFromMinutes: number;
  deliveriesPerShift: number;
  kmPerDelivery: number;
  costPerKm: number;
  shiftsPerMonth: number;
  monthlyOnlineHours: number;
  monthlyActiveHours: number;
  feeEnteredPerShift: number;
  feeCountedPerShift: number;
  vatRemovedPerShift: number;
  vatApplied: boolean;
  tipsPerShift: number;
  grossPerShift: number;
  vehiclePerShift: number;
  grossPerOnlineHour: number | null;
  grossPerActiveHour: number | null;
  afterVehiclePerOnlineHour: number | null;
  monthlyGross: number;
  monthlyVehicle: number;
  monthlyTax: number;
  monthlyPension: number;
  monthlyInvoicing: number;
  monthlyYel: number;
  monthlyOtherExpenses: number;
  monthlyOtherBucket: number;
  monthlyEstimated: number;
  estimatedPerOnlineHour: number | null;
  shortfall: number;
};

export function acceptDecimal(raw: string): string | null {
  const cleaned = raw.replace(/€/g, "").replace(/\s/g, "");
  if (cleaned === "" || /^\d*([.,]\d*)?$/.test(cleaned)) return cleaned;
  return null;
}

export function toNonNegative(raw: string): number {
  const cleaned = raw.replace(/€/g, "").replace(/\s/g, "").trim().replace(",", ".");
  if (cleaned === "" || cleaned === ".") return 0;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function normalizeDecimal(
  raw: string,
  fractionDigits: number | null,
  max?: number,
): string {
  let value = toNonNegative(raw);
  if (max !== undefined) value = Math.min(max, value);
  if (fractionDigits === null) {
    const printed = String(value);
    if (!/[eE]/.test(printed)) return printed;
    return value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  }
  return value.toFixed(fractionDigits);
}

export function vehiclePresetForCost(costPerKm: string): VehiclePreset {
  const value = toNonNegative(costPerKm);
  const entries = Object.entries(VEHICLE_RATES) as [keyof typeof VEHICLE_RATES, number][];
  for (const [preset, rate] of entries) {
    if (Math.abs(value - rate) < 1e-9) return preset;
  }
  return "custom";
}

function clampPercent(value: number): { used: number; clamped: boolean } {
  if (value > 100) return { used: 100, clamped: true };
  return { used: value, clamped: false };
}

export function calculate(input: Inputs): Result {
  const daysClamped = input.daysPerWeek > 7;
  const daysPerWeekUsed = Math.min(7, input.daysPerWeek);
  const hoursOnlinePerShift = input.hoursOnlinePerDay;
  const deliveriesPerShift = input.deliveriesPerShift;
  const activeHoursFromMinutes =
    (deliveriesPerShift * input.activeMinutesPerDelivery) / 60;
  const activeHoursPerShift = input.overrideActiveHours
    ? input.activeHoursPerShift
    : activeHoursFromMinutes;

  const feeEnteredPerShift = deliveriesPerShift * input.averageDeliveryFee;
  const vatApplied = input.regime === "2026" && input.vatTreatment === "included";
  const feeCountedPerShift = vatApplied
    ? feeEnteredPerShift / (1 + VAT_RATE)
    : feeEnteredPerShift;
  const vatRemovedPerShift = feeEnteredPerShift - feeCountedPerShift;
  const grossPerShift = feeCountedPerShift + input.tipsPerShift;
  const vehiclePerShift =
    deliveriesPerShift * input.kmPerDelivery * input.costPerKm;

  const shiftsPerMonth = daysPerWeekUsed * WEEKS_PER_MONTH;
  const monthlyGross = grossPerShift * shiftsPerMonth;
  const monthlyVehicle = vehiclePerShift * shiftsPerMonth;
  const monthlyOnlineHours = hoursOnlinePerShift * shiftsPerMonth;
  const monthlyActiveHours = activeHoursPerShift * shiftsPerMonth;

  const taxSource =
    input.regime === "2027" ? input.withholdingPercent : input.taxRatePercent;
  const tax = clampPercent(taxSource);
  const pension =
    input.regime === "2027"
      ? clampPercent(input.pensionUnemploymentPercent)
      : { used: 0, clamped: false };
  const invoicing =
    input.regime === "2026"
      ? clampPercent(input.invoicingFeePercent)
      : { used: 0, clamped: false };

  const monthlyTax = monthlyGross * (tax.used / 100);
  const monthlyPension = monthlyGross * (pension.used / 100);
  const monthlyInvoicing = monthlyGross * (invoicing.used / 100);
  const monthlyYel =
    input.regime === "2026" && input.yelEnabled ? input.yelPerMonth : 0;
  const monthlyOtherExpenses = input.otherMonthlyExpenses;
  const monthlyOtherBucket =
    monthlyPension + monthlyInvoicing + monthlyYel + monthlyOtherExpenses;
  const monthlyEstimated =
    monthlyGross - monthlyVehicle - monthlyTax - monthlyOtherBucket;
  const shortfall = monthlyEstimated < 0 ? -monthlyEstimated : 0;

  return {
    regime: input.regime,
    daysPerWeekUsed,
    daysClamped,
    taxPercentUsed: tax.used,
    taxPercentClamped: tax.clamped,
    pensionPercentUsed: pension.used,
    pensionPercentClamped: pension.clamped,
    invoicingPercentUsed: invoicing.used,
    invoicingPercentClamped: invoicing.clamped,
    hoursOnlinePerShift,
    activeHoursPerShift,
    activeHoursFromMinutes,
    deliveriesPerShift,
    kmPerDelivery: input.kmPerDelivery,
    costPerKm: input.costPerKm,
    shiftsPerMonth,
    monthlyOnlineHours,
    monthlyActiveHours,
    feeEnteredPerShift,
    feeCountedPerShift,
    vatRemovedPerShift,
    vatApplied,
    tipsPerShift: input.tipsPerShift,
    grossPerShift,
    vehiclePerShift,
    grossPerOnlineHour:
      hoursOnlinePerShift > 0 ? grossPerShift / hoursOnlinePerShift : null,
    grossPerActiveHour:
      activeHoursPerShift > 0 ? grossPerShift / activeHoursPerShift : null,
    afterVehiclePerOnlineHour:
      hoursOnlinePerShift > 0
        ? (grossPerShift - vehiclePerShift) / hoursOnlinePerShift
        : null,
    monthlyGross,
    monthlyVehicle,
    monthlyTax,
    monthlyPension,
    monthlyInvoicing,
    monthlyYel,
    monthlyOtherExpenses,
    monthlyOtherBucket,
    monthlyEstimated,
    estimatedPerOnlineHour:
      monthlyOnlineHours > 0 ? monthlyEstimated / monthlyOnlineHours : null,
    shortfall,
  };
}

export function inputsFromDraft(draft: Draft): Inputs {
  return {
    regime: draft.regime,
    hoursOnlinePerDay: toNonNegative(draft.hoursOnlinePerDay),
    daysPerWeek: toNonNegative(draft.daysPerWeek),
    deliveriesPerShift: toNonNegative(draft.deliveriesPerShift),
    activeMinutesPerDelivery: toNonNegative(draft.activeMinutesPerDelivery),
    overrideActiveHours: draft.overrideActiveHours,
    activeHoursPerShift: toNonNegative(draft.activeHoursPerShift),
    averageDeliveryFee: toNonNegative(draft.averageDeliveryFee),
    tipsPerShift: toNonNegative(draft.tipsPerShift),
    vatTreatment: draft.vatTreatment,
    kmPerDelivery: toNonNegative(draft.kmPerDelivery),
    costPerKm: toNonNegative(draft.costPerKm),
    withholdingPercent: toNonNegative(draft.withholdingPercent),
    taxRatePercent: toNonNegative(draft.taxRatePercent),
    pensionUnemploymentPercent: toNonNegative(draft.pensionUnemploymentPercent),
    invoicingFeePercent: toNonNegative(draft.invoicingFeePercent),
    yelEnabled: draft.yelEnabled,
    yelPerMonth: toNonNegative(draft.yelPerMonth),
    otherMonthlyExpenses: toNonNegative(draft.otherMonthlyExpenses),
  };
}

export function formatEuro(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const negative = value < -0.005;
  const [intPart, decPart] = Math.abs(value).toFixed(2).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "−" : ""}€${grouped}.${decPart}`;
}

export function formatQuantity(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "—";
  const negative = value < 0 && Math.abs(value) >= 10 ** -(digits + 1);
  const [intPart, decPart] = Math.abs(value).toFixed(digits).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const body = digits > 0 ? `${grouped}.${decPart}` : grouped;
  return `${negative ? "−" : ""}${body}`;
}

export function formatPercent(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const body = formatQuantity(rounded, 2)
    .replace(/\.00$/, "")
    .replace(/(\.\d)0$/, "$1");
  return `${body}%`;
}

export function formatRate(value: number | null, suffix: string): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${formatEuro(value)}${suffix}`;
}
