import { Link, useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { useStore } from "../store";
import type { Property } from "../types";
import { Button, Empty, Field, controlClass } from "../ui";
import { uid } from "../lib";

export function PropertiesPage() {
  const { properties, bookings } = useStore();
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl">Properties</h1>
          <p className="mt-2 text-[15px] text-muted">Stays are booked against a property. House rules here show up on that property’s check-in form.</p>
        </div>
        <Link to="/app/properties/new" className="inline-flex h-10 items-center rounded-full bg-terra px-4 text-[14px] text-white">
          Add property
        </Link>
      </div>
      {properties.length === 0 ? (
        <div className="mt-6">
          <Empty title="No properties yet" body="Add the home you host. You’ll choose it when you create a booking." action={<Link to="/app/properties/new" className="text-pine">Add your first property</Link>} />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {properties.map((property) => {
            const count = bookings.filter((item) => item.propertyId === property.id).length;
            return (
              <Link key={property.id} to={`/app/properties/${property.id}`} className="rounded-3xl border border-line bg-paper p-5 hover:border-pine">
                <p className="text-[12px] tracking-[0.14em] text-terra uppercase">{property.type}</p>
                <h2 className="mt-1 font-display text-[30px] leading-none">{property.name}</h2>
                <p className="mt-2 text-[14px] text-muted">{property.address}</p>
                <p className="mt-4 text-[13px] text-lagoon">
                  Sleeps {property.capacity} · Check-in {property.checkInTime} · {count} booking{count === 1 ? "" : "s"}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PropertyEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { properties, saveProperty, deleteProperty } = useStore();
  const existing = properties.find((item) => item.id === id);
  const [property, setProperty] = useState<Property>(
    existing ?? {
      id: uid("prop"),
      name: "",
      type: "Homestay",
      city: "",
      address: "",
      checkInTime: "13:00",
      checkOutTime: "10:00",
      capacity: 2,
      description: "",
      houseRules: ["No uninformed visitors", "Quiet hours 10pm – 8am"],
      whatsapp: "",
    },
  );
  const [rulesText, setRulesText] = useState(property.houseRules.join("\n"));
  const [error, setError] = useState("");

  if (id && !existing) {
    return <Empty title="Property not found" body="It may have been deleted in this browser." action={<Link to="/app/properties" className="text-pine">Back to properties</Link>} />;
  }

  return (
    <form
      className="mx-auto max-w-2xl"
      onSubmit={(event) => {
        event.preventDefault();
        const next = {
          ...property,
          houseRules: rulesText.split("\n").map((line) => line.trim()).filter(Boolean),
        };
        const message = saveProperty(next);
        setError(message);
        if (!message) navigate("/app/properties");
      }}
    >
      <h1 className="font-display text-4xl">{existing ? "Edit property" : "New property"}</h1>
      <div className="mt-6 grid gap-4 rounded-3xl border border-line bg-paper p-5">
        <Field label="Property name" error={error && !property.name.trim() ? error : undefined}>
          <input className={controlClass} value={property.name} onChange={(event) => setProperty({ ...property, name: event.target.value })} placeholder="The Cedar Cottage" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            <select className={controlClass} value={property.type} onChange={(event) => setProperty({ ...property, type: event.target.value })}>
              {["Homestay", "Apartment", "Villa", "Studio", "Hotel room"].map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </Field>
          <Field label="City">
            <input className={controlClass} value={property.city} onChange={(event) => setProperty({ ...property, city: event.target.value })} />
          </Field>
        </div>
        <Field label="Address">
          <input className={controlClass} value={property.address} onChange={(event) => setProperty({ ...property, address: event.target.value })} />
        </Field>
        <Field label="Short description">
          <textarea className={`${controlClass} h-24 rounded-3xl py-3`} value={property.description} onChange={(event) => setProperty({ ...property, description: event.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Check-in">
            <input type="time" className={controlClass} value={property.checkInTime} onChange={(event) => setProperty({ ...property, checkInTime: event.target.value })} />
          </Field>
          <Field label="Check-out">
            <input type="time" className={controlClass} value={property.checkOutTime} onChange={(event) => setProperty({ ...property, checkOutTime: event.target.value })} />
          </Field>
          <Field label="Sleeps">
            <input type="number" min={1} className={controlClass} value={property.capacity} onChange={(event) => setProperty({ ...property, capacity: Number(event.target.value) })} />
          </Field>
        </div>
        <Field label="Host WhatsApp">
          <input className={controlClass} value={property.whatsapp} onChange={(event) => setProperty({ ...property, whatsapp: event.target.value })} placeholder="+91 ..." />
        </Field>
        <Field label="House rules" hint="One rule per line. Guests accept these before they submit.">
          <textarea className={`${controlClass} h-36 rounded-3xl py-3`} value={rulesText} onChange={(event) => setRulesText(event.target.value)} />
        </Field>
        {error ? <p className="text-[13px] text-[#9c3b32]">{error}</p> : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit">{existing ? "Save property" : "Create property"}</Button>
          {existing ? (
            <Button
              tone="danger"
              onClick={() => {
                const message = deleteProperty(existing.id);
                if (message) setError(message);
                else navigate("/app/properties");
              }}
            >
              Delete
            </Button>
          ) : null}
        </div>
      </div>
    </form>
  );
}
