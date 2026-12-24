import { Link, Navigate } from "react-router-dom";
import { useStore } from "../store";

export function LoginPage() {
  const { login, loggedIn } = useStore();
  if (loggedIn) return <Navigate to="/app/bookings" replace />;
  return (
    <div className="min-h-screen bg-cream text-ink">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="font-display text-4xl text-ink">Mehmaaan</p>
          <Link to="/account" className="mt-6 inline-block rounded-lg bg-pine px-5 py-3 text-white">Sign in to your workspace</Link>
          <p className="mt-3 text-sm text-muted">The examples below are a local demo. They do not sign you in or change server data.</p>
          <h1 className="mt-4 max-w-xl font-display text-5xl leading-[1.05] text-ink sm:text-6xl">
            Check-in that starts before the guest arrives.
          </h1>
          <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-muted">
            Hosts create a booking, generate a private link, and review what guests send back. Aarya Stays is one host on this platform, not the product itself.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              className="h-11 rounded-lg bg-terra px-5 text-[14px] font-medium text-white"
              onClick={() => login("demo")}
            >
              Open Aarya Stays, a host
            </button>
            <button
              type="button"
              className="h-11 rounded-lg border border-mist bg-white px-5 text-[14px] text-pine"
              onClick={() => login("empty")}
            >
              Start with an empty host
            </button>
          </div>
        </div>
        <div className="rounded-[32px] border border-line bg-paper p-6 shadow-sm">
          <p className="text-[12px] tracking-[0.16em] text-lagoon uppercase">Try these paths</p>
          <ul className="mt-4 space-y-3 text-[14px] leading-relaxed text-ink">
            <li>Meera Kapoor is waiting for review, with a co-guest already submitted.</li>
            <li>Arjun Shah was sent back — reopen his link and resubmit a clearer Aadhaar.</li>
            <li>Priya Nair is approved. Rohan has a link and has not started.</li>
            <li>Kabir left a half-finished form. Sana’s check-in was rejected.</li>
            <li>Anika’s booking is still a draft, ready to schedule or copy.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
