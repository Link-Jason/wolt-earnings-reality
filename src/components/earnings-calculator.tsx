
"use client";

import { useState } from "react";
import { NumberField } from "@/components/number-field";
import { ProvenanceTag } from "@/components/provenance-tag";
import {
  VEHICLE_RATES,
  WEEKS_PER_MONTH,
  calculate,
  formatEuro,
  formatPercent,
  formatQuantity,
  formatRate,
  initialDraft,
  inputsFromDraft,
  toNonNegative,
  vehiclePresetForCost,
  type Draft,
  type Result,
  type VatTreatment,
  type VehiclePreset,
} from "@/lib/earnings";

const PRESET_OPTIONS: { id: VehiclePreset; label: string; detail: string }[] = [
  { id: "bicycle", label: "Bicycle", detail: "€0.04/km" },
  { id: "ebike", label: "Electric bicycle / scooter", detail: "€0.10/km" },
  { id: "car", label: "Car", detail: "€0.30/km" },
  { id: "custom", label: "Custom", detail: "Type a cost per km" },
];

const SLICE_COLOR = {
  amount: "#0f3d4c",
  tax: "#a8843d",
  vehicle: "#5e7c86",
  other: "#b7a48a",
} as const;

export function EarningsCalculator() {
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [incomeGoal, setIncomeGoal] = useState("1500");

  const result = calculate(inputsFromDraft(draft));

  // Compare the current work pattern with a 12-hour online day.
  // All other inputs are kept unchanged.
  const twelveHourResult = calculate(
    inputsFromDraft({
      ...draft,
      hoursOnlinePerDay: "12",
    }),
  );

  const preset = vehiclePresetForCost(draft.costPerKm);

  function patch(partial: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  function setCost(costPerKm: string) {
    patch({ costPerKm });
  }

  function selectPreset(next: VehiclePreset) {
    if (next === "custom") {
      document.getElementById("cost-per-km")?.focus();
      return;
    }
    setCost(VEHICLE_RATES[next].toFixed(2));
  }

  const optionalInUse =
    draft.regime === "2027"
      ? toNonNegative(draft.pensionUnemploymentPercent) > 0 ||
        toNonNegative(draft.otherMonthlyExpenses) > 0 ||
        toNonNegative(draft.withholdingPercent) !== 20
      : toNonNegative(draft.invoicingFeePercent) > 0 ||
        draft.yelEnabled ||
        toNonNegative(draft.otherMonthlyExpenses) > 0 ||
        toNonNegative(draft.taxRatePercent) !== 20;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:gap-8">
      <form
        className="min-w-0 space-y-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <fieldset className="border border-line bg-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <legend className="text-base font-semibold tracking-tight text-ink">
              Calculation mode
            </legend>
            <span className="inline-flex items-center rounded-sm border border-dashed border-muted/50 px-1.5 py-0.5 text-[11px] leading-4 text-muted">
              Requires verification
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted">
            These options choose which inputs the estimate uses. They are not a
            checked statement of Finnish law or of a courier contract.
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <ModeOption
              name="regime"
              value="2027"
              checked={draft.regime === "2027"}
              title="2027 rules"
              detail="Wage-income arrangement"
              onSelect={() => patch({ regime: "2027" })}
            />
            <ModeOption
              name="regime"
              value="2026"
              checked={draft.regime === "2026"}
              title="2026 rules"
              detail="Business / invoicing arrangement"
              onSelect={() => patch({ regime: "2026" })}
            />
          </div>
        </fieldset>

        <section className="border border-line bg-panel p-4 sm:p-5">
          <h2 className="text-base font-semibold tracking-tight">
            Working hours and deliveries
          </h2>
          <div className="mt-4 grid gap-4">
            <NumberField
              id="hours-online"
              label="Hours online per day"
              value={draft.hoursOnlinePerDay}
              onChange={(hoursOnlinePerDay) => patch({ hoursOnlinePerDay })}
              tag="assumption"
              suffix="h"
            />
            <NumberField
              id="days-per-week"
              label="Days per week"
              value={draft.daysPerWeek}
              onChange={(daysPerWeek) => patch({ daysPerWeek })}
              tag="assumption"
              suffix="days"
              max={7}
              warning={
                result.daysClamped
                  ? "The estimate counts 7 days per week."
                  : undefined
              }
            />
            <NumberField
              id="deliveries"
              label="Deliveries per shift"
              value={draft.deliveriesPerShift}
              onChange={(deliveriesPerShift) => patch({ deliveriesPerShift })}
              tag="assumption"
              suffix="deliveries"
            />

            <div className="border-l-2 border-line pl-3">
              <p className="text-xs leading-5 text-muted">
                Implied delivery rate
              </p>
              <p className="mt-1 font-mono text-lg tabular-nums text-ink">
                {result.hoursOnlinePerShift > 0
                  ? `${formatQuantity(
                      result.deliveriesPerShift / result.hoursOnlinePerShift,
                    )} deliveries per online hour`
                  : "Enter online hours to see the rate"}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">
                Based on your entered deliveries and online hours. This is an
                assumption, not a forecast of actual delivery demand.
              </p>
            </div>

            <NumberField
              id="active-minutes"
              label="Average active minutes per delivery"
              value={draft.activeMinutesPerDelivery}
              onChange={(activeMinutesPerDelivery) =>
                patch({ activeMinutesPerDelivery })
              }
              tag="illustrative"
              suffix="min"
              hint={
                draft.overrideActiveHours
                  ? "Ignored while active hours are overridden."
                  : `Calculated active hours: ${formatQuantity(result.activeHoursFromMinutes)} h per shift (deliveries × minutes ÷ 60).`
              }
            />
            <Switch
              label="Override active hours manually"
              checked={draft.overrideActiveHours}
              onChange={(overrideActiveHours) => patch({ overrideActiveHours })}
            />
            {draft.overrideActiveHours ? (
              <div className="border-l-2 border-line pl-4">
                <NumberField
                  id="active-hours"
                  label="Active hours per shift"
                  value={draft.activeHoursPerShift}
                  onChange={(activeHoursPerShift) =>
                    patch({ activeHoursPerShift })
                  }
                  tag="assumption"
                  suffix="h"
                />
              </div>
            ) : null}
          </div>
        </section>

        <section className="border border-line bg-panel p-4 sm:p-5">
          <h2 className="text-base font-semibold tracking-tight">Earnings</h2>
          <div className="mt-4 grid gap-4">
            <NumberField
              id="delivery-fee"
              label="Average delivery fee"
              value={draft.averageDeliveryFee}
              onChange={(averageDeliveryFee) => patch({ averageDeliveryFee })}
              tag="illustrative"
              prefix="€"
              money
            />
            <NumberField
              id="tips"
              label="Tips / bonuses per shift"
              value={draft.tipsPerShift}
              onChange={(tipsPerShift) => patch({ tipsPerShift })}
              tag="illustrative"
              prefix="€"
              money
            />
            {draft.regime === "2026" ? (
              <div>
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-medium" id="vat-label">
                    VAT treatment of the delivery fee
                  </p>
                  <ProvenanceTag kind="assumption" />
                </div>
                <div
                  role="radiogroup"
                  aria-labelledby="vat-label"
                  className="grid gap-2 sm:grid-cols-2"
                >
                  <ModeOption
                    name="vat"
                    value="excluded"
                    checked={draft.vatTreatment === "excluded"}
                    title="Excludes VAT"
                    detail="Count the fee as entered"
                    onSelect={() => patch({ vatTreatment: "excluded" })}
                  />
                  <ModeOption
                    name="vat"
                    value="included"
                    checked={draft.vatTreatment === "included"}
                    title="Includes 25.5% VAT"
                    detail="Divide the fee by 1.255"
                    onSelect={() =>
                      patch({ vatTreatment: "included" satisfies VatTreatment })
                    }
                  />
                </div>
                <p className="mt-1.5 text-xs leading-5 text-muted">
                  Tips are left unchanged. This switch is not a ruling on whether
                  courier fees include VAT.
                </p>
              </div>
            ) : null}
          </div>
        </section>

        <section className="border border-line bg-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold tracking-tight">
              Vehicle costs
            </h2>
            <ProvenanceTag kind="illustrative" />
          </div>
          <p className="mt-2 text-sm leading-6 text-muted">
            The preset rates are illustrative operating-cost assumptions, not an
            official reimbursement or deduction.
          </p>
          <div
            role="radiogroup"
            aria-label="Vehicle preset"
            className="mt-4 grid gap-2 sm:grid-cols-2"
          >
            {PRESET_OPTIONS.map((option) => (
              <ModeOption
                key={option.id}
                name="vehicle"
                value={option.id}
                checked={preset === option.id}
                title={option.label}
                detail={option.detail}
                onSelect={() => selectPreset(option.id)}
              />
            ))}
          </div>
          <div className="mt-4 grid gap-4">
            <NumberField
              id="km-per-delivery"
              label="Average km per delivery"
              value={draft.kmPerDelivery}
              onChange={(kmPerDelivery) => patch({ kmPerDelivery })}
              tag="assumption"
              suffix="km"
            />
            <NumberField
              id="cost-per-km"
              label="Cost per km"
              value={draft.costPerKm}
              onChange={setCost}
              tag="illustrative"
              prefix="€"
              money
              hint="Picking a preset replaces this amount. Editing it selects Custom when it no longer matches a preset. Treated as a cash cost, not as a confirmed tax deduction."
            />
          </div>
        </section>

        <details className="disclosure border border-line bg-panel">
          <summary className="flex min-h-12 cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 sm:px-5">
            <span className="text-base font-semibold tracking-tight">
              <span aria-hidden className="when-closed mr-2 text-muted">
                ▸
              </span>
              <span aria-hidden className="when-open mr-2 text-muted">
                ▾
              </span>
              More detailed settings (optional)
            </span>
            <span className="shrink-0 text-right text-xs text-muted">
              {draft.regime === "2027" ? "Withholding" : "Tax rate"}{" "}
              {formatPercent(result.taxPercentUsed)}
              {optionalInUse ? " · other entries on" : ""}
            </span>
          </summary>
          <div className="grid gap-4 border-t border-line px-4 pt-4 pb-5 sm:px-5">
            <p className="text-sm leading-6 text-muted">
              No rate below is an official figure. Each percentage is applied to
              monthly gross, and expenses are not treated as confirmed deductions.
            </p>
            {draft.regime === "2027" ? (
              <>
                <NumberField
                  id="withholding"
                  label="Estimated tax-card withholding"
                  value={draft.withholdingPercent}
                  onChange={(withholdingPercent) => patch({ withholdingPercent })}
                  tag="assumption"
                  suffix="%"
                  max={100}
                  hint="Applied to monthly gross. This is not a lookup of a tax card."
                  warning={
                    result.taxPercentClamped
                      ? "The estimate uses 100%."
                      : undefined
                  }
                />
                <NumberField
                  id="pension"
                  label="Statutory pension & unemployment insurance"
                  value={draft.pensionUnemploymentPercent}
                  onChange={(pensionUnemploymentPercent) =>
                    patch({ pensionUnemploymentPercent })
                  }
                  tag="assumption"
                  suffix="%"
                  max={100}
                  hint="Applied to monthly gross. Zero means no contribution is subtracted. This is not an official employee or employer rate."
                  warning={
                    result.pensionPercentClamped
                      ? "The estimate uses 100%."
                      : undefined
                  }
                />
              </>
            ) : (
              <>
                <NumberField
                  id="tax-rate"
                  label="Estimated tax rate"
                  value={draft.taxRatePercent}
                  onChange={(taxRatePercent) => patch({ taxRatePercent })}
                  tag="assumption"
                  suffix="%"
                  max={100}
                  hint="Applied to monthly gross. This does not model brackets, deductions, or advance tax."
                  warning={
                    result.taxPercentClamped
                      ? "The estimate uses 100%."
                      : undefined
                  }
                />
                <NumberField
                  id="invoicing-fee"
                  label="Invoicing service fee"
                  value={draft.invoicingFeePercent}
                  onChange={(invoicingFeePercent) => patch({ invoicingFeePercent })}
                  tag="assumption"
                  suffix="%"
                  max={100}
                  hint="Applied to monthly gross. This is not a quote from an invoicing service."
                  warning={
                    result.invoicingPercentClamped
                      ? "The estimate uses 100%."
                      : undefined
                  }
                />
                <div className="grid gap-3 border border-line bg-paper p-3">
                  <Switch
                    label="Include an optional YEL pension estimate"
                    checked={draft.yelEnabled}
                    onChange={(yelEnabled) => patch({ yelEnabled })}
                  />
                  <NumberField
                    id="yel"
                    label="YEL pension estimate"
                    value={draft.yelPerMonth}
                    onChange={(yelPerMonth) => patch({ yelPerMonth })}
                    tag="assumption"
                    prefix="€"
                    suffix="/ month"
                    money
                    disabled={!draft.yelEnabled}
                    hint="Subtracted as a monthly amount only while the switch is on. Not a calculated statutory payment."
                  />
                </div>
              </>
            )}
            <NumberField
              id="other-expenses"
              label="Other monthly expenses"
              value={draft.otherMonthlyExpenses}
              onChange={(otherMonthlyExpenses) => patch({ otherMonthlyExpenses })}
              tag="assumption"
              prefix="€"
              money
              hint="Subtracted as a monthly cash amount."
            />
          </div>
        </details>
      </form>

      <div className="min-w-0 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
        <Results
          result={result}
          twelveHourResult={twelveHourResult}
          incomeGoal={incomeGoal}
          onIncomeGoalChange={setIncomeGoal}
        />
      </div>
    </div>
  );
}

function ModeOption({
  name,
  value,
  checked,
  title,
  detail,
  onSelect,
}: {
  name: string;
  value: string;
  checked: boolean;
  title: string;
  detail: string;
  onSelect: () => void;
}) {
  return (
    <label
      className={`block min-h-14 cursor-pointer border px-3 py-2.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${
        checked ? "border-accent bg-accent-soft" : "border-line bg-white"
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className="sr-only"
      />
      <span className="block text-sm font-medium text-ink">{title}</span>
      <span className="mt-0.5 block text-xs leading-5 text-muted">{detail}</span>
    </label>
  );
}

function Switch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 w-full items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span
        aria-hidden
        className={`relative h-6 w-11 shrink-0 rounded-full ${
          checked ? "bg-accent" : "bg-[#cfc8bb]"
        }`}
      >
        <span
          className={`absolute top-0.5 size-5 rounded-full bg-white ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </span>
      <span className="text-sm text-ink">{label}</span>
    </button>
  );
}

function Results({
  result,
  twelveHourResult,
  incomeGoal,
  onIncomeGoalChange,
}: {
  result: Result;
  twelveHourResult: Result;
  incomeGoal: string;
  onIncomeGoalChange: (value: string) => void;
}) {
  const taxLabel =
    result.regime === "2027" ? "Estimated tax withholding" : "Estimated tax";
  const afterLabel =
    result.regime === "2027"
      ? "After entered costs and estimated withholding."
      : "After entered costs and the estimated tax rate.";

  const incomeGoalAmount = toNonNegative(incomeGoal);

  // Monthly YEL and other entered expenses stay fixed in the goal estimate.
  const fixedMonthlyExpenses =
    result.monthlyYel + result.monthlyOtherExpenses;

  // These amounts vary with gross earnings and delivery volume.
  const variableMonthlyRemainder =
    result.monthlyGross -
    result.monthlyVehicle -
    result.monthlyTax -
    result.monthlyPension -
    result.monthlyInvoicing;

  const variablePerOnlineHour =
    result.monthlyOnlineHours > 0
      ? variableMonthlyRemainder / result.monthlyOnlineHours
      : 0;

  const canEstimateGoal =
    variablePerOnlineHour > 0 && result.shiftsPerMonth > 0;

  const requiredOnlineHours = canEstimateGoal
    ? (incomeGoalAmount + fixedMonthlyExpenses) / variablePerOnlineHour
    : 0;

  const deliveriesPerOnlineHour =
    result.monthlyOnlineHours > 0
      ? result.monthlyDeliveries / result.monthlyOnlineHours
      : 0;

  const requiredDeliveries = requiredOnlineHours * deliveriesPerOnlineHour;

  const requiredHoursPerDay =
    result.shiftsPerMonth > 0
      ? requiredOnlineHours / result.shiftsPerMonth
      : 0;

  return (
    <section
      className="border border-line bg-panel"
      aria-labelledby="results-heading"
    >
      <div className="border-b border-line border-t-[3px] border-t-accent px-4 py-4 sm:px-5">
        <h2
          id="results-heading"
          className="text-base font-semibold tracking-tight"
        >
          Results
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Calculated in the browser from the inputs. Nothing is fetched from Wolt
          or a tax authority.
        </p>
      </div>

      <dl className="grid grid-cols-1 border-b border-line sm:grid-cols-2">
        <Metric
          label="Gross / online hour"
          value={formatRate(result.grossPerOnlineHour, "")}
          testId="gross-online"
        />
        <Metric
          label="Gross / active hour"
          value={formatRate(result.grossPerActiveHour, "")}
          testId="gross-active"
        />
        <Metric
          label="After vehicle costs / online hour"
          value={formatRate(result.afterVehiclePerOnlineHour, "")}
          testId="after-vehicle"
        />
        <Metric
          label="Monthly gross"
          value={formatEuro(result.monthlyGross)}
          testId="monthly-gross"
        />
      </dl>

<p className="border-b border-line px-4 py-3 text-xs leading-5 text-muted sm:px-5">
  Active hours count only time spent completing deliveries. Online hours
  also include waiting between orders. Gross per online hour shows what
  your time online earns on average.
</p>

<div className="px-4 py-4 sm:px-5">
        <p className="text-xs leading-5 text-muted">
          Per shift: {formatQuantity(result.hoursOnlinePerShift)} h online,{" "}
          {formatQuantity(result.activeHoursPerShift)} h active. Month:{" "}
          {formatQuantity(result.daysPerWeekUsed)} days ×{" "}
          {formatQuantity(WEEKS_PER_MONTH)} weeks ={" "}
          {formatQuantity(result.shiftsPerMonth)} shifts.
        </p>
        {result.hoursOnlinePerShift <= 0 ? (
          <p className="mt-2 text-xs leading-5 text-muted">
            Online hours per day are 0, so hourly rates depending on online
            hours are €0.00. Monthly gross still counts the fees and tips
            entered.
          </p>
        ) : null}
        {result.activeHoursPerShift <= 0 && result.hoursOnlinePerShift > 0 ? (
          <p className="mt-2 text-xs leading-5 text-muted">
            Effective active hours are 0, so gross per active hour is €0.00.
          </p>
        ) : null}
        {result.activeHoursClamped ? (
          <p className="mt-2 text-xs leading-5 text-muted">
            Active hours per shift ({formatQuantity(result.rawActiveHoursPerShift)}{" "}
            h) were capped to {formatQuantity(result.hoursOnlinePerShift)} h to
            match hours online per day.
          </p>
        ) : null}
        {result.vatApplied ? (
          <p className="mt-2 text-xs leading-5 text-muted">
            25.5% is removed from delivery fees before gross is counted (
            {formatEuro(result.vatRemovedPerShift)} per shift). Tips are unchanged.
          </p>
        ) : null}
      </div>

      <div className="border-t border-line px-4 py-5 sm:px-5">
        <h3 className="text-sm font-medium text-ink">
          Estimated amount after entered costs and estimated withholding
        </h3>
        <p
          className={`mt-2 font-mono text-3xl leading-none tabular-nums sm:text-4xl ${
            result.monthlyEstimated < -0.005 ? "text-shortfall" : "text-ink"
          }`}
          data-testid="estimated-monthly"
        >
          {formatEuro(result.monthlyEstimated)}
        </p>
        <p className="mt-2 text-sm text-muted">
          per month
          <span className="px-2 text-line" aria-hidden>
            /
          </span>
          <span
            className="font-mono text-base text-ink tabular-nums"
            data-testid="estimated-hourly"
          >
            {`${formatEuro(result.estimatedPerOnlineHour)} / online hour`}
          </span>
        </p>
        <p className="mt-3 text-sm leading-6 text-ink">{afterLabel}</p>
        {(result.monthlyYel > 0 || result.monthlyOtherExpenses > 0) &&
        result.monthlyOnlineHours > 0 ? (
          <p className="mt-2 text-xs leading-5 text-muted">
            YEL and other monthly amounts are spread across the month&apos;s
            online hours in the per-hour figure.
          </p>
        ) : null}
        <p className="mt-4 border-l-2 border-line pl-3 text-sm leading-6 text-muted">
          This is a simplified cash-flow estimate. Your actual tax treatment,
          deductible expenses and statutory contributions may differ.
        </p>
      </div>

      {result.shortfall > 0.005 ? (
        <div
          className="mx-4 mb-5 border border-[#e4c8c4] bg-shortfall-bg px-4 py-3 sm:mx-5"
          data-testid="shortfall"
        >
          <h3 className="text-sm font-semibold text-shortfall">Shortfall</h3>
          <p className="mt-1 text-sm leading-6 text-ink">
            Entered costs and{" "}
            {result.regime === "2027"
              ? "estimated withholding"
              : "estimated tax"}{" "}
            exceed monthly gross by{" "}
            <span className="font-mono tabular-nums">
              {formatEuro(result.shortfall)}
            </span>
            .
          </p>
        </div>
      ) : null}

      <StackedChart result={result} taxLabel={taxLabel} />

      <CalculationBreakdown result={result} taxLabel={taxLabel} />

      {/* Waiting-time reality check */}
      <div className="border-t border-line px-4 py-5 sm:px-5">
        <h3 className="text-sm font-semibold text-ink">
          Waiting-time reality check
        </h3>
        <p className="mt-1 text-xs leading-5 text-muted">
          What happens to your estimated hourly amount if the same delivery
          volume takes 12 hours online instead of your current daily hours?
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="border border-line bg-white p-3">
            <p className="text-xs leading-5 text-muted">Your current day</p>
            <p className="mt-1 font-mono text-lg tabular-nums text-ink">
              {formatEuro(result.estimatedPerOnlineHour)}
            </p>
            <p className="text-xs text-muted">
              {formatQuantity(result.hoursOnlinePerShift)} h online
            </p>
          </div>

          <div className="border border-line bg-white p-3">
            <p className="text-xs leading-5 text-muted">12-hour day</p>
            <p className="mt-1 font-mono text-lg tabular-nums text-ink">
              {formatEuro(twelveHourResult.estimatedPerOnlineHour)}
            </p>
            <p className="text-xs text-muted">12 h online</p>
          </div>
        </div>

        <p className="mt-3 text-xs leading-5 text-muted">
          Both scenarios keep deliveries, fees, tips, vehicle costs and
          deductions per shift unchanged. The monthly estimated amount is
          therefore unchanged; the difference is how many online hours are
          spent earning it. This is an illustration, not a forecast of
          delivery demand.
        </p>
      </div>

      {/* Monthly income goal */}
      <div className="border-t border-line px-4 py-5 sm:px-5">
        <h3 className="text-sm font-semibold text-ink">
          How much would you need to work?
        </h3>
        <p className="mt-1 text-xs leading-5 text-muted">
          Set a monthly target for the estimated amount remaining after
          entered costs and deductions.
        </p>

        <div className="mt-4">
          <NumberField
            id="monthly-income-goal"
            label="Monthly income goal"
            value={incomeGoal}
            onChange={onIncomeGoalChange}
            tag="assumption"
            prefix="€"
            money
          />
        </div>

        {canEstimateGoal ? (
          <div className="mt-4 space-y-3">
            <div className="border border-line bg-white p-3">
              <p className="text-xs text-muted">
                Estimated online hours needed per month
              </p>
              <p className="mt-1 font-mono text-2xl tabular-nums text-ink">
                {formatQuantity(requiredOnlineHours)} h
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="border border-line bg-white p-3">
                <p className="text-xs leading-5 text-muted">
                  Average online hours per working day
                </p>
                <p className="mt-1 font-mono text-lg tabular-nums text-ink">
                  {formatQuantity(requiredHoursPerDay)} h
                </p>
              </div>

              <div className="border border-line bg-white p-3">
                <p className="text-xs leading-5 text-muted">
                  Estimated deliveries per month
                </p>
                <p className="mt-1 font-mono text-lg tabular-nums text-ink">
                  {formatQuantity(requiredDeliveries, 0)}
                </p>
              </div>
            </div>

            <p className="text-xs leading-5 text-muted">
              This estimate uses your current delivery rate and estimated
              variable earnings per online hour. Entered monthly YEL and
              other monthly expenses stay fixed. It assumes your current
              average earnings and delivery rate continue as you work more.
              Actual demand, waiting time and earnings may differ.
            </p>
          </div>
        ) : (
          <p className="mt-3 border-l-2 border-line pl-3 text-xs leading-5 text-muted">
            A reliable hours estimate is not available with the current
            inputs. Enter positive online hours and earnings remaining
            after variable costs and deductions to calculate a goal.
          </p>
        )}
      </div>
    </section>
  );
}

function CalculationBreakdown({
  result,
  taxLabel,
}: {
  result: Result;
  taxLabel: string;
}) {
  return (
    <details className="disclosure border-t border-line">
      <summary className="cursor-pointer px-4 py-4 text-sm font-medium sm:px-5">
        <span aria-hidden className="when-closed mr-2 text-muted">
          ▸
        </span>
        <span aria-hidden className="when-open mr-2 text-muted">
          ▾
        </span>
        How was this calculated?
      </summary>
      <div className="space-y-3 border-t border-line px-4 py-4 text-xs leading-5 text-muted sm:px-5">
        <div>
          <p className="font-medium text-ink">1. Monthly shifts &amp; hours</p>
          <p className="font-mono tabular-nums">
            Shifts: {formatQuantity(result.daysPerWeekUsed)} days ×{" "}
            {formatQuantity(WEEKS_PER_MONTH)} weeks ={" "}
            {formatQuantity(result.shiftsPerMonth)} shifts
          </p>
          <p className="font-mono tabular-nums">
            Online hours: {formatQuantity(result.hoursOnlinePerShift)} h ×{" "}
            {formatQuantity(result.shiftsPerMonth)} shifts ={" "}
            {formatQuantity(result.monthlyOnlineHours)} h/month
          </p>
          <p className="font-mono tabular-nums">
            Active hours/shift:{" "}
            {result.overrideActiveHours
              ? `manual override (${formatQuantity(result.rawActiveHoursPerShift)} h)`
              : `${formatQuantity(result.deliveriesPerShift)} deliveries × ${formatQuantity(result.activeMinutesPerDelivery)} min ÷ 60 = ${formatQuantity(result.activeHoursFromMinutes)} h`}
            {result.activeHoursClamped
              ? ` → capped to ${formatQuantity(result.activeHoursPerShift)} h (online hours/day)`
              : ` → ${formatQuantity(result.activeHoursPerShift)} h`}
          </p>
          <p className="font-mono tabular-nums">
            Active hours/month: {formatQuantity(result.activeHoursPerShift)} h ×{" "}
            {formatQuantity(result.shiftsPerMonth)} shifts ={" "}
            {formatQuantity(result.monthlyActiveHours)} h/month
          </p>
        </div>

        <div>
          <p className="font-medium text-ink">
            2. Deliveries, kilometres &amp; monthly gross
          </p>
          <p className="font-mono tabular-nums">
            Deliveries: {formatQuantity(result.deliveriesPerShift)} ×{" "}
            {formatQuantity(result.shiftsPerMonth)} shifts ={" "}
            {formatQuantity(result.monthlyDeliveries)}/month; Distance:{" "}
            {formatQuantity(result.monthlyDeliveries)} ×{" "}
            {formatQuantity(result.kmPerDelivery)} km ={" "}
            {formatQuantity(result.monthlyKilometres)} km/month
          </p>
          <p className="font-mono tabular-nums">
            Delivery fees/shift: {formatQuantity(result.deliveriesPerShift)} ×{" "}
            {formatEuro(result.averageDeliveryFee)} ={" "}
            {formatEuro(result.feeEnteredPerShift)}
            {result.vatApplied
              ? ` ÷ 1.255 = ${formatEuro(result.feeCountedPerShift)} (25.5% VAT removed: ${formatEuro(result.vatRemovedPerShift)}/shift)`
              : ` → ${formatEuro(result.feeCountedPerShift)}`}
          </p>
          <p className="font-mono tabular-nums">
            Shift gross: {formatEuro(result.feeCountedPerShift)} fees +{" "}
            {formatEuro(result.tipsPerShift)} tips ={" "}
            {formatEuro(result.grossPerShift)}
          </p>
          <p className="font-mono tabular-nums">
            Monthly gross: {formatEuro(result.grossPerShift)} ×{" "}
            {formatQuantity(result.shiftsPerMonth)} shifts ={" "}
            {formatEuro(result.monthlyGross)}
          </p>
        </div>

        <div>
          <p className="font-medium text-ink">
            3. Costs, deductions &amp; estimated withholding
          </p>
          <p className="font-mono tabular-nums">
            Vehicle costs: {formatQuantity(result.monthlyKilometres)} km ×{" "}
            {formatEuro(result.costPerKm)} = {formatEuro(result.monthlyVehicle)}
          </p>
          {result.regime === "2027" ? (
            <p className="font-mono tabular-nums">
              Pension &amp; unemployment insurance:{" "}
              {formatEuro(result.monthlyGross)} ×{" "}
              {formatPercent(result.pensionPercentUsed)} ={" "}
              {formatEuro(result.monthlyPension)}
            </p>
          ) : (
            <>
              <p className="font-mono tabular-nums">
                Invoicing service fee: {formatEuro(result.monthlyGross)} ×{" "}
                {formatPercent(result.invoicingPercentUsed)} ={" "}
                {formatEuro(result.monthlyInvoicing)}
              </p>
              <p className="font-mono tabular-nums">
                YEL pension estimate:{" "}
                {result.yelEnabled
                  ? `${formatEuro(result.monthlyYel)} (enabled)`
                  : `${formatEuro(0)} (off)`}
              </p>
            </>
          )}
          <p className="font-mono tabular-nums">
            Other monthly expenses: {formatEuro(result.monthlyOtherExpenses)}
          </p>
          <p className="font-mono tabular-nums">
            {taxLabel}: {formatEuro(result.monthlyGross)} ×{" "}
            {formatPercent(result.taxPercentUsed)} ={" "}
            {formatEuro(result.monthlyTax)}
          </p>
        </div>

        <div>
          <p className="font-medium text-ink">4. Estimated amount &amp; rates</p>
          <p className="font-mono tabular-nums">
            Estimated monthly: {formatEuro(result.monthlyGross)} −{" "}
            {formatEuro(result.monthlyVehicle)} −{" "}
            {formatEuro(result.monthlyTax)} −{" "}
            {formatEuro(result.monthlyOtherBucket)} ={" "}
            {formatEuro(result.monthlyEstimated)}
          </p>
          {result.shortfall > 0.005 ? (
            <p className="font-mono tabular-nums text-shortfall">
              Shortfall: {formatEuro(result.shortfall)} (costs and withholding
              exceed monthly gross)
            </p>
          ) : null}
          <p className="font-mono tabular-nums">
            Gross/online h: {formatEuro(result.grossPerOnlineHour)} ·
            Gross/active h: {formatEuro(result.grossPerActiveHour)} · After
            vehicle/online h: {formatEuro(result.afterVehiclePerOnlineHour)} ·
            Estimated/online h: {formatEuro(result.estimatedPerOnlineHour)}
          </p>
        </div>
      </div>
    </details>
  );
}

function Metric({
  label,
  value,
  testId,
}: {
  label: string;
  value: string;
  testId: string;
}) {
  return (
    <div className="border-b border-line px-4 py-3 last:border-b-0 sm:px-5 sm:odd:border-r sm:[&:nth-last-child(-n+2)]:border-b-0">
      <dt className="text-xs leading-5 text-muted">{label}</dt>
      <dd
        className="mt-1 font-mono text-lg tabular-nums text-ink"
        data-testid={testId}
      >
        {value}
      </dd>
    </div>
  );
}

function StackedChart({
  result,
  taxLabel,
}: {
  result: Result;
  taxLabel: string;
}) {
  const estimatedSlice = Math.max(0, result.monthlyEstimated);
  const parts = [
    {
      key: "amount",
      label: "Estimated amount",
      amount: result.monthlyEstimated,
      slice: estimatedSlice,
      color: SLICE_COLOR.amount,
    },
    {
      key: "tax",
      label: `${taxLabel} · ${formatPercent(result.taxPercentUsed)} of gross`,
      amount: result.monthlyTax,
      slice: result.monthlyTax,
      color: SLICE_COLOR.tax,
    },
    {
      key: "vehicle",
      label: "Vehicle costs",
      amount: result.monthlyVehicle,
      slice: result.monthlyVehicle,
      color: SLICE_COLOR.vehicle,
    },
    {
      key: "other",
      label: "Other entered deductions / costs",
      amount: result.monthlyOtherBucket,
      slice: result.monthlyOtherBucket,
      color: SLICE_COLOR.other,
    },
  ];
  const barTotal = parts.reduce((sum, part) => sum + Math.max(0, part.slice), 0);
  const visible = parts.filter((part) => part.slice > 0.005);
  const shortfall = result.shortfall > 0.005;

  const aria = [
    shortfall
      ? "Stacked chart of entered costs and withholding, which exceed monthly gross."
      : "Stacked chart of monthly gross.",
    ...parts.map((part) => `${part.label}: ${formatEuro(part.amount)}`),
  ].join(" ");

  const otherLines = [
    result.regime === "2027" && result.monthlyPension > 0.005
      ? `Statutory pension & unemployment insurance ${formatEuro(result.monthlyPension)}`
      : null,
    result.regime === "2026" && result.monthlyInvoicing > 0.005
      ? `Invoicing service fee ${formatEuro(result.monthlyInvoicing)}`
      : null,
    result.regime === "2026" && result.monthlyYel > 0.005
      ? `YEL pension estimate ${formatEuro(result.monthlyYel)}`
      : null,
    result.monthlyOtherExpenses > 0.005
      ? `Other monthly expenses ${formatEuro(result.monthlyOtherExpenses)}`
      : null,
  ].filter((line): line is string => line !== null);

  return (
    <div className="border-t border-line px-4 py-5 sm:px-5" data-testid="chart">
      <h3 className="text-sm font-medium text-ink">Monthly gross, split</h3>
      <p className="mt-1 text-xs leading-5 text-muted">
        {barTotal <= 0.005
          ? "Monthly gross and the entered costs are both zero."
          : shortfall
            ? "The bar shows entered costs and withholding, which add up to more than monthly gross. The estimated amount is below zero, so it is not drawn."
            : "Shares of monthly gross. The percentage is applied to monthly gross and is not reduced by expenses."}
      </p>
      <div className="mt-4" role="img" aria-label={aria}>
        <div
          aria-hidden
          className="flex h-4 overflow-hidden rounded-sm bg-line"
        >
          {visible.map((part, index) => (
            <div
              key={part.key}
              style={{
                background: part.color,
                width:
                  index === visible.length - 1
                    ? undefined
                    : `${(part.slice / barTotal) * 100}%`,
                flex: index === visible.length - 1 ? "1 1 auto" : undefined,
              }}
            />
          ))}
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {parts.map((part) => {
          const share =
            part.key === "amount" && part.amount < -0.005
              ? null
              : barTotal > 0.005
                ? (Math.max(0, part.slice) / barTotal) * 100
                : null;
          return (
            <li
              key={part.key}
              className="flex items-start justify-between gap-3 text-sm"
            >
              <span className="flex min-w-0 items-start gap-2">
                <span
                  aria-hidden
                  className="mt-1 size-2.5 shrink-0"
                  style={{ background: part.color }}
                />
                <span className="leading-5 text-ink">{part.label}</span>
              </span>
              <span className="shrink-0 text-right font-mono text-sm tabular-nums text-ink">
                {formatEuro(part.amount)}
                {share !== null ? (
                  <span className="mt-0.5 block text-xs text-muted">
                    {formatQuantity(share, 1)}%
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
      {otherLines.length > 0 ? (
        <ul className="mt-3 space-y-1 border-t border-line pt-3 text-xs leading-5 text-muted">
          {otherLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
