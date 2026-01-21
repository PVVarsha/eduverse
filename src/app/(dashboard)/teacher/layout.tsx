"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Users,
    BookOpen,
    MessageSquare,
    Settings,
    LogOut
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export default function TeacherLayout({ children }: { children: ReactNode }) {
    const pathname = usePathname();

    const navItems = [
        { name: "Overview", href: "/teacher/dashboard", icon: <LayoutDashboard size={20} /> },
        { name: "Students", href: "/teacher/students", icon: <Users size={20} /> },
        { name: "Assignments", href: "/teacher/assignments", icon: <BookOpen size={20} /> },
        { name: "Settings", href: "/teacher/settings", icon: <Settings size={20} /> },
    ];

    const handleLogout = async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        window.location.href = "/teacher/login"; // Hard refresh for clean state
    };

    return (
        <div className="flex h-screen bg-slate-50 font-sans text-slate-900">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm z-20">
                {/* ... existing header code ... */}
                <div className="p-6 border-b border-slate-100 flex items-center gap-3">
                    <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center text-white shadow-md">
                        <Users size={24} />
                    </div>
                    <div>
                        <h1 className="font-bold text-lg leading-tight">EduAssist</h1>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Teacher Pro</p>
                    </div>
                </div>

                <nav className="flex-1 p-4 space-y-1">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link key={item.href} href={item.href}>
                                <div className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm
                                    ${isActive
                                        ? "bg-teal-50 text-teal-700 font-bold"
                                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                    }`}>
                                    {item.icon}
                                    <span>{item.name}</span>
                                </div>
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-slate-100">
                    <Button variant="ghost" onClick={handleLogout} className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50 gap-2">
                        <LogOut size={18} />
                        Log Out
                    </Button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto relative">
                {children}
            </main>
        </div>
    );
}
