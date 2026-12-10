
import { EarningsCalculator } from "@/components/earnings-calculator";
import { ProvenanceTag } from "@/components/provenance-tag";

export default function Home() {
  return (
    <div className="flex-1 bg-paper text-ink">
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <header className="mb-8 max-w-3xl border-b border-line pb-6">
          <p className="text-sm text-muted">Finland edition</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            Wolt Earnings Reality
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base sm:leading-7">
            A calculator for hours, delivery fees, vehicle costs, and a simplified
            monthly estimate after the costs and the percentage you enter. It does
            not read a tax card, a Wolt statement, or an insurance invoice.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
            <span className="text-xs font-medium text-ink">Tag key</span>
            <ProvenanceTag kind="official" />
            <ProvenanceTag kind="assumption" />
            <ProvenanceTag kind="illustrative" />
          </div>
          <p className="mt-3 max-w-2xl text-xs leading-5 text-muted">
            Official figure/rule means a named primary source. User assumption
            is a starting value you can replace. Illustrative estimate is a
            placeholder, not a measured or official amount. Unverified regulatory
            labels are marked separately and need checking before you rely on them.
          </p>
          <p className="mt-3 text-xs leading-5 text-muted">
            Independent calculator. Not affiliated with Wolt or the Finnish Tax
            Administration. All figures are calculated in your browser.
          </p>
        </header>

        <section
          aria-labelledby="how-calculator-works"
          className="mb-6 border border-line bg-panel px-4 py-4 sm:px-5"
        >
          <h2
            id="how-calculator-works"
            className="text-base font-semibold tracking-tight"
          >
            How this calculator works
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Enter how many deliveries you expect to complete, how long you spend
            online, and your estimated costs. The calculator estimates your
            monthly earnings after those costs and estimated withholding.
          </p>
          <p className="mt-3 border border-line bg-paper px-3 py-2 text-xs leading-5 text-muted">
            <strong className="font-semibold text-ink">Important:</strong>{" "}
            Your delivery volume is an input. Changing your online hours alone
            does not automatically change the number of deliveries.
          </p>
        </section>

        <EarningsCalculator />

        <section
          aria-labelledby="methodology-heading"
          className="mt-8 border border-line bg-panel px-4 py-5 sm:px-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="methodology-heading"
              className="text-lg font-semibold tracking-tight"
            >
              Methodology &amp; official sources
            </h2>
            <span className="text-xs text-muted">
              Reviewed 9 December 2026
            </span>
          </div>

          <div className="mt-4 space-y-6 text-sm leading-6 text-muted">
            <div>
              <h3 className="font-semibold text-ink">
                2027: Wolt's published payment changes
              </h3>
              <p className="mt-2">
                Wolt's Finland Courier Learning Center states that from
                1 January 2027, payments to couriers will be treated as wage
                income for tax purposes. Wolt says it will withhold income tax
                from payouts using the courier's personal tax card and send
                the withheld amount to the Finnish Tax Administration.
              </p>
              <p className="mt-2">
                Wolt also states that its courier payments will no longer
                include VAT and that couriers will no longer invoice Wolt
                through an invoicing service for these payments.
              </p>
              <p className="mt-2">
                Wolt says statutory pension and unemployment insurance
                contributions will be deducted where applicable. Its published
                guidance also says that further details about these contributions
                are subject to additional guidance from the relevant authorities.
              </p>
              <p className="mt-2">
                The calculator therefore does not assume that one contribution
                rate applies to every courier. The contribution percentage is
                editable and should be treated as an assumption, not an official
                rate or an assessment of an individual's obligations.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-ink">
                How the estimate is calculated
              </h3>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>
                  Monthly shifts are estimated as days worked per week multiplied
                  by 4.33. This is a monthly planning convention, not a payroll rule.
                </li>
                <li>
                  Monthly gross is estimated from delivery fees and entered
                  tips or bonuses per shift, multiplied by estimated monthly shifts.
                </li>
                <li>
                  Active hours are estimated from deliveries and active minutes
                  per delivery, or from the optional manual override. Active hours
                  cannot exceed online hours per shift in the calculation.
                </li>
                <li>
                  Vehicle costs are estimated from kilometres and the entered
                  cost per kilometre. Preset vehicle rates are illustrative
                  operating-cost assumptions, not official reimbursements or
                  confirmed tax deductions.
                </li>
                <li>
                  In 2027 mode, the entered tax-card withholding percentage is
                  applied directly to estimated gross. The optional pension and
                  unemployment contribution percentage is calculated separately.
                </li>
                <li>
                  In 2026 mode, the entered tax percentage is a simplified
                  estimate applied directly to gross. The optional VAT treatment
                  switch only adjusts delivery fees when VAT is selected as
                  included; tips are left unchanged.
                </li>
                <li>
                  Entered invoicing fees, optional YEL amounts and other
                  expenses are subtracted only in the applicable 2026 settings.
                  These are user-entered estimates, not official calculations.
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-ink">
                Important limitations
              </h3>
              <p className="mt-2">
                This is a simplified cash-flow planning tool, not a Finnish
                income-tax calculator, official Wolt earnings statement,
                payroll calculation or insurance assessment. It does not
                determine personal tax rates, eligibility for benefits,
                contribution obligations, deductible expenses or individual
                employment status.
              </p>
              <p className="mt-2">
                Actual earnings and amounts paid can differ because of delivery
                offers, working conditions, personal tax-card details, applicable
                contributions and individual circumstances. Check your own
                information with Wolt and the relevant authorities.
              </p>
            </div>

            <div className="border-t border-line pt-4">
              <h3 className="font-semibold text-ink">
                Primary sources
              </h3>
              <ul className="mt-2 space-y-2">
                <li>
                  <a
                    href="https://explore.wolt.com/en/fin/couriers/learning-center/local-regulations-requirements"
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink underline underline-offset-2 hover:text-accent"
                  >
                    Wolt Finland — Local Regulations / Requirements
                  </a>
                  <span className="block text-xs">
                    Wolt's published information about the 2027 courier
                    payment and withholding changes.
                  </span>
                </li>
                <li>
                  <a
                    href="https://www.vero.fi/en/individuals/tax-cards-and-tax-returns/tax_card/tax-card-at-the-turn-of-the-year/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink underline underline-offset-2 hover:text-accent"
                  >
                    Finnish Tax Administration — Tax card at the turn of the year
                  </a>
                  <span className="block text-xs">
                    Official information about 2026 and 2027 tax cards,
                    including when the 2027 card takes effect.
                  </span>
                </li>
                <li>
                  <a
                    href="https://www.vero.fi/en/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink underline underline-offset-2 hover:text-accent"
                  >
                    Finnish Tax Administration (Vero)
                  </a>
                  <span className="block text-xs">
                    Official tax guidance and personal tax-card services.
                  </span>
                </li>
              </ul>
              <p className="mt-4 text-xs">
                Sources checked 9 December 2026. Rules and official guidance
                may change. Check the original sources for the latest information.
              </p>
            </div>
          </div>
        </section>
        <p className="mt-6 text-xs leading-5 text-muted">
          Independent project: Wolt Earnings Reality is independently created and
          is not affiliated with, endorsed by, or officially connected to Wolt.
        </p>
      </main>
    </div>
  );
}
