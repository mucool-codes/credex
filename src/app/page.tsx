import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-6">
      <h1 className="text-4xl font-bold tracking-tight">Find out how much you overspend on LLM APIs</h1>
      <p className="text-lg text-neutral-700">
        Meterline&apos;s free LLM Cost Optimizer. The calculator is coming soon.
      </p>
      <div>
        <Button size="lg" disabled>
          Start your audit
        </Button>
      </div>
    </main>
  );
}
