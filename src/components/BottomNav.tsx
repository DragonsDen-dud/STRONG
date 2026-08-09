import { NavLink } from "react-router-dom";

const items = [
  { to: "/", label: "Home", icon: "🏠" },
  { to: "/history", label: "History", icon: "📋" },
  { to: "/body-log", label: "Body", icon: "⚖️" },
  { to: "/export", label: "Export", icon: "📤" },
  { to: "/settings", label: "Guide", icon: "⚙️" },
];

export default function BottomNav() {
  return (
    <nav
      className="flex border-t border-slate-800 bg-slate-950/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          className={({ isActive }) =>
            `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-medium ${
              isActive ? "text-accent-light" : "text-slate-400"
            }`
          }
        >
          <span className="text-xl leading-none">{item.icon}</span>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
