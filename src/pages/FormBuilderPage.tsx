import { useState } from "react";
import { useStore } from "../store";
import type { FieldSection, FieldType, FormField, GuestForm } from "../types";
import { assigned, duplicateForm, validateForm } from "../forms";
import { aaryaForm } from "../seed";
import { SECTION_LABEL, uid } from "../lib";
import { Button, Field, controlClass, useToast } from "../ui";

const types: { id: FieldType; label: string }[] = [
  { id: "text", label: "Short text" },
  { id: "textarea", label: "Long text" },
  { id: "select", label: "Dropdown" },
  { id: "date", label: "Date" },
  { id: "phone", label: "Phone" },
  { id: "checkbox", label: "Checkbox" },
  { id: "file", label: "File upload" },
  { id: "camera", label: "Live photo" },
  { id: "rules", label: "House rules" },
  { id: "signature", label: "Signature" },
];

export function FormBuilderPage() {
  const store = useStore();
  const { forms, properties, defaultFormId, saveForm, deleteForm, setDefaultForm } = store;
  const toast = useToast();
  const fresh = (): GuestForm => ({ ...aaryaForm(), id: uid("form"), name: "New guest form", appliesToAllProperties: false, propertyIds: [] });
  const [draft, setDraft] = useState<GuestForm>(() => structuredClone(forms[0] ?? fresh()));
  const [selected, setSelected] = useState(draft.fields[0]?.id ?? "");
  const [error, setError] = useState("");
  const saved = forms.find((form) => form.id === draft.id);
  const dirty = !saved || JSON.stringify(saved) !== JSON.stringify(draft);
  const conflict = validateForm(store, draft);
  function selectForm(next: GuestForm) {
    if (dirty && !window.confirm("Discard unsaved form changes?")) return;
    setDraft(structuredClone(next));
    setSelected(next.fields[0]?.id ?? "");
    setError("");
  }
  const field = draft.fields.find((item) => item.id === selected);

  function updateField(id: string, patch: Partial<FormField>) {
    setDraft({ ...draft, fields: draft.fields.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  }

  function move(id: string, direction: -1 | 1) {
    const index = draft.fields.findIndex((item) => item.id === id);
    const next = index + direction;
    if (next < 0 || next >= draft.fields.length) return;
    const fields = draft.fields.slice();
    const [item] = fields.splice(index, 1);
    fields.splice(next, 0, item);
    setDraft({ ...draft, fields });
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl">Form builder</h1>
          <p className="mt-2 max-w-2xl text-[15px] text-muted">
            Manage guest forms and choose which properties use each one.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            tone="ghost"
            onClick={() => {
              setDraft({ ...draft, ...aaryaForm() });
              toast("Aarya Stays form restored");
            }}
          >
            Restore Aarya form
          </Button>
          <Button
            onClick={() => {
              if (!draft.brandName.trim() || !draft.headline.trim()) {
                toast("Add a host name and headline");
                return;
              }
              if (draft.fields.length === 0) {
                toast("Keep at least one field");
                return;
              }
              const message = saveForm(draft);
              setError(message);
              if (!message) toast("Guest form saved");
            }}
          >
            Save form
          </Button>
        </div>
      </div>
      <section className="mt-6 space-y-4 rounded-3xl border border-line bg-paper p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <Field label="Guest form">
              <select className={controlClass} value={saved ? draft.id : ""} onChange={(event) => { const next = forms.find((form) => form.id === event.target.value); if (next) selectForm(next); }}>
                {!saved ? <option value="">Unsaved new form</option> : null}
                {forms.map((form) => <option key={form.id} value={form.id}>{form.name} · {form.appliesToAllProperties ? "All properties" : `${form.propertyIds.length} properties`}{form.id === defaultFormId ? " · Default" : ""}</option>)}
              </select>
            </Field>
          </div>
          <Button tone="ghost" onClick={() => selectForm(fresh())}>New form</Button>
          <Button tone="ghost" onClick={() => {
            // Duplication intentionally includes the current draft, but never its assignments.
            const next = duplicateForm(draft, uid("form"));
            setDraft(next); setSelected(next.fields[0]?.id ?? ""); setError("");
          }}>Duplicate</Button>
          <Button tone="ghost" disabled={!saved || defaultFormId === draft.id} onClick={() => { const message = setDefaultForm(draft.id); setError(message); if (!message) toast("Default form updated"); }}>Make default</Button>
          <Button tone="danger" disabled={!saved} onClick={() => {
            const message = deleteForm(draft.id);
            setError(message);
            if (!message) { const next = forms.find((form) => form.id !== draft.id); if (next) { setDraft(structuredClone(next)); setSelected(next.fields[0]?.id ?? ""); } toast("Form deleted"); }
          }}>Delete form</Button>
        </div>
        <Field label="Form name" hint="Only hosts see this name.">
          <input className={controlClass} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
        </Field>
        <fieldset className="space-y-3">
          <legend className="mb-2 font-medium">Property assignment</legend>
          <label className="flex items-center gap-2 text-[14px]"><input type="radio" name="assignment" checked={draft.appliesToAllProperties} onChange={() => setDraft({ ...draft, appliesToAllProperties: true, propertyIds: [] })} />All properties, including future properties</label>
          <label className="flex items-center gap-2 text-[14px]"><input type="radio" name="assignment" checked={!draft.appliesToAllProperties} onChange={() => setDraft({ ...draft, appliesToAllProperties: false })} />Selected properties</label>
          <div className="grid gap-2 sm:grid-cols-2">
            {properties.map((property) => {
              const current = forms.find((form) => assigned(form, property.id));
              return <label key={property.id} className="flex items-start gap-2 rounded-xl border border-line p-3 text-[14px]">
                <input type="checkbox" className="mt-1" disabled={draft.appliesToAllProperties} checked={assigned(draft, property.id)} onChange={(event) => setDraft({ ...draft, propertyIds: event.target.checked ? [...draft.propertyIds, property.id] : draft.propertyIds.filter((id) => id !== property.id) })} />
                <span className="min-w-0 break-words">{property.name}<span className="block text-[12px] text-muted">Currently: {current?.name ?? `${forms.find((form) => form.id === defaultFormId)?.name ?? "No form"} (default)`}</span></span>
              </label>;
            })}
          </div>
          {!properties.length ? <p className="text-[13px] text-muted">No properties yet. All properties will cover new properties automatically.</p> : null}
          <p className="text-[13px] text-muted">Unassigned properties use {forms.find((form) => form.id === defaultFormId)?.name ?? "the first saved form"} as the default. Remove a property from its current form and save before assigning it here.</p>
        </fieldset>
        {conflict || error ? <p role="alert" className="text-[13px] text-[#9c3b32]">{error || conflict}</p> : null}
        {dirty ? <p className="text-[13px] text-muted">Unsaved changes — guests see the saved form until you save.</p> : null}
      </section>
      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <div className="grid gap-3 rounded-3xl border border-line bg-paper p-4 sm:grid-cols-2">
            <Field label="Host name on the form">
              <input className={controlClass} value={draft.brandName} onChange={(event) => setDraft({ ...draft, brandName: event.target.value })} />
            </Field>
            <Field label="Accent">
              <input type="color" className="h-11 w-full rounded-full border border-mist bg-white px-2" value={draft.accent} onChange={(event) => setDraft({ ...draft, accent: event.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Headline">
                <input className={controlClass} value={draft.headline} onChange={(event) => setDraft({ ...draft, headline: event.target.value })} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Welcome note">
                <textarea className={`${controlClass} h-24 rounded-3xl py-3`} value={draft.intro} onChange={(event) => setDraft({ ...draft, intro: event.target.value })} />
              </Field>
            </div>
          </div>
          {draft.fields.map((item, index) => (
            <div key={item.id} className={`rounded-3xl border bg-paper p-4 ${selected === item.id ? "border-pine" : "border-line"}`}>
              <button type="button" className="w-full text-left" onClick={() => setSelected(item.id)}>
                <p className="text-[12px] text-muted">{SECTION_LABEL[item.section]} · {item.forRole === "lead" ? "Lead guest" : "Every guest"}</p>
                <p className="font-medium">{item.label || "Untitled field"}</p>
              </button>
              <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
                <button type="button" onClick={() => move(item.id, -1)} disabled={index === 0} className="text-pine disabled:opacity-30">Up</button>
                <button type="button" onClick={() => move(item.id, 1)} disabled={index === draft.fields.length - 1} className="text-pine disabled:opacity-30">Down</button>
                <button type="button" onClick={() => updateField(item.id, { required: !item.required })} className="text-lagoon">
                  {item.required ? "Required" : "Optional"}
                </button>
                <button
                  type="button"
                  className="text-[#9c3b32]"
                  onClick={() => {
                    setDraft({ ...draft, fields: draft.fields.filter((field) => field.id !== item.id) });
                    if (selected === item.id) setSelected("");
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <Button
            tone="ghost"
            onClick={() => {
              const created: FormField = {
                id: uid("field"),
                section: "personal",
                label: "New question",
                type: "text",
                required: false,
                forRole: "all",
                placeholder: "",
              };
              setDraft({ ...draft, fields: [...draft.fields, created] });
              setSelected(created.id);
            }}
          >
            Add a field
          </Button>
        </div>
        <aside className="rounded-3xl border border-line bg-paper p-4 lg:sticky lg:top-4 lg:self-start">
          {field ? (
            <div className="space-y-3">
              <h2 className="font-display text-[26px]">Field</h2>
              <Field label="Label">
                <input className={controlClass} value={field.label} onChange={(event) => updateField(field.id, { label: event.target.value })} />
              </Field>
              <Field label="Type">
                <select className={controlClass} value={field.type} onChange={(event) => updateField(field.id, { type: event.target.value as FieldType })}>
                  {types.map((type) => (
                    <option key={type.id} value={type.id}>{type.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Section">
                <select className={controlClass} value={field.section} onChange={(event) => updateField(field.id, { section: event.target.value as FieldSection })}>
                  {Object.entries(SECTION_LABEL).map(([id, label]) => (
                    <option key={id} value={id}>{label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Who fills this">
                <select className={controlClass} value={field.forRole} onChange={(event) => updateField(field.id, { forRole: event.target.value as "lead" | "all" })}>
                  <option value="all">Every guest</option>
                  <option value="lead">Lead guest only</option>
                </select>
              </Field>
              <Field label="Help text">
                <input className={controlClass} value={field.help ?? ""} onChange={(event) => updateField(field.id, { help: event.target.value })} />
              </Field>
              {field.type === "select" ? (
                <Field label="Options" hint="One option per line">
                  <textarea className={`${controlClass} h-28 rounded-3xl py-3`} value={(field.options ?? []).join("\n")} onChange={(event) => updateField(field.id, { options: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })} />
                </Field>
              ) : null}
              {field.type === "rules" ? (
                <Field label="Rules" hint="One rule per line. A property’s own rules replace these on the live form.">
                  <textarea className={`${controlClass} h-28 rounded-3xl py-3`} value={(field.rules ?? []).join("\n")} onChange={(event) => updateField(field.id, { rules: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })} />
                </Field>
              ) : null}
            </div>
          ) : (
            <p className="text-[14px] text-muted">Select a field to edit it. Guests will see the saved form, not this draft, until you press Save form.</p>
          )}
          <div className="mt-5 rounded-[28px] p-4 text-white" style={{ background: draft.accent }}>
            <p className="text-[12px] uppercase tracking-[0.14em] opacity-80">Guest preview</p>
            <p className="mt-2 font-display text-[24px] leading-tight">{draft.headline}</p>
            <p className="mt-2 text-[13px] leading-relaxed opacity-90">{draft.intro}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
