import { Calculator } from "@/components/calculator";
import { HeroSample } from "@/components/hero-sample";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { PARENT_NAME } from "@/lib/brand";
import { PROVIDERS } from "@/lib/pricing/registry";

const STEPS = [
  { n: "1", title: "Describe your usage", body: "Type it in plain English, fill in the form, or import a usage CSV. The form works with AI switched off." },
  { n: "2", title: "Check what we read", body: "Anything we had to guess is marked “Inferred”. Nothing is calculated until you have reviewed it." },
  { n: "3", title: "Get a line-by-line plan", body: "Cheaper models, caching, batch and routing, applied in a fixed order so no saving is counted twice." },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-14 lg:grid-cols-[1.15fr_0.85fr] lg:pb-24 lg:pt-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-sm font-medium text-muted-foreground shadow-sm">
              <span aria-hidden="true" className="size-2 rounded-full bg-bar-green" />
              Free · no sign-up · every number explained
            </p>
            <h1 className="mt-6 text-[2.6rem] font-bold leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:text-7xl">
              Find out how much of your LLM bill is <span className="text-signal">avoidable.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Describe your usage and get a line-by-line plan using cheaper models, prompt caching, batch and routing. Every number is explained. Built by {PARENT_NAME}.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#calculator" className="btn btn-primary h-12 px-7 text-base">
                Calculate my savings
              </a>
              <a href="#intake" className="btn btn-outline h-12 px-7 text-base">
                Describe it in plain English
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <li>{PROVIDERS.length} providers</li>
              <li>5 savings levers</li>
              <li>Prices from official pages</li>
              <li>No AI in the maths</li>
            </ul>
          </div>
          <div className="drift">
            <HeroSample />
          </div>
        </section>

        <section aria-labelledby="how-heading" className="mx-auto max-w-6xl px-6 pb-20">
          <h2 id="how-heading" className="reveal text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
            Three steps, about two minutes.
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="reveal card p-6">
                <span className="flex size-9 items-center justify-center rounded-full bg-signal text-sm font-bold text-white">{s.n}</span>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="calculator" aria-labelledby="calc-heading" className="mx-auto max-w-6xl scroll-mt-24 px-6">
          <div className="reveal mb-8">
            <p className="eyebrow">Your workload</p>
            <h2 id="calc-heading" className="mt-2 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
              Tell us what you run.
            </h2>
          </div>
          <Calculator />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
