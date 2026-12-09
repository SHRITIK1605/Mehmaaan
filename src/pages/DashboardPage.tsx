import { Link } from "react-router-dom";
import { useStore } from "../store";
import { formatDate, nights, statusLabel, statusTone } from "../lib";
import { Pill } from "../ui";

export function DashboardPage() {
  const { bookings, properties, hostName } = useStore();
  const today = "2026-11-16";
  const arrivals = bookings.filter((item) => item.arrival >= today && item.status !== "rejected" && item.status !== "draft");
  const needsReview = bookings.filter((item) => item.status === "submitted");
  const waiting = bookings.filter((item) => item.status === "invited" || item.status === "in_progress" || item.status === "scheduled");
  const corrections = bookings.filter((item) => item.status === "corrections");

  return (
    <div>
      <p className="text-[12px] tracking-[0.16em] text-pine uppercase">Host · {hostName}</p>
      <h1 className="mt-1 font-display text-4xl text-ink">Today</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-muted">
        Arrivals, unfinished forms, and check-ins waiting on you. Open a booking to share a link or review documents.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Needs review" value={needsReview.length} to="/app/bookings?status=submitted" />
        <Stat label="Awaiting guests" value={waiting.length} to="/app/bookings?status=waiting" />
        <Stat label="Corrections out" value={corrections.length} to="/app/bookings?status=corrections" />
        <Stat label="Properties" value={properties.length} to="/app/properties" />
      </div>
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-[28px]">Upcoming stays</h2>
          <Link to="/app/bookings/new" className="text-[14px] text-pine">
            New booking
          </Link>
        </div>
        {arrivals.length === 0 ? (
          <p className="rounded-3xl bg-paper p-6 text-[14px] text-muted">No upcoming stays yet. Create a booking and send the check-in link.</p>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-line bg-paper">
            {arrivals
              .slice()
              .sort((a, b) => a.arrival.localeCompare(b.arrival))
              .map((item) => {
                const property = properties.find((home) => home.id === item.propertyId);
                return (
                  <Link key={item.id} to={`/app/bookings/${item.id}`} className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 last:border-b-0 hover:bg-[#fffaf3]">
                    <div>
                      <p className="font-medium">{item.leadName}</p>
                      <p className="text-[13px] text-muted">
                        {property?.name ?? "Property removed"} · {formatDate(item.arrival)} – {formatDate(item.departure)} · {nights(item.arrival, item.departure)} nights
                      </p>
                    </div>
                    <Pill tone={statusTone(item.status)}>{statusLabel(item.status)}</Pill>
                  </Link>
                );
              })}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, to }: { label: string; value: number; to: string }) {
  return (
    <Link to={to} className="rounded-3xl border border-line bg-paper p-4 hover:border-pine">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-1 font-display text-4xl text-ink">{value}</p>
    </Link>
  );
}
