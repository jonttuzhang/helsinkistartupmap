import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";
import { config } from "@/lib/config";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Helsinki Startup Map stores about you and how to have it deleted.",
  alternates: { canonical: "/privacy" },
};

const UPDATED = "3 December 2026";

export default function PrivacyPage() {
  const mail = config.contactEmail;
  return (
    <Prose title="Privacy notice" intro={`Short version: we store as little as we can, we don't track you, and you can ask us to delete your data at any time. Last updated ${UPDATED}.`}>
      <h2>Who is responsible</h2>
      <p>
        Helsinki Startup Map (helsinkistartupmap.fi) is the data controller. Contact us about anything in this notice at{" "}
        <a href={`mailto:${mail}`}>{mail}</a>.
      </p>

      <h2>Browsing the site</h2>
      <ul>
        <li>No analytics, advertising or tracking cookies, and no third-party trackers.</li>
        <li>
          We remember your light/dark theme choice in your browser&apos;s local storage. It never leaves your device. Admins who sign in also
          keep their session there.
        </li>
        <li>
          To draw the map, your browser loads map tiles from OpenFreeMap. Like any web server, it sees your IP address. See{" "}
          <a href="https://openfreemap.org/privacy/" target="_blank" rel="noopener">
            OpenFreeMap&apos;s privacy policy
          </a>
          .
        </li>
        <li>
          If you sort by &ldquo;Nearest&rdquo;, your browser asks before sharing your location. It is only used on your device to sort the
          list and is never sent to us.
        </li>
        <li>Our hosting provider keeps short-lived server logs (including IP addresses) for security and debugging.</li>
      </ul>

      <h2>&ldquo;List your company&rdquo; submissions</h2>
      <p>
        <strong>What we store:</strong> the company name, website, address, sector, stage, description and logo you send, your contact email,
        that you gave consent, and when.
      </p>
      <p>
        <strong>Why:</strong> to review the listing and contact you about it (legal basis: your consent, GDPR Art. 6(1)(a)). Company details
        are published on the map if approved; <strong>your email is never published</strong>.
      </p>
      <p>
        <strong>How long:</strong> rejected submissions are deleted within 12 months. Approved company details stay on the map until the
        company asks us to remove them; the contact email is kept while the listing is live so we can reach you about it.
      </p>

      <h2>Newsletter signups</h2>
      <p>
        <strong>What we store:</strong> your email address, that you gave consent, when, and which form you used. Before we send any
        newsletter we ask you to confirm the address (double opt-in).
      </p>
      <p>
        <strong>Why:</strong> to send the newsletter you asked for (legal basis: consent). Unsubscribe at any time with the link in every email
        or by writing to us. We delete unconfirmed signups after 12 months, and your address 30 days after you unsubscribe.
      </p>

      <h2>Where it&apos;s stored</h2>
      <p>
        Submissions and signups are stored in our Supabase database, hosted in the EU. Supabase acts as our processor. We do not sell or
        share your data with anyone else.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct, export or delete your data, or withdraw consent, by emailing <a href={`mailto:${mail}`}>{mail}</a>. We
        reply within one month. You can also complain to the Finnish Data Protection Ombudsman (
        <a href="https://tietosuoja.fi/en" target="_blank" rel="noopener">
          tietosuoja.fi
        </a>
        ).
      </p>
      <p>
        <Link href="/about">About the map</Link>
      </p>
    </Prose>
  );
}
