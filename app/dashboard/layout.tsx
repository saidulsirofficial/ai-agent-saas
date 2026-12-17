'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  MessageSquare,
  Package,
  ShoppingCart,
  Settings,
  Bot,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

const navItems = [
  { name: 'ইউনিফায়েড ইনবক্স', href: '/dashboard/inbox', icon: MessageSquare, badge: 'Live' },
  { name: 'অর্ডার লিস্ট', href: '/dashboard/orders', icon: ShoppingCart },
  { name: 'প্রোডাক্টস', href: '/dashboard/products', icon: Package },
  { name: 'সেটিংস ও AI', href: '/dashboard/settings', icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const currentTitle =
    navItems.find((i) => i.href === pathname)?.name || 'ড্যাশবোর্ড';

  return (
    <div className="min-h-screen flex bg-[#F4F6FA] text-slate-900">
      {/* প্রফেশনাল ডার্ক সাইডবার */}
      <aside className="w-64 bg-[#0F172A] text-slate-300 flex flex-col shrink-0 border-r border-slate-800">
        {/* ব্র্যান্ড লোগো */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-slate-800/80">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-bold text-sm text-white leading-tight">
              AI Agent SaaS
            </div>
            <div className="text-[11px] text-slate-400">Omnichannel Suite</div>
          </div>
        </div>

        {/* নেভিগেশন মেনু */}
        <div className="px-3 pt-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-4">
          মেনু
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-[18px] h-[18px] ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'
                    }`}
                  />
                  {item.name}
                </span>
                {item.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* নিচের AI স্ট্যাটাস কার্ড */}
        <div className="p-4 border-t border-slate-800/80">
          <div className="rounded-xl bg-slate-800/60 p-3.5 border border-slate-700/60">
            <div className="flex items-center gap-2 text-xs font-semibold text-white mb-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              GPT-4o-mini সক্রিয়
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Messenger, Instagram ও WhatsApp অটো-রিপ্লাই প্রস্তুত।
            </p>
          </div>
        </div>
      </aside>

      {/* ডান পাশের মেইন এরিয়া */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* টপ হেডার */}
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-6 flex items-center justify-between shrink-0 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-slate-900">{currentTitle}</h1>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Webhook Connected
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/settings"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition"
            >
              চ্যানেল কানেক্ট
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center border border-indigo-200">
              JF
            </div>
          </div>
        </header>

        {/* মূল পেজ কনটেন্ট */}
        <main className="flex-1 p-5 overflow-hidden">{children}</main>
      </div>
    </div>
  );
}