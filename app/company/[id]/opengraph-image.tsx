import { ImageResponse } from "next/og";
import { getSiteData } from "@/lib/data";
import { projectDots } from "@/lib/og-dots";
import { monogram, monogramColor } from "@/lib/text";

export const alt = "Company on Helsinki Startup Map";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share card for a company: name, sector, address, and where it sits among all the others. */
export default async function CompanyOgImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { companies, jobTotals } = await getSiteData();
  const c = companies.find((x) => x.id === id);
  const W = 500;
  const H = 470;
  // The company itself last, so it is drawn on top of its neighbours.
  const dots = projectDots(companies, W, H).sort((a, b) => Number(a.id === id) - Number(b.id === id));
  const roles = c ? (jobTotals[c.id] ?? 0) : 0;
  const subtitle = c ? (c.isHub ? "Startup hub" : `${c.sector} · ${c.stage}`) : "";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0d1217", color: "#ecf0f3", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, width: 640 }}>
          <div style={{ display: "flex", fontSize: 28, color: "#9ba7b3" }}>helsinkistartupmap.fi</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: c?.isHub ? 48 : 24,
                background: c ? monogramColor(c.id) : "#0a4a82",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 40,
                color: "#fff",
              }}
            >
              {c ? monogram(c.name) : "?"}
            </div>
            <div style={{ display: "flex", fontSize: 72, fontWeight: 700, letterSpacing: -2, marginTop: 28, lineHeight: 1.05 }}>
              {c?.name ?? "Helsinki Startup Map"}
            </div>
            <div style={{ display: "flex", fontSize: 32, color: "#9ba7b3", marginTop: 16 }}>{subtitle}</div>
            <div style={{ display: "flex", fontSize: 28, color: "#9ba7b3", marginTop: 8 }}>{c?.address ?? ""}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 120, height: 8, borderRadius: 4, background: "#00985f" }} />
            {roles > 0 && <div style={{ display: "flex", fontSize: 28, color: "#3fd08e" }}>{`Hiring · ${roles} open roles`}</div>}
          </div>
        </div>
        <div style={{ display: "flex", width: 560, height: 630, alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", position: "relative", width: W, height: H }}>
            {dots.map((d) => {
              const me = d.id === c?.id;
              const r = me ? 18 : d.hub ? 9 : 6;
              return (
                <div
                  key={d.id}
                  style={{
                    position: "absolute",
                    left: d.x - r,
                    top: d.y - r,
                    width: r * 2,
                    height: r * 2,
                    borderRadius: r,
                    background: me ? "#3fd08e" : "#2a3742",
                    border: me ? "4px solid #ecf0f3" : "none",
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
