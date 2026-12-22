import type { AppState, FormConfig, FormField, GuestForm, Property } from "./types";

type FormState = Pick<AppState, "forms" | "defaultFormId">;
export function assigned(form: GuestForm, propertyId: string): boolean {
  return form.appliesToAllProperties || form.propertyIds.includes(propertyId);
}

export function getFormForProperty(state: FormState, propertyId: string): GuestForm | null {
  const matches = state.forms.filter((form) => assigned(form, propertyId));
  // Corrupt/imported overlapping assignments fail closed instead of choosing array order.
  if (matches.length > 1) return null;
  return matches[0] ?? state.forms.find((form) => form.id === state.defaultFormId) ?? null;
}

export function getFormForToken(state: AppState, token: string): GuestForm | null {
  const booking = state.bookings.find((item) => item.checkinToken === token);
  return booking ? getFormForProperty(state, booking.propertyId) : null;
}

export function rulesForField(field: FormField, property?: Property): string[] {
  return property?.houseRules?.length ? property.houseRules : field.rules ?? [];
}

export function validateForm(state: AppState, next: GuestForm): string {
  if (!next.id || !next.name.trim() || !next.brandName.trim() || !next.headline.trim()) return "Add a form name, host name, and headline.";
  if (!next.fields.length) return "Keep at least one field.";
  if (next.propertyIds.some((id) => !state.properties.some((property) => property.id === id))) return "A selected property no longer exists. Select the properties again.";
  for (const other of state.forms) {
    if (other.id === next.id) continue;
    if (next.appliesToAllProperties && other.appliesToAllProperties) return `All properties are already assigned to ${other.name}. Remove that assignment first.`;
    const overlap = state.properties.filter((property) => assigned(next, property.id) && assigned(other, property.id));
    if (overlap.length) return `${overlap.map((property) => property.name).join(", ")} already assigned to ${other.name}. Remove those assignments first.`;
  }
  return "";
}

export function saveFormState(state: AppState, next: GuestForm): AppState {
  const error = validateForm(state, next);
  if (error) throw new Error(error);
  const exists = state.forms.some((form) => form.id === next.id);
  return { ...state, forms: exists ? state.forms.map((form) => form.id === next.id ? structuredClone(next) : form) : [...state.forms, structuredClone(next)], defaultFormId: state.defaultFormId ?? next.id };
}

export function duplicateForm(form: GuestForm, id: string): GuestForm {
  return { ...structuredClone(form), id, name: `${form.name} copy`, appliesToAllProperties: false, propertyIds: [] };
}

export function withoutProperty(state: AppState, id: string): AppState {
  return { ...state, properties: state.properties.filter((property) => property.id !== id), forms: state.forms.map((form) => ({ ...form, propertyIds: form.propertyIds.filter((propertyId) => propertyId !== id) })) };
}

export function deleteFormError(state: AppState, id: string): string {
  const form = state.forms.find((item) => item.id === id);
  if (!form) return "Form not found.";
  if (state.defaultFormId === id) return "Select another default form before deleting this one.";
  if (form.appliesToAllProperties || form.propertyIds.length) return "Remove this form’s property assignments before deleting it.";
  if (state.bookings.some((booking) => booking.guests.some((guest) => guest.formId === id))) return "This form is referenced by guest records and cannot be deleted.";
  return "";
}

// Merge only missing top-level data; keep all legacy records and unknown extension keys.
export function migrateState(raw: unknown, baseline: AppState): AppState {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Invalid saved state");
  const source = raw as Record<string, unknown>;
  const state = { ...baseline, ...source } as AppState;
  for (const key of ["properties", "bookings", "templates"] as const) {
    if (source[key] != null && !Array.isArray(source[key])) throw new Error(`Invalid saved ${key}`);
    state[key] = (source[key] ?? []) as never;
  }
  if (Array.isArray(source.forms)) {
    state.forms = source.forms as GuestForm[];
    if (state.forms.some((form) => !form || !form.id || typeof form.name !== "string" || typeof form.brandName !== "string" || typeof form.headline !== "string" || typeof form.appliesToAllProperties !== "boolean" || !Array.isArray(form.fields) || !Array.isArray(form.propertyIds))) throw new Error("Invalid saved forms");
    if (new Set(state.forms.map((form) => form.id)).size !== state.forms.length) throw new Error("Duplicate saved form IDs");
  } else if (source.form && typeof source.form === "object") {
    const legacy = source.form as FormConfig & { id?: string };
    state.forms = [{ ...baseline.forms[0], ...legacy, fields: Array.isArray(legacy.fields) ? legacy.fields : baseline.forms[0]?.fields ?? [], id: legacy.id || "form-default", name: "Original guest form", appliesToAllProperties: true, propertyIds: [] }];
    state.bookings = state.bookings.map((booking) => ({ ...booking, guests: booking.guests.map((guest) => ({ ...guest, formId: guest.formId ?? state.forms[0].id })) }));
  } else {
    state.forms = [];
  }
  if (state.forms.some((form) =>
    [form.brandName, form.headline, form.intro, form.accent].some((value) => typeof value !== "string") ||
    form.fields.some((field) => !field || typeof field.id !== "string" || typeof field.label !== "string" || !["personal", "stay", "contact", "identity", "rules"].includes(field.section) || !["text", "textarea", "select", "date", "phone", "checkbox", "file", "camera", "rules", "signature"].includes(field.type))
  )) throw new Error("Invalid saved form configuration");
  state.defaultFormId = state.forms.some((form) => form.id === source.defaultFormId) ? source.defaultFormId as string : state.forms[0]?.id ?? null;
  // Retain the legacy singleton as a recovery copy; it is never used for resolution.
  return state;
}
