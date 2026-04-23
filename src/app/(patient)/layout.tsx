"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  {
    href: "/dashboard",
    label: "Meu Hub",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
      </svg>
    ),
  },
  {
    href: "/onboarding",
    label: "Pré-Consulta",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
      </svg>
    ),
    badge: "Novo",
  },
  {
    href: "/dashboard/educacao",
    label: "Educação",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
      </svg>
    ),
  },
  {
    href: "/dashboard/prescricoes",
    label: "Prescrições",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
      </svg>
    ),
  },
  {
    href: "/dashboard/chat",
    label: "Chat Lente IA",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
      </svg>
    ),
  },
];

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex gap-8 min-h-[calc(100vh-9rem)]">
      {/* Sidebar Persistente */}
      <aside className="hidden md:flex flex-col gap-4 w-[240px] flex-shrink-0">
        {/* Profile Mini */}
        <div className="glass-card-static p-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#003B49] to-[#5A9B93] flex items-center justify-center flex-shrink-0">
            <span className="font-playfair text-sm italic font-semibold">JD</span>
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-white truncate font-jakarta">John Doe</p>
            <p className="text-xs text-[#5A9B93] truncate font-jakarta">Paciente Ativo</p>
          </div>
          <div className="ml-auto w-2 h-2 rounded-full bg-[#5A9B93] shadow-[0_0_6px_rgba(90,155,147,0.7)]" />
        </div>

        {/* Nav Links */}
        <div className="glass-card-static p-2 flex flex-col gap-1">
          {navItems.map((item) => {
            const isActive = item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all group ${
                  isActive
                    ? "bg-white/8 text-white"
                    : "text-white/55 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className={`transition-colors ${isActive ? "text-[#FFC46A]" : "group-hover:text-[#FFC46A]"}`}>
                  {item.icon}
                </span>
                <span className="flex-1 font-jakarta">{item.label}</span>
                {item.badge && (
                  <span className="badge badge-orange text-[0.6rem]">{item.badge}</span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Health Score Widget */}
        <div className="glass-card-static p-5">
          <p className="text-xs text-white/40 uppercase tracking-widest mb-3 font-jakarta font-semibold">Escore de Saúde</p>
          <div className="flex items-end gap-2 mb-2">
            <span className="text-4xl font-playfair font-light text-[#FF8B45]">87</span>
            <span className="text-xs text-white/40 mb-1.5 font-jakarta">/100</span>
          </div>
          <div className="progress-track mb-2">
            <div className="progress-fill" style={{ width: "87%" }} />
          </div>
          <p className="text-[0.7rem] text-white/40 font-jakarta">Muito Bom · Atualizado hoje</p>
        </div>

        {/* Wearable Status */}
        <div className="glass-card-static p-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#1a1a2e] flex items-center justify-center">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="var(--accent-teal-light)" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-semibold text-white font-jakarta">Oura Ring</p>
            <p className="text-[0.65rem] text-white/40 font-jakarta">Sync • ontem</p>
          </div>
          <div className="ml-auto w-2 h-2 rounded-full bg-[#5A9B93] shadow-[0_0_6px_rgba(90,155,147,0.7)]" />
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        {children}
      </div>
    </div>
  );
}
