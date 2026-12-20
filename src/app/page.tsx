import { Check } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand";
import { LegalFooter } from "@/components/legal-page";
import { RedirectIfSignedIn } from "@/components/redirect-if-signed-in";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DEFAULT_TOPICS } from "@/lib/topics";

const STEPS = [
  {
    title: "Ask for help",
    body: "Tell us what you're working on: an essay draft, SAT prep, a scholarship interview, a visa question.",
  },
  {
    title: "Mentors offer",
    body: "Students who've been through it see your request and offer to help with what they know best.",
  },
  {
    title: "Get matched",
    body: "A community organizer pairs you with the right mentor, and you take it from there.",
  },
];

const container = "mx-auto w-full max-w-6xl px-5 sm:px-6";

/** P1: one primary call to action; topics are a plain checklist so they don't look tappable. */
export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-background">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>

      <header className="border-b bg-card">
        <div className={`${container} flex h-14 items-center justify-between md:h-16`}>
          <Logo />
          <Button asChild variant="secondary">
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1">
        <section className={`${container} space-y-6 pt-12 pb-14 md:pt-24 md:pb-20`}>
          <Badge variant="primary">Built for our 345+ member community</Badge>
          <h1 className="max-w-3xl font-heading text-3xl font-semibold text-balance md:text-[3rem] md:leading-14">
            Get into university with someone who’s been there
          </h1>
          <p className="max-w-2xl text-lg text-pretty text-muted-foreground">
            Free one-on-one help with tests, essays, recommendation letters, financial aid and visas from current
            university students.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/sign-in">Get help with my applications</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/sign-in">Become a mentor</Link>
            </Button>
          </div>
        </section>

        <section className="border-y bg-card">
          <div className={`${container} space-y-6 py-12 md:py-16`}>
            <h2 className="font-heading text-2xl font-semibold">How it works</h2>
            <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
              {STEPS.map((step, i) => (
                <li key={step.title} className="space-y-3">
                  <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
                    {i + 1}
                  </span>
                  <h3 className="font-heading text-lg font-semibold">{step.title}</h3>
                  <p className="text-muted-foreground">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={`${container} space-y-6 py-12 md:py-16`}>
          <h2 className="font-heading text-2xl font-semibold">Help with every part of applying</h2>
          <ul className="grid gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEFAULT_TOPICS.map((t) => (
              <li key={t.slug} className="flex gap-2">
                <Check aria-hidden className="mt-0.5 size-4.5 shrink-0 text-success" />
                {t.label}
              </li>
            ))}
          </ul>
        </section>

        <section className={`${container} pb-12 md:pb-16`}>
          <div className="flex flex-col gap-5 rounded-lg bg-secondary px-5 py-6 sm:flex-row sm:items-center sm:gap-6 md:px-10 md:py-8">
            <div className="flex-1 space-y-1">
              <h2 className="font-heading text-lg font-semibold">Already at university?</h2>
              <p className="text-muted-foreground">
                Give back an hour a week. Help applicants with what you wish someone had told you.
              </p>
            </div>
            <Button asChild variant="secondary" className="max-sm:h-12">
              <Link href="/sign-in">Sign up to mentor</Link>
            </Button>
          </div>
        </section>
      </main>

      <LegalFooter />
    </div>
  );
}
