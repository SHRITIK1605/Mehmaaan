import { useState } from "react";
import { useStore } from "../store";
import type { Channel, Template } from "../types";
import { channelLabel, uid } from "../lib";
import { Button, Field, controlClass } from "../ui";

const blank = (): Template => ({
  id: uid("tpl"),
  name: "",
  channel: "whatsapp",
  subject: "",
  body: "Hi {{guest_name}}, please check in for {{property}}: {{checkin_link}}",
});

export function MessagesPage() {
  const { templates, saveTemplate, deleteTemplate } = useStore();
  const [draft, setDraft] = useState<Template>(templates[0] ?? blank());
  const [error, setError] = useState("");

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <div>
        <h1 className="font-display text-4xl">Messages</h1>
        <p className="mt-2 text-[14px] text-muted">Drafts the host copies or marks as sent. Automation is simulated until the backend is connected.</p>
        <div className="mt-4 space-y-2">
          {templates.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => {
                setDraft(template);
                setError("");
              }}
              className={`block w-full rounded-2xl border px-3 py-3 text-left ${draft.id === template.id ? "border-pine bg-paper" : "border-line bg-paper/60"}`}
            >
              <p className="font-medium">{template.name}</p>
              <p className="text-[12px] text-muted">{channelLabel(template.channel)}</p>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="mt-3 text-[14px] text-pine"
          onClick={() => {
            setDraft(blank());
            setError("");
          }}
        >
          New template
        </button>
      </div>
      <form
        className="rounded-3xl border border-line bg-paper p-5"
        onSubmit={(event) => {
          event.preventDefault();
          const message = saveTemplate({
            ...draft,
            subject: draft.channel === "email" ? draft.subject : "",
          });
          setError(message);
        }}
      >
        <Field label="Name">
          <input className={controlClass} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
        </Field>
        <div className="mt-4">
          <Field label="Channel">
            <select
              className={controlClass}
              value={draft.channel}
              onChange={(event) => setDraft({ ...draft, channel: event.target.value as Channel })}
            >
              <option value="whatsapp">WhatsApp</option>
              <option value="email">Email</option>
              <option value="sms">SMS</option>
            </select>
          </Field>
        </div>
        {draft.channel === "email" ? (
          <div className="mt-4">
            <Field label="Subject">
              <input className={controlClass} value={draft.subject ?? ""} onChange={(event) => setDraft({ ...draft, subject: event.target.value })} />
            </Field>
          </div>
        ) : null}
        <div className="mt-4">
          <Field label="Message" hint="Variables: {{guest_name}} {{property}} {{arrival}} {{departure}} {{host}} {{checkin_link}}">
            <textarea className={`${controlClass} h-48 rounded-3xl py-3`} value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
          </Field>
        </div>
        {error ? <p className="mt-3 text-[13px] text-[#9c3b32]">{error}</p> : <p className="mt-3 text-[13px] text-leaf">Saved templates are ready in Share on any booking.</p>}
        <div className="mt-4 flex gap-2">
          <Button type="submit">Save template</Button>
          <Button
            tone="danger"
            onClick={() => {
              const message = deleteTemplate(draft.id);
              setError(message);
              if (!message) setDraft(templates.find((item) => item.id !== draft.id) ?? blank());
            }}
          >
            Delete
          </Button>
        </div>
      </form>
    </div>
  );
}
