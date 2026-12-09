import { useState } from "react";
import { useStore } from "../store";
import type { FieldSection, FieldType, FormField } from "../types";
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
  const { form, saveForm } = useStore();
  const toast = useToast();
  const [draft, setDraft] = useState(form);
  const [selected, setSelected] = useState(form.fields[0]?.id ?? "");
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
            The guest form starts from the Aarya Stays pre-arrival form. Change the wording, the fields, and the accent. Every host on the platform gets their own version.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            tone="ghost"
            onClick={() => {
              setDraft(aaryaForm());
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
              saveForm(draft);
              toast("Guest form saved");
            }}
          >
            Save form
          </Button>
        </div>
      </div>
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
