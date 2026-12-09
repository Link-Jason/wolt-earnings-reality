/**
 * Cash-flow arithmetic for the Finland earnings calculator.
 *
 * Every euro amount is derived from the inputs on the page.
 * Tax, insurance, VAT treatment, and vehicle rates are not looked up
 * from an authority. Percentages are applied as entered (capped at 100
 * for rate fields). Monthly totals use 4.33 weeks per month as a calendar
 * convention, not a payroll rule.
 */

export const WEEKS_PER_MONTH = 4.33;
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
  overrideActiveHours: boolean;
  activeMinutesPerDelivery: number;
  averageDeliveryFee: number;
  daysPerWeekUsed: number;
  daysClamped: boolean;
  taxPercentUsed: number;
  taxPercentClamped: boolean;
  pensionPercentUsed: number;
  pensionPercentClamped: boolean;
  invoicingPercentUsed: number;
  invoicingPercentClamped: boolean;
  yelEnabled: boolean;
  hoursOnlinePerShift: number;
  rawActiveHoursPerShift: number;
  activeHoursPerShift: number;
  activeHoursFromMinutes: number;
  activeHoursClamped: boolean;
  deliveriesPerShift: number;
  kmPerDelivery: number;
  costPerKm: number;
  shiftsPerMonth: number;
  monthlyOnlineHours: number;
  monthlyActiveHours: number;
  monthlyDeliveries: number;
  monthlyKilometres: number;
  feeEnteredPerShift: number;
  feeCountedPerShift: number;
  vatRemovedPerShift: number;
  vatApplied: boolean;
  tipsPerShift: number;
  grossPerShift: number;
  vehiclePerShift: number;
  grossPerOnlineHour: number;
  grossPerActiveHour: number;
  afterVehiclePerOnlineHour: number;
  monthlyGross: number;
  monthlyVehicle: number;
  monthlyTax: number;
  monthlyPension: number;
  monthlyInvoicing: number;
  monthlyYel: number;
  monthlyOtherExpenses: number;
  monthlyOtherBucket: number;
  monthlyEstimated: number;
  estimatedPerOnlineHour: number;
  shortfall: number;
};

function safeNonNegativeNumber(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function acceptDecimal(raw: string): string | null {
  const cleaned = raw.replace(/€/g, "").replace(/\s/g, "");
  if (cleaned === "" || /^\d*([.,]\d*)?$/.test(cleaned)) return cleaned;
  return null;
}

export function toNonNegative(raw: string): number {
  const cleaned = raw
    .replace(/€/g, "")
    .replace(/\s/g, "")
    .trim()
    .replace(",", ".");
  if (cleaned === "" || cleaned === ".") return 0;
  const value = Number(cleaned);
  return safeNonNegativeNumber(value);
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
  const entries = Object.entries(VEHICLE_RATES) as [
    keyof typeof VEHICLE_RATES,
    number,
  ][];
  for (const [preset, rate] of entries) {
    if (Math.abs(value - rate) < 1e-9) return preset;
  }
  return "custom";
}

function clampPercent(value: number): { used: number; clamped: boolean } {
  const safe = safeNonNegativeNumber(value);
  if (safe > 100) return { used: 100, clamped: true };
  return { used: safe, clamped: false };
}

function safeDivide(numerator: number, denominator: number): number {
  if (
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator) ||
    denominator <= 0
  ) {
    return 0;
  }
  const result = numerator / denominator;
  return Number.isFinite(result) ? result : 0;
}

export function calculate(input: Inputs): Result {
  const daysPerWeekInput = safeNonNegativeNumber(input.daysPerWeek);
  const daysClamped = daysPerWeekInput > 7;
  const daysPerWeekUsed = Math.min(7, daysPerWeekInput);

  const hoursOnlinePerShift = safeNonNegativeNumber(input.hoursOnlinePerDay);
  const deliveriesPerShift = safeNonNegativeNumber(input.deliveriesPerShift);
  const activeMinutesPerDelivery = safeNonNegativeNumber(
    input.activeMinutesPerDelivery,
  );
  const manualActiveHours = safeNonNegativeNumber(input.activeHoursPerShift);
  const averageDeliveryFee = safeNonNegativeNumber(input.averageDeliveryFee);
  const tipsPerShift = safeNonNegativeNumber(input.tipsPerShift);
  const kmPerDelivery = safeNonNegativeNumber(input.kmPerDelivery);
  const costPerKm = safeNonNegativeNumber(input.costPerKm);

  const activeHoursFromMinutes =
    (deliveriesPerShift * activeMinutesPerDelivery) / 60;
  const rawActiveHoursPerShift = input.overrideActiveHours
    ? manualActiveHours
    : activeHoursFromMinutes;
  const activeHoursClamped = rawActiveHoursPerShift > hoursOnlinePerShift;
  const activeHoursPerShift = Math.max(
    0,
    Math.min(rawActiveHoursPerShift, hoursOnlinePerShift),
  );

  // VAT extraction in 2026 mode applies only to delivery fees, never tips.
  const feeEnteredPerShift = deliveriesPerShift * averageDeliveryFee;
  const vatApplied = input.regime === "2026" && input.vatTreatment === "included";
  const feeCountedPerShift = vatApplied
    ? feeEnteredPerShift / (1 + VAT_RATE)
    : feeEnteredPerShift;
  const vatRemovedPerShift = Math.max(0, feeEnteredPerShift - feeCountedPerShift);
  const grossPerShift = feeCountedPerShift + tipsPerShift;
  const vehiclePerShift = deliveriesPerShift * kmPerDelivery * costPerKm;

  const shiftsPerMonth = daysPerWeekUsed * WEEKS_PER_MONTH;
  const monthlyGross = grossPerShift * shiftsPerMonth;
  const monthlyVehicle = vehiclePerShift * shiftsPerMonth;
  const monthlyOnlineHours = hoursOnlinePerShift * shiftsPerMonth;
  const monthlyActiveHours = activeHoursPerShift * shiftsPerMonth;
  const monthlyDeliveries = deliveriesPerShift * shiftsPerMonth;
  const monthlyKilometres = monthlyDeliveries * kmPerDelivery;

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
    input.regime === "2026" && input.yelEnabled
      ? safeNonNegativeNumber(input.yelPerMonth)
      : 0;
  const monthlyOtherExpenses = safeNonNegativeNumber(input.otherMonthlyExpenses);
  const monthlyOtherBucket =
    monthlyPension + monthlyInvoicing + monthlyYel + monthlyOtherExpenses;

  const monthlyEstimated =
    monthlyGross -
    monthlyVehicle -
    monthlyTax -
    monthlyPension -
    monthlyInvoicing -
    monthlyYel -
    monthlyOtherExpenses;
  const shortfall = monthlyEstimated < 0 ? Math.abs(monthlyEstimated) : 0;

  return {
    regime: input.regime,
    overrideActiveHours: input.overrideActiveHours,
    activeMinutesPerDelivery,
    averageDeliveryFee,
    daysPerWeekUsed,
    daysClamped,
    taxPercentUsed: tax.used,
    taxPercentClamped: tax.clamped,
    pensionPercentUsed: pension.used,
    pensionPercentClamped: pension.clamped,
    invoicingPercentUsed: invoicing.used,
    invoicingPercentClamped: invoicing.clamped,
    yelEnabled: input.yelEnabled,
    hoursOnlinePerShift,
    rawActiveHoursPerShift,
    activeHoursPerShift,
    activeHoursFromMinutes,
    activeHoursClamped,
    deliveriesPerShift,
    kmPerDelivery,
    costPerKm,
    shiftsPerMonth,
    monthlyOnlineHours,
    monthlyActiveHours,
    monthlyDeliveries,
    monthlyKilometres,
    feeEnteredPerShift,
    feeCountedPerShift,
    vatRemovedPerShift,
    vatApplied,
    tipsPerShift,
    grossPerShift,
    vehiclePerShift,
    grossPerOnlineHour: safeDivide(grossPerShift, hoursOnlinePerShift),
    grossPerActiveHour: safeDivide(grossPerShift, activeHoursPerShift),
    afterVehiclePerOnlineHour: safeDivide(
      grossPerShift - vehiclePerShift,
      hoursOnlinePerShift,
    ),
    monthlyGross,
    monthlyVehicle,
    monthlyTax,
    monthlyPension,
    monthlyInvoicing,
    monthlyYel,
    monthlyOtherExpenses,
    monthlyOtherBucket,
    monthlyEstimated,
    estimatedPerOnlineHour: safeDivide(monthlyEstimated, monthlyOnlineHours),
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
  if (!Number.isFinite(value)) return "€0.00";
  const negative = value < -0.005;
  const [intPart, decPart] = Math.abs(value).toFixed(2).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "−" : ""}€${grouped}.${decPart}`;
}

export function formatQuantity(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "0";
  const negative = value < 0 && Math.abs(value) >= 10 ** -(digits + 1);
  const [intPart, decPart] = Math.abs(value).toFixed(digits).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const body = digits > 0 ? `${grouped}.${decPart}` : grouped;
  return `${negative ? "−" : ""}${body}`;
}

export function formatPercent(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const rounded = Math.round(safe * 100) / 100;
  const body = formatQuantity(rounded, 2)
    .replace(/\.00$/, "")
    .replace(/(\.\d)0$/, "$1");
  return `${body}%`;
}

export function formatRate(value: number, suffix: string): string {
  if (!Number.isFinite(value)) return `${formatEuro(0)}${suffix}`;
  return `${formatEuro(value)}${suffix}`;
}