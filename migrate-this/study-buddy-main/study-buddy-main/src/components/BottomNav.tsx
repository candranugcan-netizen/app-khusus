'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, BookOpen, Mic, MessageSquare, User, ListTodo, Lightbulb } from 'lucide-react';

export default function BottomNav() {
  const pathname = usePathname();

  if (pathname === '/login') return null;

  const navItems = [
    { name: 'Beranda', href: '/', icon: LayoutDashboard },
    { name: 'Buku', href: '/books', icon: BookOpen },
    { name: 'Kajian', href: '/kajian', icon: Mic },
    { name: 'Quotes', href: '/quotes', icon: MessageSquare },
    { name: 'Todo', href: '/todos', icon: ListTodo },
    { name: 'Ideas', href: '/ideas', icon: Lightbulb },
    { name: 'Profile', href: '/profile', icon: User },
  ];

  return (
    // Tambahkan pb-3 dan pt-2 agar ada ruang ekstra di bawah dan atas
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-2 pb-3 pt-2">
      {/* Beri tinggi tetap (h-12) agar pergeseran ikon lebih presisi */}
      <div className="mx-auto flex max-w-md justify-between items-center h-12">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-1 flex-col items-center justify-center h-full transition-all duration-300"
            >
              {/* Ikon ditarik lebih ke atas dengan -translate-y-2 */}
              <div 
                className={`transition-all duration-300 ${
                  isActive 
                    ? 'text-blue-600 dark:text-blue-300 -translate-y-2' 
                    : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300'
                }`}
              >
                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              
              {/* Teks diatur absolute di bawah agar tidak mengganggu layout ikon */}
              {isActive && (
                <span className="absolute bottom-0 text-[10px] font-bold tracking-wide text-blue-600 dark:text-blue-300">
                  {item.name}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}