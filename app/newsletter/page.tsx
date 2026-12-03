import type { Metadata } from "next";
import { isSupabaseConfigured } from "@/lib/config";
import { NewsletterForm } from "@/components/forms/NewsletterForm";

export const metadata: Metadata = {
  title: "Newsletter",
  description: "New startups on the map, notable jobs and the week's startup events in Helsinki.",
  alternates: { canonical: "/newsletter" },
};

export default function NewsletterPage() {
  return (
    <div className="mx-auto max-w-xl px-4 pb-24 pt-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Newsletter</h1>
      <p className="mb-8 mt-2 text-[15px] text-muted">
        New startups on the map, notable roles and the coming week&apos;s events in Helsinki. Short, occasional, no tracking pixels.
      </p>
      <NewsletterForm demo={!isSupabaseConfigured()} />
    </div>
  );
}
