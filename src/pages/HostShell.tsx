import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useStore } from "../store";

const primary = [
  ["Bookings", "/app/bookings"],
  ["Properties", "/app/properties"],
];

const more = [
  ["Today", "/app/today"],
  ["Messages", "/app/messages"],
  ["Form builder", "/app/form"],
];

export function HostShell() {
  const { hostName, logout, resetDemo } = useStore();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-cream min-[720px]:grid min-[720px]:grid-cols-[232px_1fr]">
      <aside className="flex items-center justify-between gap-4 bg-ink px-4 py-4 text-white min-[720px]:flex-col min-[720px]:items-stretch min-[720px]:justify-between min-[720px]:px-4 min-[720px]:py-6">
        <div>
          <p className="px-3 font-display text-[28px] leading-none text-white">WebCheckin</p>
          <nav className="mt-6 flex gap-1 overflow-auto min-[720px]:flex-col">
            {[...primary, ...more].map(([label, to], index) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-[14px] whitespace-nowrap ${index === 2 ? "min-[720px]:mt-4" : ""} ${isActive ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10"}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="min-[720px]:border-t min-[720px]:border-white/10 min-[720px]:pt-4">
          <p className="px-3 text-[11px] tracking-[0.14em] text-white/45 uppercase">Local demo workspace</p>
          <p className="px-3 py-1 text-[14px]">{hostName}</p>
          <button
            type="button"
            className="block w-full rounded-lg px-3 py-2 text-left text-[13px] text-white/70 hover:bg-white/10"
            onClick={() => {
              resetDemo();
              navigate("/app/bookings");
            }}
          >
            Reset demo
          </button>
          <button
            type="button"
            className="block w-full rounded-lg px-3 py-2 text-left text-[13px] text-white/70 hover:bg-white/10"
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
