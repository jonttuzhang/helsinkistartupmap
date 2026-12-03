import { ImageResponse } from "next/og";
import { loadSeedData } from "@/lib/data/seed";
import { projectDots } from "@/lib/og-dots";

export const alt = "Helsinki Startup Map: startups, jobs and events on a map of Helsinki";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Open Graph card: brand mark, title and a stylised dot map of every company's real position
 * (projected from lat/lon). Uses seed data so it renders at build time without a database.
 */
export default function OpengraphImage() {
  const companies = loadSeedData().companies;
  const W = 520;
  const H = 470;
  const dots = projectDots(companies, W, H);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0d1217", color: "#ecf0f3", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, width: 620 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 64, height: 64, borderRadius: 16, background: "#0a4a82", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: 26, height: 26, borderRadius: 13, background: "#fff" }} />
            </div>
            <div style={{ fontSize: 30, color: "#9ba7b3" }}>helsinkistartupmap.fi</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>Helsinki Startup Map</div>
            <div style={{ fontSize: 32, color: "#9ba7b3", marginTop: 20 }}>
              {`${companies.length} startups and hubs, open jobs and events`}
            </div>
          </div>
          <div style={{ width: 160, height: 8, borderRadius: 4, background: "#00985f" }} />
        </div>
        <div style={{ display: "flex", position: "relative", width: 580, height: 630, alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", position: "relative", width: W, height: H }}>
            {dots.map((d, i) => (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: d.x - (d.hub ? 11 : 7),
                  top: d.y - (d.hub ? 11 : 7),
                  width: d.hub ? 22 : 14,
                  height: d.hub ? 22 : 14,
                  borderRadius: d.hub ? 11 : 4,
                  background: d.hub ? "#7db8ee" : "#3fd08e",
                  border: "2px solid #0d1217",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
