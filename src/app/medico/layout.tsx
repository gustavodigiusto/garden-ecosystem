import Link from "next/link";
import { exigirMedico } from "@/lib/auth";

const medNavItems = [
  {
    href: "/medico/dashboard",
    label: "Painel Clínico",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
      </svg>
    ),
  },
  {
    href: "/medico/pacientes",
    label: "Pacientes",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
      </svg>
    ),
  },
  {
    href: "/medico/chart-assistant",
    label: "Chart Assistant",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
      </svg>
    ),
    badge: "IA",
  },
  {
    href: "/medico/prontuarios",
    label: "Prontuários",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
      </svg>
    ),
  },
  {
    href: "/medico/agenda",
    label: "Agenda",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
      </svg>
    ),
  },
];

export default async function MedicoLayout({ children }: { children: React.ReactNode }) {
  // A autorização de verdade mora aqui, no servidor, consultando
  // core.app_user. O proxy só faz um desvio otimista — ele não pode
  // ser a única barreira (documentação do Next 16, "Proxy").
  await exigirMedico();

  return (
    <div className="flex gap-8 min-h-[calc(100vh-9rem)]">
      {/* Sidebar Médica */}
      <aside className="hidden md:flex flex-col gap-4 w-[240px] flex-shrink-0">
        {/* Doctor Profile */}
        <div className="glass-card-static p-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#005F6A] to-[#5A9B93] flex items-center justify-center flex-shrink-0">
            <span className="font-playfair text-sm italic font-semibold">GD</span>
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-white truncate">Dr. Gustavo</p>
            <p className="text-xs text-[#5A9B93] truncate font-jakarta">Médico Titular</p>
          </div>
          <div className="ml-auto w-2 h-2 rounded-full bg-[#5A9B93] shadow-[0_0_6px_rgba(90,155,147,0.8)]" />
        </div>

        {/* Nav Links */}
        <div className="glass-card-static p-2 flex flex-col gap-1">
          {medNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-white/60 hover:text-white hover:bg-white/5 transition-all group"
            >
              <span className="group-hover:text-[#5A9B93] transition-colors">{item.icon}</span>
              <span className="flex-1 font-jakarta">{item.label}</span>
              {item.badge && (
                <span className="badge badge-teal text-[0.6rem]">{item.badge}</span>
              )}
            </Link>
          ))}
        </div>

        {/* Today's Stats */}
        <div className="glass-card-static p-5">
          <p className="text-xs text-white/40 uppercase tracking-widest mb-4 font-jakarta font-semibold">Hoje</p>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/60 font-jakarta">Consultas</span>
              <span className="text-sm font-bold text-white font-jakarta">5/5</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/60 font-jakarta">Prontuários</span>
              <span className="text-sm font-bold text-[#FFC46A] font-jakarta">3 pendentes</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/60 font-jakarta">Exames</span>
              <span className="text-sm font-bold text-[#FF8B45] font-jakarta">5 revisões</span>
            </div>
          </div>
        </div>

        {/* Switch to Patient View */}
        <Link
          href="/dashboard"
          className="glass-card-static p-4 flex items-center gap-3 hover:border-white/15 transition-all cursor-pointer"
          style={{ textDecoration: "none" }}
        >
          <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
            <svg className="w-4 h-4 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-semibold text-white font-jakarta">Ver como Paciente</p>
            <p className="text-[0.65rem] text-white/30 font-jakarta">Acesso ao Portal</p>
          </div>
        </Link>
      </aside>

      {/* Content */}
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
