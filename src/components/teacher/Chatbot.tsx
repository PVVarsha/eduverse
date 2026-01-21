"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Sparkles, User, Bot, Loader2, Mic, MicOff } from "lucide-react";
import clsx from "clsx";
import ReactMarkdown from "react-markdown";
import { createClient } from "@/lib/supabase/client";

interface Message {
    role: "user" | "assistant";
    content: string;
}



// Add global types for Web Speech API
declare global {
    interface Window {
        SpeechRecognition: any;
        webkitSpeechRecognition: any;
    }
}

export function Chatbot({ selectedClassId, triggerMessage }: { selectedClassId: string, triggerMessage?: string }) {
    const supabase = createClient();
    const [userId, setUserId] = useState<string>("");

    const [messages, setMessages] = useState<Message[]>([
        { role: "assistant", content: "Hello! I'm your teaching assistant. I have access to your syllabus and student performance data. How can I help you today?" }
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef<any>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const hasTriggered = useRef(false);

    // Auto-trigger message effect
    useEffect(() => {
        if (triggerMessage && !hasTriggered.current && !loading) {
            hasTriggered.current = true;
            processMessage(triggerMessage);
        }
        // Reset trigger ref if message clears (optional, depends on parent behavior)
        if (!triggerMessage) {
            hasTriggered.current = false;
        }
    }, [triggerMessage]);

    const processMessage = async (msgText: string) => {
        const userMsg = { role: "user" as const, content: msgText };
        setMessages(prev => [...prev, userMsg]);
        setLoading(true);

        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                body: JSON.stringify({
                    message: userMsg.content,
                    role: 'teacher',
                    classId: selectedClassId,
                    userId: userId
                })
            });
            const data = await res.json();
            setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
        } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, { role: "assistant", content: "Sorry, connection error." }]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const getUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) setUserId(user.id);
        };
        getUser();
    }, []);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSend = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!input.trim() || loading) return;
        const txt = input;
        setInput("");
        await processMessage(txt);
    };

    const toggleListening = () => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert("Your browser does not support voice input. Please use Chrome or Edge.");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = "en-US";

        recognition.onstart = () => setIsListening(true);

        recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setInput((prev) => prev + (prev ? " " : "") + transcript);
        };

        recognition.onerror = (event: any) => {
            console.error("Speech recognition error", event.error);
            setIsListening(false);
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognitionRef.current = recognition;
        recognition.start();
    };

    return (
        <div className="flex flex-col h-full bg-slate-50 border-l border-slate-200 shadow-xl">
            <div className="p-4 bg-white border-b border-slate-100 flex items-center gap-2 shadow-sm">
                <div className="bg-teal-100 p-2 rounded-lg text-teal-700">
                    <Sparkles size={20} />
                </div>
                <div>
                    <h3 className="font-bold text-slate-800">AI Co-Pilot</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Context Aware</p>
                </div>
            </div>

            <div className="flex-1 p-4 overflow-y-auto" ref={scrollRef}>
                <div className="space-y-4">
                    {messages.map((m, i) => (
                        <div key={i} className={clsx("flex gap-3", m.role === "user" ? "flex-row-reverse" : "flex-row")}>
                            <div className={clsx(
                                "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                                m.role === "user" ? "bg-slate-200 text-slate-600" : "bg-teal-600 text-white"
                            )}>
                                {m.role === "user" ? <User size={14} /> : <Bot size={14} />}
                            </div>
                            <div className={clsx(
                                "p-3 rounded-2xl text-sm max-w-[85%] shadow-sm leading-relaxed",
                                m.role === "user"
                                    ? "bg-white border border-slate-100 text-slate-800 rounded-tr-none"
                                    : "bg-teal-50 border border-teal-100 text-slate-800 rounded-tl-none"
                            )}>
                                <div className="prose prose-sm max-w-none text-slate-800">
                                    <ReactMarkdown>
                                        {m.content}
                                    </ReactMarkdown>
                                </div>
                            </div>
                        </div>
                    ))}
                    {loading && (
                        <div className="flex gap-3">
                            <div className="w-8 h-8 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0">
                                <Bot size={14} />
                            </div>
                            <div className="bg-teal-50 p-3 rounded-2xl rounded-tl-none flex items-center gap-2 text-teal-700">
                                <Loader2 size={14} className="animate-spin" />
                                <span className="text-xs font-bold">Analyzing data...</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-100">
                <form onSubmit={handleSend} className="flex gap-2 items-center">
                    <div className="relative z-50">
                        <Button
                            type="button"
                            variant="secondary"
                            size="icon"
                            onClick={toggleListening}
                            className={clsx(
                                "h-10 w-10 shrink-0 rounded-full border shadow-sm mr-2 flex items-center justify-center transition-all duration-300",
                                isListening
                                    ? "bg-red-50 text-red-600 border-red-200 hover:bg-red-100 scale-110"
                                    : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-teal-600"
                            )}
                            title={isListening ? "Listening... Click to stop" : "Use Voice Input"}
                        >
                            <Mic size={20} className={clsx(isListening && "animate-pulse")} />
                        </Button>
                    </div>
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask about students, syllabus..."
                        className="bg-slate-50 border-slate-200 focus:ring-teal-500 flex-1"
                    />
                    <Button type="submit" disabled={loading || !input.trim()} className="bg-teal-600 hover:bg-teal-700 text-white shrink-0">
                        <Send size={18} />
                    </Button>
                </form>
            </div>
        </div>
    );
}
