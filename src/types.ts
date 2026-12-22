export type BookingStatus =
  | "draft"
  | "invited"
  | "scheduled"
  | "in_progress"
  | "submitted"
  | "corrections"
  | "approved"
  | "rejected";

export type GuestStatus =
  | "invited"
  | "in_progress"
  | "submitted"
  | "corrections"
  | "approved"
  | "rejected";

export type FieldType =
  | "text"
  | "select"
  | "date"
  | "phone"
  | "checkbox"
  | "file"
  | "camera"
  | "rules"
  | "signature"
  | "textarea";

export type FieldSection = "personal" | "stay" | "contact" | "identity" | "rules";

export type FormField = {
  id: string;
  section: FieldSection;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder?: string;
  help?: string;
  options?: string[];
  rules?: string[];
  forRole: "lead" | "all";
};

export type FormConfig = {
  brandName: string;
  headline: string;
  intro: string;
  accent: string;
  fields: FormField[];
};

export type GuestForm = FormConfig & {
  id: string;
  name: string;
  appliesToAllProperties: boolean;
  propertyIds: string[];
};

export type Property = {
  id: string;
  name: string;
  type: string;
  city: string;
  address: string;
  checkInTime: string;
  checkOutTime: string;
  capacity: number;
  description: string;
  houseRules: string[];
  whatsapp: string;
};

export type Channel = "whatsapp" | "email" | "sms";

export type Template = {
  id: string;
  name: string;
  channel: Channel;
  subject?: string;
  body: string;
};

export type GuestFile = {
  name: string;
  dataUrl: string;
};

export type Guest = {
  id: string;
  role: "lead" | "co";
  name: string;
  email: string;
  phone: string;
  status: GuestStatus;
  answers: Record<string, string>;
  formId?: string;
  correctionNote: string;
  docFlags: string[];
};

export type Activity = {
  id: string;
  at: string;
  text: string;
};

export type Booking = {
  id: string;
  propertyId: string;
  arrival: string;
  departure: string;
  guestCount: number | null;
  leadName: string;
  leadEmail: string;
  leadPhone: string;
  status: BookingStatus;
  checkinToken: string;
  guests: Guest[];
  reviewNote: string;
  scheduledSendAt: string;
  sentAt: string;
  templateId: string;
  channel: Channel;
  activity: Activity[];
  createdAt: string;
};

export type AppState = {
  recoveryStorageKey?: string;
  loggedIn: boolean;
  hostName: string;
  hostEmail: string;
  properties: Property[];
  bookings: Booking[];
  templates: Template[];
  forms: GuestForm[];
  defaultFormId: string | null;
};
