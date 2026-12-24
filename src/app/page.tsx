import { Calculator } from "@/components/calculator";
import { PARENT_NAME, PRODUCT_NAME, TAGLINE } from "@/lib/brand";

export default function Home() {
  return (
    <>
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-lg font-bold">{PRODUCT_NAME}</span>
          <span className="text-sm text-neutral-700">by {PARENT_NAME}</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <section className="mb-10 max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{TAGLINE}</h1>
          <p className="mt-4 text-lg text-neutral-700">
            Describe your LLM usage, and get a line-by-line plan to cut the bill: cheaper models, caching, batch and routing. Free, no sign-up, and every number is
            explained.
          </p>
        </section>
        <Calculator />
      </main>
      <footer className="border-t border-neutral-200 py-6 text-center text-sm text-neutral-600">
        {PRODUCT_NAME} is a free tool by {PARENT_NAME}. Prices are list prices from provider pages and may change.
      </footer>
    </>
  );
}
