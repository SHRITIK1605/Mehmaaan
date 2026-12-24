import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AppState, Booking, Channel, GuestForm, Guest, Property, Template } from "./types";
import { deleteFormError, getFormForToken, migrateState, saveFormState, withoutProperty } from "./forms";
import { demoState, emptyState } from "./seed";
import { isEmail, isPhone, nights, uid } from "./lib";

const KEY = "webcheckin-portal-v2";

type BookingInput = {
  id?: string;
  propertyId: string;
  arrival: string;
  departure: string;
  guestCount: number | null;
  leadName: string;
  leadEmail: string;
  leadPhone: string;
};

type Store = AppState & {
  login: (mode?: "demo" | "empty") => void;
  logout: () => void;
  resetDemo: () => void;
  saveProperty: (property: Property) => string;
  deleteProperty: (id: string) => string;
  saveBooking: (input: BookingInput) => { error?: string; id?: string };
  deleteBooking: (id: string) => string;
  shareNow: (id: string, templateId: string, channel: Channel) => string;
  scheduleShare: (id: string, when: string, templateId: string, channel: Channel) => string;
  saveTemplate: (template: Template) => string;
  deleteTemplate: (id: string) => string;
  saveForm: (form: GuestForm) => string;
  deleteForm: (id: string) => string;
  setDefaultForm: (id: string) => string;
  saveGuest: (token: string, guestId: string, answers: Record<string, string>, submit: boolean) => string;
  addCoGuest: (bookingId: string, name: string) => { error?: string; guest?: Guest };
  removeCoGuest: (bookingId: string, guestId: string) => string;
  review: (
    bookingId: string,
    action: "approve" | "reject" | "corrections",
    note: string,
    flags: Record<string, string[]>,
  ) => string;
  reopen: (bookingId: string) => void;
  property: (id: string) => Property | undefined;
  booking: (id: string) => Booking | undefined;
  bookingByToken: (token: string) => Booking | undefined;
};

const Ctx = createContext<Store | null>(null);

function load(): AppState {
  if (typeof localStorage === "undefined") return demoState();
  const raw = localStorage.getItem(KEY);
  if (!raw) return demoState();
  try {
    return flushScheduled(migrateState(JSON.parse(raw), emptyState()));
  } catch (error) {
    // If this backup fails, do not mount a replacement state or overwrite the original.
    const recoveryStorageKey = `${KEY}-recovery-${Date.now()}`;
    localStorage.setItem(recoveryStorageKey, raw);
    console.error("Saved data could not be loaded; a recovery copy was retained.", error);
    return { ...emptyState(), recoveryStorageKey };
  }
}

function flushScheduled(state: AppState): AppState {
  const now = Date.now();
  return {
    ...state,
    bookings: state.bookings.map((booking) => {
      if (booking.status !== "scheduled" || !booking.scheduledSendAt) return booking;
      if (new Date(booking.scheduledSendAt).getTime() > now) return booking;
      return {
        ...booking,
        status: "invited",
        sentAt: booking.scheduledSendAt,
        activity: [
          ...booking.activity,
          { id: uid("act"), at: new Date().toISOString(), text: "Scheduled message was sent." },
        ],
      };
    }),
  };
}

function touchBooking(booking: Booking, text: string, patch: Partial<Booking>): Booking {
  return {
    ...booking,
    ...patch,
    activity: [...booking.activity, { id: uid("act"), at: new Date().toISOString(), text }],
  };
}

function syncLead(booking: Booking, guest: Guest): Booking {
  if (guest.role !== "lead") return booking;
  const name = [guest.answers.firstName, guest.answers.lastName].filter(Boolean).join(" ").trim();
  return {
    ...booking,
    leadName: name || guest.name || booking.leadName,
    leadPhone: guest.answers.phone || guest.phone || booking.leadPhone,
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, updateState] = useState<AppState>(load);
  const latest = useRef(state);
  // Keep synchronous business operations on the same latest snapshot, including
  // multiple calls batched into one React event. Validate before committing.
  const setState = (update: AppState | ((current: AppState) => AppState)) => {
    const next = typeof update === "function" ? update(latest.current) : update;
    latest.current = next;
    updateState(next);
  };

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const api = useMemo<Store>(() => {
    const property = (id: string) => state.properties.find((item) => item.id === id);
    const booking = (id: string) => state.bookings.find((item) => item.id === id);
    const bookingByToken = (token: string) => state.bookings.find((item) => item.checkinToken === token);

    return {
      ...state,
      property,
      booking,
      bookingByToken,
      login(mode = "demo") {
        setState(mode === "empty" ? emptyState() : { ...demoState(), loggedIn: true });
      },
      logout() {
        setState((current) => ({ ...current, loggedIn: false }));
      },
      resetDemo() {
        setState({ ...demoState(), loggedIn: true });
      },
      saveProperty(next) {
        if (!next.name.trim() || !next.city.trim() || !next.address.trim()) {
          return "Add a property name, city, and address.";
        }
        if (!next.capacity || next.capacity < 1) return "Capacity should be at least 1 guest.";
        setState((current) => {
          const exists = current.properties.some((item) => item.id === next.id);
          return {
            ...current,
            properties: exists
              ? current.properties.map((item) => (item.id === next.id ? next : item))
              : [next, ...current.properties],
          };
        });
        return "";
      },
      deleteProperty(id) {
        const used = state.bookings.some((item) => item.propertyId === id && item.status !== "rejected");
        if (used) return "This property still has bookings. Reject or delete those bookings first.";
        setState((current) => withoutProperty(current, id));
        return "";
      },
      saveBooking(input) {
        if (!input.propertyId) return { error: "Choose a property." };
        if (!input.leadName.trim()) return { error: "Add the lead guest’s name." };
        if (!isEmail(input.leadEmail)) return { error: "Enter a valid email for the lead guest." };
        if (!isPhone(input.leadPhone)) return { error: "Enter a 10-digit phone number." };
        if (!input.arrival || !input.departure) return { error: "Add arrival and departure dates." };
        if (nights(input.arrival, input.departure) < 1) return { error: "Departure has to be after arrival." };
        const home = property(input.propertyId);
        if (input.guestCount && home && input.guestCount > home.capacity) {
          return { error: `${home.name} sleeps ${home.capacity}. Lower the guest count or pick another property.` };
        }
        const id = input.id || uid("book");
        setState((current) => {
          const existing = current.bookings.find((item) => item.id === id);
          if (existing) {
            const lead = existing.guests.find((item) => item.role === "lead");
            const guests = existing.guests.map((item) =>
              item.role === "lead"
                ? { ...item, name: input.leadName.trim(), email: input.leadEmail.trim(), phone: input.leadPhone.trim() }
                : item,
            );
            const next = touchBooking(existing, "Booking details updated.", {
              ...input,
              id,
              leadName: input.leadName.trim(),
              leadEmail: input.leadEmail.trim(),
              leadPhone: input.leadPhone.trim(),
              guests: lead ? guests : existing.guests,
            });
            return { ...current, bookings: current.bookings.map((item) => (item.id === id ? next : item)) };
          }
          const lead: Guest = {
            id: uid("guest"),
            role: "lead",
            name: input.leadName.trim(),
            email: input.leadEmail.trim(),
            phone: input.leadPhone.trim(),
            status: "invited",
            answers: {
              arrival: input.arrival,
              departure: input.departure,
              phone: input.leadPhone.trim(),
            },
            correctionNote: "",
            docFlags: [],
          };
          const [first, ...rest] = input.leadName.trim().split(/\s+/);
          lead.answers.firstName = first;
          lead.answers.lastName = rest.join(" ");
          const created: Booking = {
            id,
            propertyId: input.propertyId,
            arrival: input.arrival,
            departure: input.departure,
            guestCount: input.guestCount,
            leadName: input.leadName.trim(),
            leadEmail: input.leadEmail.trim(),
            leadPhone: input.leadPhone.trim(),
            status: "draft",
            checkinToken: uid("stay"),
            guests: [lead],
            reviewNote: "",
            scheduledSendAt: "",
            sentAt: "",
            templateId: current.templates[0]?.id ?? "",
            channel: current.templates[0]?.channel ?? "whatsapp",
            activity: [{ id: uid("act"), at: new Date().toISOString(), text: "Booking created. Check-in link is ready to share." }],
            createdAt: new Date().toISOString(),
          };
          return { ...current, bookings: [created, ...current.bookings] };
        });
        return { id };
      },
      deleteBooking(id) {
        const currentBooking = booking(id);
        if (!currentBooking) return "Booking not found.";
        if (currentBooking.status === "approved") return "Approved check-ins stay on record. Reject it first if the stay was cancelled.";
        setState((current) => ({ ...current, bookings: current.bookings.filter((item) => item.id !== id) }));
        return "";
      },
      shareNow(id, templateId, channel) {
        const currentBooking = booking(id);
        if (!currentBooking) return "Booking not found.";
        if (currentBooking.status === "approved") return "This check-in is already approved.";
        setState((current) => ({
          ...current,
          bookings: current.bookings.map((item) =>
            item.id === id
              ? touchBooking(item, `Check-in message marked as sent on ${channel}.`, {
                  status: item.status === "draft" || item.status === "scheduled" || item.status === "invited" ? "invited" : item.status,
                  templateId,
                  channel,
                  sentAt: new Date().toISOString(),
                  scheduledSendAt: "",
                })
              : item,
          ),
        }));
        return "";
      },
      scheduleShare(id, when, templateId, channel) {
        if (!when) return "Pick a date and time.";
        const time = new Date(when).getTime();
        if (Number.isNaN(time)) return "That time is not valid.";
        if (time <= Date.now()) return "Schedule a time in the future, or send it now.";
        const currentBooking = booking(id);
        if (!currentBooking) return "Booking not found.";
        const arrival = new Date(`${currentBooking.arrival}T23:59:00`).getTime();
        if (time > arrival) return "Send the link before the arrival date.";
        setState((current) => ({
          ...current,
          bookings: current.bookings.map((item) =>
            item.id === id
              ? touchBooking(item, "Check-in message scheduled.", {
                  status: item.status === "approved" || item.status === "rejected" ? item.status : "scheduled",
                  scheduledSendAt: new Date(when).toISOString(),
                  templateId,
                  channel,
                })
              : item,
          ),
        }));
        return "";
      },
      saveTemplate(template) {
        if (!template.name.trim()) return "Name the template.";
        if (!template.body.trim()) return "Write the message. Use {{checkin_link}} so the guest can open the form.";
        if (!template.body.includes("{{checkin_link}}")) return "Include {{checkin_link}} so the message carries the guest’s form.";
        if (template.channel === "email" && !template.subject?.trim()) return "Email templates need a subject.";
        setState((current) => {
          const exists = current.templates.some((item) => item.id === template.id);
          return {
            ...current,
            templates: exists
              ? current.templates.map((item) => (item.id === template.id ? template : item))
              : [template, ...current.templates],
          };
        });
        return "";
      },
      deleteTemplate(id) {
        if (state.templates.length <= 1) return "Keep at least one template.";
        setState((current) => ({ ...current, templates: current.templates.filter((item) => item.id !== id) }));
        return "";
      },
      saveForm(form) {
        try {
          const next = saveFormState(latest.current, form);
          setState(next);
          return "";
        } catch (error) { return (error as Error).message; }
      },
      deleteForm(id) {
        const error = deleteFormError(latest.current, id);
        if (error) return error;
        setState((current) => ({ ...current, forms: current.forms.filter((form) => form.id !== id) }));
        return "";
      },
      setDefaultForm(id) {
        if (!latest.current.forms.some((form) => form.id === id)) return "Form not found.";
        setState((current) => ({ ...current, defaultFormId: id }));
        return "";
      },
      saveGuest(token, guestId, answers, submit) {
        const currentBooking = bookingByToken(token);
        if (!currentBooking) return "This check-in link is not valid.";
        const form = getFormForToken(state, token);
        if (!form) return "No guest form is available. Please contact your host.";
        if (currentBooking.status === "approved") return "This check-in is already approved.";
        if (currentBooking.status === "rejected") return "This check-in was declined. Ask your host to reopen it.";
        setState((current) => ({
          ...current,
          bookings: current.bookings.map((item) => {
            if (item.checkinToken !== token) return item;
            const guests = item.guests.map((guest) => {
              if (guest.id !== guestId) return guest;
              const name = [answers.firstName, answers.lastName].filter(Boolean).join(" ").trim() || guest.name;
              return {
                ...guest,
                name,
                formId: form.id,
                answers,
                status: submit ? "submitted" : "in_progress",
                correctionNote: submit ? "" : guest.correctionNote,
                docFlags: submit ? [] : guest.docFlags,
              } satisfies Guest;
            });
            const target = guests.find((guest) => guest.id === guestId);
            let next = syncLead({ ...item, guests }, target ?? guests[0]);
            const waiting = next.guests.some((guest) => guest.status === "invited" || guest.status === "in_progress" || guest.status === "corrections");
            if (!submit) {
              next = touchBooking(next, `${target?.name || "Guest"} saved a draft.`, {
                status: next.status === "approved" || next.status === "rejected" ? next.status : "in_progress",
              });
            } else if (waiting) {
              next = touchBooking(next, `${target?.name || "Guest"} submitted. Still waiting on other guests.`, {
                status: "in_progress",
                reviewNote: "",
              });
            } else {
              next = touchBooking(next, `${target?.name || "Guest"} submitted. Ready for host review.`, {
                status: "submitted",
                reviewNote: "",
              });
            }
            return next;
          }),
        }));
        return "";
      },
      addCoGuest(bookingId, name) {
        const currentBooking = booking(bookingId);
        if (!currentBooking) return { error: "Booking not found." };
        if (!name.trim()) return { error: "Add the co-guest’s name." };
        const home = property(currentBooking.propertyId);
        const nextCount = currentBooking.guests.length + 1;
        if (home && nextCount > home.capacity) return { error: `${home.name} sleeps ${home.capacity}.` };
        const co: Guest = {
          id: uid("guest"),
          role: "co",
          name: name.trim(),
          email: "",
          phone: "",
          status: "invited",
          answers: {},
          correctionNote: "",
          docFlags: [],
        };
        const [first, ...rest] = name.trim().split(/\s+/);
        co.answers.firstName = first;
        co.answers.lastName = rest.join(" ");
        setState((current) => ({
          ...current,
          bookings: current.bookings.map((item) =>
            item.id === bookingId
              ? touchBooking(item, `Co-guest link created for ${co.name}.`, {
                  guests: [...item.guests, co],
                  guestCount: Math.max(item.guestCount ?? 0, item.guests.length + 1),
                  status: item.status === "submitted" ? "in_progress" : item.status,
                })
              : item,
          ),
        }));
        return { guest: co };
      },
      removeCoGuest(bookingId, guestId) {
        const currentBooking = booking(bookingId);
        const person = currentBooking?.guests.find((item) => item.id === guestId);
        if (!person || person.role !== "co") return "Only co-guests can be removed.";
        if (person.status === "approved") return "This guest is already approved.";
        setState((current) => ({
          ...current,
          bookings: current.bookings.map((item) => {
            if (item.id !== bookingId) return item;
            const guests = item.guests.filter((guest) => guest.id !== guestId);
            const waiting = guests.some((guest) => guest.status !== "submitted" && guest.status !== "approved");
            const allIn = guests.every((guest) => guest.status === "submitted" || guest.status === "approved");
            return touchBooking(item, `${person.name} was removed from the stay.`, {
              guests,
              status: allIn && item.status !== "approved" && item.status !== "rejected" ? "submitted" : waiting && item.status === "submitted" ? "in_progress" : item.status,
            });
          }),
        }));
        return "";
      },
      review(bookingId, action, note, flags) {
        const currentBooking = booking(bookingId);
        if (!currentBooking) return "Booking not found.";
        const lead = currentBooking.guests.find((item) => item.role === "lead");
        if (!lead || (lead.status !== "submitted" && lead.status !== "corrections" && lead.status !== "approved")) {
          return "The lead guest has not submitted the form yet.";
        }
        if (action !== "approve" && !note.trim()) {
          return action === "reject" ? "Tell the guest why this was declined." : "Write what the guest should correct.";
        }
        setState((current) => ({
          ...current,
          bookings: current.bookings.map((item) => {
            if (item.id !== bookingId) return item;
            if (action === "approve") {
              return touchBooking(item, "Check-in approved.", {
                status: "approved",
                reviewNote: note.trim(),
                guests: item.guests.map((guest) => ({
                  ...guest,
                  status: guest.status === "invited" || guest.status === "in_progress" ? guest.status : "approved",
                  docFlags: [],
                  correctionNote: "",
                })),
              });
            }
            if (action === "reject") {
              return touchBooking(item, "Check-in rejected.", {
                status: "rejected",
                reviewNote: note.trim(),
                guests: item.guests.map((guest) =>
                  guest.role === "lead" ? { ...guest, status: "rejected", correctionNote: note.trim() } : guest,
                ),
              });
            }
            return touchBooking(item, "Corrections requested.", {
              status: "corrections",
              reviewNote: note.trim(),
              guests: item.guests.map((guest) => {
                const docFlags = flags[guest.id] ?? [];
                if (guest.role !== "lead" && docFlags.length === 0) return guest;
                return {
                  ...guest,
                  status: "corrections",
                  correctionNote: note.trim(),
                  docFlags,
                };
              }),
            });
          }),
        }));
        return "";
      },
      reopen(bookingId) {
        setState((current) => ({
          ...current,
          bookings: current.bookings.map((item) =>
            item.id === bookingId
              ? touchBooking(item, "Check-in reopened for another review.", {
                  status: "submitted",
                  guests: item.guests.map((guest) =>
                    guest.status === "rejected" || guest.status === "approved" ? { ...guest, status: "submitted" } : guest,
                  ),
                })
              : item,
          ),
        }));
      },
    };
  }, [state]);

  return <Ctx.Provider value={api}>
    {state.recoveryStorageKey ? <p role="alert" className="bg-[#fff4df] p-4 text-[14px] text-[#8a5a10]">Saved data could not be loaded. A recovery copy was kept in this browser. Do not clear browser storage. Recovery key: {state.recoveryStorageKey}</p> : null}
    {children}
  </Ctx.Provider>;
}

export function useStore() {
  const store = useContext(Ctx);
  if (!store) throw new Error("Store missing");
  return store;
}
