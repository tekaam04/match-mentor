import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand";
import { RedirectIfSignedIn } from "@/components/redirect-if-signed-in";
import { googleEnabled } from "@/lib/auth";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-background px-5 py-12">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="flex w-full max-w-[420px] flex-col gap-5 rounded-lg border bg-card p-6 sm:p-8">
        <div className="flex flex-col items-center gap-5 text-center">
          <Logo />
          <div className="space-y-1">
            <h1 className="font-heading text-2xl font-semibold">Welcome</h1>
            <p className="text-muted-foreground">Sign in or create your account. It’s free.</p>
          </div>
        </div>
        {/* The form reads ?error= from the URL, which must happen behind a Suspense boundary. */}
        <Suspense fallback={null}>
          <SignInForm googleEnabled={googleEnabled} />
        </Suspense>
        <p className="text-center text-xs text-muted-foreground">
          By continuing you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
