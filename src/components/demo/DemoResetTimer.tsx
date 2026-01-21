"use client";

import { useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export function DemoResetTimer() {
    const RESET_INTERVAL_MS = 15 * 60 * 1000; // 15 Minutes
    const [timeLeft, setTimeLeft] = useState(RESET_INTERVAL_MS);

    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1000) {
                    triggerReset();
                    return RESET_INTERVAL_MS;
                }
                return prev - 1000;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    const triggerReset = async () => {
        toast.info("🧹 Auto-Resetting Demo Data...");
        try {
            await fetch("/api/demo/reset", { method: "POST" });
            toast.success("✨ Demo Reset Complete!");
            window.location.reload();
        } catch (e) {
            console.error("Reset failed", e);
        }
    };

    const minutes = Math.floor(timeLeft / 60000);
    const seconds = Math.floor((timeLeft % 60000) / 1000);

    return (
        <div className="fixed bottom-4 right-4 z-50 bg-black/80 text-white px-3 py-2 rounded-full text-xs font-mono flex items-center gap-2 shadow-lg backdrop-blur-sm hover:bg-black transition-colors cursor-help" title="Demo auto-resets to keep data clean">
            <RefreshCw size={12} className="animate-spin-slow" />
            <span>Reset in {minutes}:{seconds.toString().padStart(2, '0')}</span>
        </div>
    );
}
