// Turns a raw email (.eml / RFC 822) into the fields parseOtaEmail needs.
import PostalMime from "postal-mime";

function header(headers, name) {
  return headers.filter((h) => h.key === name).map((h) => h.value).join("; ");
}

export async function fromRawEmail(raw) {
  const mail = await PostalMime.parse(raw);
  const headers = mail.headers || [];
  return {
    from: mail.from ? `${mail.from.name || ""} <${mail.from.address || ""}>` : "",
    to: header(headers, "delivered-to") || (mail.to || []).map((t) => t.address).join(", "),
    subject: mail.subject || "",
    date: mail.date || "",
    text: mail.text || "",
    html: mail.html || "",
    authResults: [header(headers, "authentication-results"), header(headers, "arc-authentication-results")].filter(Boolean).join("; "),
    forwardedFor: header(headers, "x-forwarded-for"),
  };
}
