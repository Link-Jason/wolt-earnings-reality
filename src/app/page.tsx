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
            Official figure/rule would mean a named primary source. No input is
            tagged that way. User assumption is a starting value you can replace.
            Illustrative estimate is a placeholder, not a measured or official
            amount. Unverified regulatory labels are marked separately and need
            checking before you rely on them.
          </p>
          <p className="mt-3 text-xs leading-5 text-muted">
            Independent calculator. Not affiliated with Wolt or the Finnish Tax
            Administration. All figures are calculated in your browser.
          </p>
        </header>

        <EarningsCalculator />

        <section
          aria-labelledby="methodology-heading"
          className="mt-8 border border-dashed border-line bg-panel px-4 py-5 sm:px-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="methodology-heading" className="text-lg font-semibold tracking-tight">
              Methodology & official sources
            </h2>
            <span className="text-xs text-muted">Placeholder</span>
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
            This section will list the written method and the primary sources
            behind any figure marked as an official rule. No official rate,
            insurance percentage, or legal requirement is cited here yet.
          </p>
          <p className="mt-3 text-sm text-ink">Sources: none added yet.</p>
        </section>
      </main>
    </div>
  );
}
