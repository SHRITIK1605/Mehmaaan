import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMemo, useState } from "react";
import { useStore } from "../store";
import { checkinUrl, formatDate, statusLabel, statusTone } from "../lib";
import { ShareModal } from "./BookingDetailPage";
import { Button, Empty, Field, Pill, controlClass, useToast } from "../ui";
import type { BookingStatus } from "../types";

const filters: { id: string; label: string }[] = [
  { id: "all", label: "All" },
  { id: "submitted", label: "Needs review" },
  { id: "waiting", label: "Awaiting guest" },
  { id: "corrections", label: "Corrections" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "draft", label: "Drafts" },
];

export function BookingsPage() {
  const { bookings, properties } = useStore();
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "all";
  const [query, setQuery] = useState("");
  const filtered = bookings.filter((booking) => {
    const property = properties.find((item) => item.id === booking.propertyId);
    const haystack = `${booking.leadName} ${booking.leadEmail} ${property?.name ?? ""}`.toLowerCase();
    if (query && !haystack.includes(query.toLowerCase())) return false;
    if (status === "all") return true;
    if (status === "waiting") return booking.status === "invited" || booking.status === "in_progress" || booking.status === "scheduled";
    return booking.status === (status as BookingStatus);
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl">Bookings</h1>
          <p className="mt-2 text-[15px] text-muted">Each booking has its own check-in link. Share it, then review what the guests send back.</p>
        </div>
        <Link to="/app/bookings/new" className="inline-flex h-10 items-center rounded-lg bg-terra px-4 text-[14px] font-medium text-white">
          New booking
        </Link>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => setParams(filter.id === "all" ? {} : { status: filter.id })}
            className={`rounded-full px-3 py-1.5 text-[13px] ${status === filter.id ? "bg-ink text-white" : "bg-paper text-ink border border-line"}`}
          >
            {filter.label}
          </button>
        ))}
      </div>
      <input
        className={`${controlClass} mt-4 max-w-md`}
        placeholder="Search guest or property"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {bookings.length === 0 ? (
        <div className="mt-20 flex flex-col items-center text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-[#e7efff] text-terra">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect x="5" y="7" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="1.6" />
              <path d="M9 12h10M9 16h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          <p className="mt-4 text-[16px] font-medium">Your bookings will appear here</p>
          <Link to="/app/bookings/new" className="mt-4 inline-flex h-10 items-center rounded-lg bg-terra px-4 text-[14px] font-medium text-white">
            Add booking
          </Link>
          <p className="mt-3 max-w-sm text-[13px] text-muted">Create a booking, then generate a unique check-in link for the lead guest.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6">
          <Empty title="Nothing in this view" body="Try another filter, or clear the search." />
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[760px] text-left text-[14px]">
            <thead className="bg-[#f8fafc] text-[12px] text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Guest</th>
                <th className="px-4 py-3 font-medium">Property</th>
                <th className="px-4 py-3 font-medium">Arrival</th>
                <th className="px-4 py-3 font-medium">Departure</th>
                <th className="px-4 py-3 font-medium">Submitted</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((booking) => {
                const property = properties.find((item) => item.id === booking.propertyId);
                const done = booking.guests.filter((guest) => guest.status === "submitted" || guest.status === "approved").length;
                return (
                  <tr key={booking.id} className="border-t border-line hover:bg-[#f8fbff]">
                    <td className="px-4 py-3">
                      <Link to={`/app/bookings/${booking.id}`} className="font-medium text-ink">{booking.leadName}</Link>
                      <p className="text-[12px] text-muted">{booking.leadPhone}</p>
                    </td>
                    <td className="px-4 py-3 text-muted">{property?.name ?? "Property missing"}</td>
                    <td className="px-4 py-3">{formatDate(booking.arrival)}</td>
                    <td className="px-4 py-3">{formatDate(booking.departure)}</td>
                    <td className="px-4 py-3 text-muted">{done}/{booking.guests.length}</td>
                    <td className="px-4 py-3"><Pill tone={statusTone(booking.status)}>{statusLabel(booking.status)}</Pill></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function BookingFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { properties, bookings, saveBooking } = useStore();
  const existing = bookings.find((item) => item.id === id);
  const [propertyId, setPropertyId] = useState(existing?.propertyId ?? properties[0]?.id ?? "");
  const [arrival, setArrival] = useState(existing?.arrival ?? "");
  const [departure, setDeparture] = useState(existing?.departure ?? "");
  const [guestCount, setGuestCount] = useState(existing?.guestCount ? String(existing.guestCount) : "");
  const [leadName, setLeadName] = useState(existing?.leadName ?? "");
  const [leadEmail, setLeadEmail] = useState(existing?.leadEmail ?? "");
  const [leadPhone, setLeadPhone] = useState(existing?.leadPhone ?? "");
  const [error, setError] = useState("");
  const [createdId, setCreatedId] = useState("");
  const [shareMode, setShareMode] = useState<"share" | "schedule">("share");
  const [shareOpen, setShareOpen] = useState(false);
  const toast = useToast();
  const created = bookings.find((item) => item.id === createdId);
  const home = properties.find((item) => item.id === propertyId);

  const overlap = useMemo(() => {
    if (!propertyId || !arrival || !departure) return [];
    return bookings.filter((item) => {
      if (item.id === existing?.id || item.id === createdId || item.propertyId !== propertyId || item.status === "rejected") return false;
      return arrival < item.departure && departure > item.arrival;
    });
  }, [arrival, bookings, createdId, departure, existing?.id, propertyId]);

  if (properties.length === 0) {
    return (
      <Empty
        title="Add a property first"
        body="Bookings need a home. Create the property, then come back and add the stay."
        action={<Link to="/app/properties/new" className="text-pine">Add a property</Link>}
      />
    );
  }

  if (id && !existing) {
    return <Empty title="Booking not found" body="This booking is not in the current workspace." />;
  }

  return (
    <form
      className="mx-auto max-w-2xl"
      onSubmit={(event) => {
        event.preventDefault();
        const result = saveBooking({
          id: existing?.id,
          propertyId,
          arrival,
          departure,
          guestCount: guestCount ? Number(guestCount) : null,
          leadName,
          leadEmail,
          leadPhone,
        });
        if (result.error || !result.id) {
          setError(result.error ?? "Could not save this booking.");
          return;
        }
        if (existing) navigate(`/app/bookings/${result.id}`);
        else setCreatedId(result.id);
      }}
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <button type="button" className="text-[13px] text-pine" onClick={() => navigate("/app/bookings")}>Back</button>
          <h1 className="font-display text-4xl">{existing ? "Edit booking" : "New booking"}</h1>
        </div>
      </div>
      <div className="grid gap-4">
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-[15px] font-medium">Booking information</h2>
          <div className="mt-4 grid gap-4">
            <Field label="Property">
              <select className={controlClass} value={propertyId} onChange={(event) => setPropertyId(event.target.value)}>
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>{property.name} · {property.city}</option>
                ))}
              </select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Check-in date">
                <input type="date" className={controlClass} value={arrival} onChange={(event) => setArrival(event.target.value)} />
              </Field>
              <Field label="Check-out date">
                <input type="date" className={controlClass} value={departure} onChange={(event) => setDeparture(event.target.value)} />
              </Field>
              <Field label="Check-in time">
                <input className={controlClass} value={home?.checkInTime ?? ""} readOnly />
              </Field>
              <Field label="Check-out time">
                <input className={controlClass} value={home?.checkOutTime ?? ""} readOnly />
              </Field>
            </div>
          </div>
        </section>
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-[15px] font-medium">Lead guest details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <input className={controlClass} value={leadName} onChange={(event) => setLeadName(event.target.value)} placeholder="Full name" />
            </Field>
            <Field label="Guests" hint="Optional">
              <input type="number" min={1} className={controlClass} value={guestCount} placeholder="Leave blank if unknown" onChange={(event) => setGuestCount(event.target.value)} />
            </Field>
            <Field label="Email">
              <input className={controlClass} value={leadEmail} onChange={(event) => setLeadEmail(event.target.value)} placeholder="name@email.com" />
            </Field>
            <Field label="Phone">
              <input className={controlClass} value={leadPhone} onChange={(event) => setLeadPhone(event.target.value)} placeholder="98XXXXXXXX" />
            </Field>
          </div>
        </section>
        {overlap.length > 0 ? (
          <p className="rounded-xl bg-[#fff4df] px-4 py-3 text-[13px] text-[#8a5a10]">
            These dates overlap {overlap.map((item) => item.leadName).join(", ")} at the same property. You can still generate the link.
          </p>
        ) : null}
        {error ? <p className="text-[13px] text-[#9c3b32]">{error}</p> : null}
        <Button type="submit">{existing ? "Save booking" : created ? "Update booking" : "Generate check-in link"}</Button>
        {created ? (
          <section className="rounded-2xl border border-[#c7d7fe] bg-white p-5">
            <h2 className="text-[15px] font-medium">Check-in link</h2>
            <p className="mt-1 text-[13px] text-muted">This link belongs only to this booking. Share it with {created.leadName}.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input className={controlClass} readOnly value={checkinUrl(created.checkinToken)} />
              <Button tone="ghost" onClick={() => { navigator.clipboard.writeText(checkinUrl(created.checkinToken)); toast("Link copied"); }}>Copy</Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => { setShareMode("share"); setShareOpen(true); }}>Share message</Button>
              <Button tone="ghost" onClick={() => { setShareMode("schedule"); setShareOpen(true); }}>Schedule send</Button>
              <Button tone="quiet" onClick={() => navigate(`/app/bookings/${created.id}`)}>Open booking</Button>
            </div>
          </section>
        ) : null}
      </div>
      {shareOpen && created ? <ShareModal bookingId={created.id} initial={shareMode} onClose={() => setShareOpen(false)} /> : null}
    </form>
  );
}
