import type { Metadata } from "next";
import { isSupabaseConfigured } from "@/lib/config";
import { SubmitForm } from "@/components/forms/SubmitForm";

export const metadata: Metadata = {
  title: "List your company",
  description: "Add your Helsinki-area startup to the map. Free, reviewed by hand.",
  alternates: { canonical: "/submit" },
};

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-xl px-4 pb-24 pt-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">List your company</h1>
      <p className="mb-8 mt-2 text-[15px] text-muted">
        Building a startup in Helsinki, Espoo or Vantaa? Add it to the map. It&apos;s free, and every listing is reviewed by a person
        before it goes live.
      </p>
      <SubmitForm demo={!isSupabaseConfigured()} />
    </div>
  );
}
