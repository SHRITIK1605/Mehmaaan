Put real OTA emails here as .eml files (Gmail: open the email, ⋮ > Download message).
Replace the guest's name, phone and email with fake ones before committing.
Add `<same name>.json` with the fields you expect, e.g.
{"status":"ok","reference":"HMABCD1234","arrival":"2027-01-03","departure":"2027-01-05","guests_count":2}
Without a .json the test prints what the parser read.
