import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";
import { config } from "@/lib/config";
import { getSiteData } from "@/lib/data";
import { LogoMark } from "@/components/icons";

export const metadata: Metadata = {
  title: "About",
  description: "What Helsinki Startup Map is, where its data comes from and how to get your company listed.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const data = await getSiteData();
  const startups = data.companies.filter((c) => !c.isHub).length;
  return (
    <Prose
      title="About the map"
      intro={`Helsinki Startup Map shows ${startups} startups and ${data.companies.length - startups} startup hubs in Helsinki, Espoo and Vantaa, with their open jobs and the area's upcoming startup events.`}
    >
      <h2>How to use it</h2>
      <ul>
        <li>Click a logo to see the company, its open roles and events. Numbered circles are groups of companies: click one to zoom in.</li>
        <li>
          A <span className="inline-block size-2.5 rounded-full bg-tram-bright align-middle" aria-hidden="true" /> green dot on a logo
          means the company is hiring. Round logos with a blue ring are startup hubs.
        </li>
        <li>Metro lines are drawn in orange and tram lines in green, like on HSL maps.</li>
        <li>
          Every view has its own link, so you can share a filter (<Link href="/?sector=AI&hiring=1">AI startups that are hiring</Link>) or a
          company (<Link href="/?company=maria01">Maria 01</Link>).
        </li>
        <li>
          Keyboard: <kbd className="rounded border border-border px-1 text-[13px]">/</kbd> focuses search,{" "}
          <kbd className="rounded border border-border px-1 text-[13px]">Esc</kbd> closes the open card.
        </li>
      </ul>

      <h2>Where the data comes from</h2>
      <ul>
        <li>
          <strong>Companies:</strong> business addresses from the Finnish Patent and Registration Office (PRH) open data (
          <a href="https://avoindata.prh.fi/" target="_blank" rel="noopener">
            avoindata.prh.fi
          </a>
          , licensed CC BY 4.0). Stage and description were written by hand and are marked as unverified until the company confirms them.
        </li>
        <li>
          <strong>Jobs:</strong> each company&apos;s own public job board (Ashby, Greenhouse or Lever), refreshed daily. We list roles in
          the Helsinki area, elsewhere in Finland, or remote within Europe, and link to the original posting.
        </li>
        <li>
          <strong>Events:</strong> listings from{" "}
          <a href="https://foundercal.com" target="_blank" rel="noopener">
            foundercal
          </a>{" "}
          and the organisers&apos; own pages.
        </li>
        <li>
          <strong>Map:</strong> map data ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
            OpenStreetMap contributors
          </a>{" "}
          (ODbL), vector tiles from{" "}
          <a href="https://openfreemap.org" target="_blank" rel="noopener">
            OpenFreeMap
          </a>{" "}
          using the{" "}
          <a href="https://openmaptiles.org" target="_blank" rel="noopener">
            OpenMapTiles
          </a>{" "}
          schema, rendered with{" "}
          <a href="https://maplibre.org" target="_blank" rel="noopener">
            MapLibre
          </a>
          .
        </li>
      </ul>

      <h2>Get listed or fix something</h2>
      <p>
        Building a startup in the Helsinki area? <Link href="/submit">List your company</Link>. It&apos;s free and every listing is checked
        by a person. Spotted a mistake? Email <a href={`mailto:${config.contactEmail}`}>{config.contactEmail}</a>.
      </p>
      <p>
        There are no paid placements on the map. If we ever add featured cards, they will be labelled &ldquo;Featured&rdquo;.
      </p>

      <h2>Credits</h2>
      <p>
        Inspired by{" "}
        <a href="https://londonstartupmap.com" target="_blank" rel="noopener">
          London Startup Map
        </a>
        . Built for Helsinki with its own design: Baltic blues, granite greys and tram green. No analytics and no tracking cookies. See the{" "}
        <Link href="/privacy">privacy notice</Link>.
      </p>
      <p className="mt-10 flex items-center gap-2 text-[14px] text-muted">
        <LogoMark /> helsinkistartupmap.fi
      </p>
    </Prose>
  );
}
