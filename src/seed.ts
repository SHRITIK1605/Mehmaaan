import type { AppState, Booking, FormConfig, FormField, Guest, Property, Template } from "./types";
import { placeholderImage, signatureImage, uid } from "./lib";

export const AARYA_RULES = [
  "No uninformed visitors",
  "No loud music. Silent hours are 10pm – 8am",
  "No events",
  "No consumption of illegal substances",
  "No disturbance to neighbours. Keep a low profile in the building",
];

const personalOptions = {
  gender: ["Female", "Male", "Non-binary", "Prefer not to say"],
  purpose: ["Leisure", "Work", "Family visit", "Other"],
  age: ["18–25", "26–35", "36–45", "46–60", "60+"],
  nationality: ["India", "United States", "United Kingdom", "United Arab Emirates", "Singapore", "Other"],
};

export function aaryaFields(): FormField[] {
  return [
    { id: "firstName", section: "personal", label: "First and middle name", type: "text", required: true, placeholder: "First name and middle name", forRole: "all" },
    { id: "lastName", section: "personal", label: "Last name", type: "text", required: true, placeholder: "Last name", forRole: "all" },
    { id: "gender", section: "personal", label: "Gender", type: "select", required: true, options: personalOptions.gender, forRole: "all" },
    { id: "purpose", section: "personal", label: "Purpose of stay", type: "select", required: true, options: personalOptions.purpose, forRole: "lead" },
    { id: "ageGroup", section: "personal", label: "Age group", type: "select", required: true, options: personalOptions.age, forRole: "all" },
    { id: "nationality", section: "personal", label: "Nationality", type: "select", required: true, options: personalOptions.nationality, forRole: "all" },
    { id: "arrival", section: "stay", label: "Arrival date", type: "date", required: true, forRole: "lead" },
    { id: "departure", section: "stay", label: "Departure date", type: "date", required: true, forRole: "lead" },
    { id: "phone", section: "contact", label: "Contact number", type: "phone", required: true, placeholder: "10-digit mobile", forRole: "lead" },
    { id: "whatsappSame", section: "contact", label: "WhatsApp number is the same as contact number", type: "checkbox", required: false, forRole: "lead" },
    { id: "whatsapp", section: "contact", label: "WhatsApp number", type: "phone", required: true, placeholder: "10-digit WhatsApp", forRole: "lead" },
    { id: "aadhaarFront", section: "identity", label: "Aadhaar (front)", type: "file", required: true, help: "Upload a clear photo for yourself. Co-guests add their own on their link.", forRole: "all" },
    { id: "aadhaarBack", section: "identity", label: "Aadhaar (back)", type: "file", required: true, help: "The address side should be readable.", forRole: "all" },
    { id: "livePhoto", section: "identity", label: "Live photo", type: "camera", required: true, help: "A gallery upload can be rejected. Use the camera when you can.", forRole: "all" },
    { id: "rules", section: "rules", label: "House rules", type: "rules", required: true, rules: AARYA_RULES, forRole: "lead" },
    { id: "signature", section: "rules", label: "Signature", type: "signature", required: true, forRole: "lead" },
  ];
}

export function aaryaForm(): FormConfig {
  return {
    brandName: "Aarya Stays",
    headline: "Pre-arrival check-in",
    intro: "Aarya Stays asked you to share guest details, identity photos, and a signature before you arrive.",
    accent: "#2F6BFF",
    fields: aaryaFields(),
  };
}

export function demoProperties(): Property[] {
  return [
    {
      id: "prop-cedar",
      name: "The Cedar Cottage",
      type: "Homestay",
      city: "Landour",
      address: "Sisters Bazaar Road, Landour, Mussoorie",
      checkInTime: "13:00",
      checkOutTime: "10:00",
      capacity: 4,
      description: "A two-bedroom cedar cottage with a valley-facing verandah.",
      houseRules: AARYA_RULES,
      whatsapp: "+91 98100 11021",
    },
    {
      id: "prop-maple",
      name: "Maple House",
      type: "Apartment",
      city: "Mussoorie",
      address: "Library Bazaar, Mussoorie",
      checkInTime: "14:00",
      checkOutTime: "11:00",
      capacity: 3,
      description: "A quiet one-bedroom apartment above the old library lane.",
      houseRules: AARYA_RULES,
      whatsapp: "+91 98100 11021",
    },
    {
      id: "prop-river",
      name: "Riverbend Studio",
      type: "Studio",
      city: "Rishikesh",
      address: "Tapovan, Rishikesh",
      checkInTime: "12:00",
      checkOutTime: "10:00",
      capacity: 2,
      description: "A studio a short walk from the Ganga, for one or two guests.",
      houseRules: ["No smoking indoors", "Quiet hours 9pm – 7am", "Shoes off inside"],
      whatsapp: "+91 98100 11021",
    },
  ];
}

function fileAnswer(title: string, subtitle: string) {
  return JSON.stringify({ name: `${title.toLowerCase().replace(/\s+/g, "-")}.jpg`, dataUrl: placeholderImage(title, subtitle) });
}

function guest(partial: Partial<Guest> & Pick<Guest, "id" | "role" | "name" | "status">): Guest {
  return {
    email: "",
    phone: "",
    answers: {},
    correctionNote: "",
    docFlags: [],
    ...partial,
  };
}

function activity(text: string, at: string) {
  return { id: uid("act"), at, text };
}

export function demoTemplates(): Template[] {
  return [
    {
      id: "tpl-wa",
      name: "WhatsApp check-in",
      channel: "whatsapp",
      body: "Hi {{guest_name}}, this is {{host}}. Your stay at {{property}} is from {{arrival}} to {{departure}}. Please complete pre-arrival check-in here: {{checkin_link}}",
    },
    {
      id: "tpl-email",
      name: "Email check-in",
      channel: "email",
      subject: "Complete your check-in for {{property}}",
      body: "Hello {{guest_name}},\n\nWe’re looking forward to hosting you at {{property}} ({{arrival}} – {{departure}}).\n\nPlease submit your details and identity photos before you arrive:\n{{checkin_link}}\n\nIf anything needs a correction, we’ll write back on this same link.\n\n— {{host}}",
    },
    {
      id: "tpl-sms",
      name: "Short SMS",
      channel: "sms",
      body: "{{host}}: check in for {{property}} ({{arrival}}). {{checkin_link}}",
    },
    {
      id: "tpl-correction",
      name: "Correction follow-up",
      channel: "whatsapp",
      body: "Hi {{guest_name}}, we need a small update on your check-in for {{property}}. Please open the same link and resubmit: {{checkin_link}}",
    },
  ];
}

function filledLead(name: string, phone: string, email: string, arrival: string, departure: string): Guest {
  const [first, ...rest] = name.split(" ");
  return guest({
    id: uid("guest"),
    role: "lead",
    name,
    email,
    phone,
    status: "submitted",
    answers: {
      firstName: first,
      lastName: rest.join(" ") || "Guest",
      gender: "Female",
      purpose: "Leisure",
      ageGroup: "26–35",
      nationality: "India",
      arrival,
      departure,
      phone,
      whatsappSame: "yes",
      whatsapp: phone,
      aadhaarFront: fileAnswer("Aadhaar front", name),
      aadhaarBack: fileAnswer("Aadhaar back", name),
      livePhoto: fileAnswer("Live photo", name),
      rules: "accepted",
      signature: signatureImage(name),
    },
  });
}

export function demoBookings(): Booking[] {
  const meera = filledLead("Meera Kapoor", "9811122233", "meera.kapoor@email.com", "2026-11-18", "2026-11-21");
  meera.id = "guest-meera";
  const meeraCo = guest({
    id: "guest-dev",
    role: "co",
    name: "Dev Kapoor",
    status: "submitted",
    answers: {
      firstName: "Dev",
      lastName: "Kapoor",
      gender: "Male",
      ageGroup: "26–35",
      nationality: "India",
      aadhaarFront: fileAnswer("Aadhaar front", "Dev Kapoor"),
      aadhaarBack: fileAnswer("Aadhaar back", "Dev Kapoor"),
      livePhoto: fileAnswer("Live photo", "Dev Kapoor"),
    },
  });

  const arjun = filledLead("Arjun Shah", "9822233344", "arjun.shah@email.com", "2026-11-17", "2026-11-19");
  arjun.id = "guest-arjun";
  arjun.answers.gender = "Male";
  arjun.status = "corrections";
  arjun.correctionNote = "The Aadhaar front is cropped and the address line is unreadable. Please upload a flatter, brighter photo.";
  arjun.docFlags = ["aadhaarFront"];

  const priya = filledLead("Priya Nair", "9833344455", "priya.nair@email.com", "2026-11-16", "2026-11-18");
  priya.id = "guest-priya";
  priya.status = "approved";

  const kabir = guest({
    id: "guest-kabir",
    role: "lead",
    name: "Kabir Menon",
    email: "kabir.menon@email.com",
    phone: "9844455566",
    status: "in_progress",
    answers: {
      firstName: "Kabir",
      lastName: "Menon",
      gender: "Male",
      purpose: "Work",
      ageGroup: "36–45",
      nationality: "India",
      arrival: "2026-11-20",
      departure: "2026-11-23",
      phone: "9844455566",
      whatsappSame: "yes",
    },
  });

  const rohan = guest({
    id: "guest-rohan",
    role: "lead",
    name: "Rohan Iyer",
    email: "rohan.iyer@email.com",
    phone: "9855566677",
    status: "invited",
  });

  const sana = filledLead("Sana Qureshi", "9866677788", "sana.qureshi@email.com", "2026-11-15", "2026-11-16");
  sana.id = "guest-sana";
  sana.status = "rejected";
  sana.correctionNote = "The live photo does not match the identity document, and the phone number could not be reached.";

  const anika = guest({
    id: "guest-anika",
    role: "lead",
    name: "Anika Bose",
    email: "anika.bose@email.com",
    phone: "9877788899",
    status: "invited",
  });

  return [
    {
      id: "book-meera",
      propertyId: "prop-cedar",
      arrival: "2026-11-18",
      departure: "2026-11-21",
      guestCount: 2,
      leadName: "Meera Kapoor",
      leadEmail: "meera.kapoor@email.com",
      leadPhone: "9811122233",
      status: "submitted",
      checkinToken: "arya-meera",
      guests: [meera, meeraCo],
      reviewNote: "",
      scheduledSendAt: "",
      sentAt: "2026-11-14T09:30:00.000Z",
      templateId: "tpl-wa",
      channel: "whatsapp",
      createdAt: "2026-11-14T09:00:00.000Z",
      activity: [
        activity("Booking created for The Cedar Cottage.", "2026-11-14T09:00:00.000Z"),
        activity("Check-in link sent on WhatsApp.", "2026-11-14T09:30:00.000Z"),
        activity("Meera Kapoor submitted check-in.", "2026-11-15T11:10:00.000Z"),
        activity("Dev Kapoor submitted check-in.", "2026-11-15T12:40:00.000Z"),
      ],
    },
    {
      id: "book-arjun",
      propertyId: "prop-maple",
      arrival: "2026-11-17",
      departure: "2026-11-19",
      guestCount: 1,
      leadName: "Arjun Shah",
      leadEmail: "arjun.shah@email.com",
      leadPhone: "9822233344",
      status: "corrections",
      checkinToken: "arya-arjun",
      guests: [arjun],
      reviewNote: arjun.correctionNote,
      scheduledSendAt: "",
      sentAt: "2026-11-13T08:00:00.000Z",
      templateId: "tpl-email",
      channel: "email",
      createdAt: "2026-11-13T07:40:00.000Z",
      activity: [
        activity("Booking created for Maple House.", "2026-11-13T07:40:00.000Z"),
        activity("Check-in email sent.", "2026-11-13T08:00:00.000Z"),
        activity("Arjun Shah submitted check-in.", "2026-11-14T16:20:00.000Z"),
        activity("Corrections requested: Aadhaar front is unreadable.", "2026-11-15T10:05:00.000Z"),
      ],
    },
    {
      id: "book-priya",
      propertyId: "prop-cedar",
      arrival: "2026-11-16",
      departure: "2026-11-18",
      guestCount: 1,
      leadName: "Priya Nair",
      leadEmail: "priya.nair@email.com",
      leadPhone: "9833344455",
      status: "approved",
      checkinToken: "arya-priya",
      guests: [priya],
      reviewNote: "Documents match. Welcome note sent.",
      scheduledSendAt: "",
      sentAt: "2026-11-12T06:15:00.000Z",
      templateId: "tpl-wa",
      channel: "whatsapp",
      createdAt: "2026-11-12T06:00:00.000Z",
      activity: [
        activity("Booking created.", "2026-11-12T06:00:00.000Z"),
        activity("Check-in approved.", "2026-11-15T18:00:00.000Z"),
      ],
    },
    {
      id: "book-kabir",
      propertyId: "prop-river",
      arrival: "2026-11-20",
      departure: "2026-11-23",
      guestCount: 1,
      leadName: "Kabir Menon",
      leadEmail: "kabir.menon@email.com",
      leadPhone: "9844455566",
      status: "in_progress",
      checkinToken: "arya-kabir",
      guests: [kabir],
      reviewNote: "",
      scheduledSendAt: "",
      sentAt: "2026-11-15T14:00:00.000Z",
      templateId: "tpl-wa",
      channel: "whatsapp",
      createdAt: "2026-11-15T13:40:00.000Z",
      activity: [
        activity("Booking created.", "2026-11-15T13:40:00.000Z"),
        activity("Kabir started the check-in form.", "2026-11-16T04:10:00.000Z"),
      ],
    },
    {
      id: "book-rohan",
      propertyId: "prop-maple",
      arrival: "2026-11-22",
      departure: "2026-11-25",
      guestCount: 2,
      leadName: "Rohan Iyer",
      leadEmail: "rohan.iyer@email.com",
      leadPhone: "9855566677",
      status: "invited",
      checkinToken: "arya-rohan",
      guests: [rohan],
      reviewNote: "",
      scheduledSendAt: "",
      sentAt: "2026-11-16T03:00:00.000Z",
      templateId: "tpl-sms",
      channel: "sms",
      createdAt: "2026-11-16T02:40:00.000Z",
      activity: [activity("Check-in link shared by SMS. Guest has not opened it.", "2026-11-16T03:00:00.000Z")],
    },
    {
      id: "book-sana",
      propertyId: "prop-river",
      arrival: "2026-11-15",
      departure: "2026-11-16",
      guestCount: 2,
      leadName: "Sana Qureshi",
      leadEmail: "sana.qureshi@email.com",
      leadPhone: "9866677788",
      status: "rejected",
      checkinToken: "arya-sana",
      guests: [sana],
      reviewNote: sana.correctionNote,
      scheduledSendAt: "",
      sentAt: "2026-11-12T09:00:00.000Z",
      templateId: "tpl-email",
      channel: "email",
      createdAt: "2026-11-12T08:30:00.000Z",
      activity: [activity("Check-in rejected.", "2026-11-14T19:12:00.000Z")],
    },
    {
      id: "book-anika",
      propertyId: "prop-cedar",
      arrival: "2026-11-28",
      departure: "2026-12-01",
      guestCount: null,
      leadName: "Anika Bose",
      leadEmail: "anika.bose@email.com",
      leadPhone: "9877788899",
      status: "draft",
      checkinToken: "arya-anika",
      guests: [anika],
      reviewNote: "",
      scheduledSendAt: "",
      sentAt: "",
      templateId: "tpl-wa",
      channel: "whatsapp",
      createdAt: "2026-11-16T05:20:00.000Z",
      activity: [activity("Booking saved as a draft. The link is ready to share.", "2026-11-16T05:20:00.000Z")],
    },
  ];
}

export function demoState(): AppState {
  return {
    loggedIn: false,
    hostName: "Aarya Stays",
    hostEmail: "host@aaryastays.com",
    properties: demoProperties(),
    bookings: demoBookings(),
    templates: demoTemplates(),
    forms: [{ ...aaryaForm(), id: "form-default", name: "Aarya Stays form", appliesToAllProperties: true, propertyIds: [] }],
    defaultFormId: "form-default",
  };
}

export function emptyState(): AppState {
  return {
    loggedIn: true,
    hostName: "New host",
    hostEmail: "host@stay.com",
    properties: [],
    bookings: [],
    templates: demoTemplates(),
    forms: [{ ...aaryaForm(), id: "form-default", name: "Aarya Stays form", appliesToAllProperties: true, propertyIds: [] }],
    defaultFormId: "form-default",
  };
}
