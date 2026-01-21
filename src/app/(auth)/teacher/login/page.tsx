"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BookOpen, Lock, Mail, Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const dynamic = "force-dynamic";

export default function TeacherLoginPage() {
    const supabase = createClient();
    const router = useRouter();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setLoading(true);

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            toast.error(error.message);
            setLoading(false);
        } else {
            toast.success("Welcome back!");
            router.refresh();
            // Force a hard navigation to ensure middleware cookies are respected
            window.location.href = "/teacher/dashboard";
        }
    };

    const handleDemoLogin = async () => {
        setLoading(true);
        // Try to login with demo credentials
        const { error } = await supabase.auth.signInWithPassword({
            email: "teacher@sahayak.com",
            password: "password123"
        });

        if (error) {
            // If demo user doesn't exist, try to create it (Sign Up)
            if (error.message.includes("Invalid login")) {
                const { error: signUpError } = await supabase.auth.signUp({
                    email: "teacher@sahayak.com",
                    password: "password123",
                });

                if (signUpError) {
                    toast.error("Could not create demo user. " + signUpError.message);
                } else {
                    toast.success("Demo Account Created & Logs In!");
                    router.refresh();
                    window.location.href = "/teacher/dashboard";
                }
            } else {
                toast.error(error.message);
            }
        } else {
            router.refresh();
            window.location.href = "/teacher/dashboard";
        }
        // Loading stays true until redirect happens

    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 relative">
            <Button variant="ghost" className="absolute top-4 left-4" onClick={() => router.push("/")}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Home
            </Button>
            <Card className="max-w-md w-full border-t-4 border-t-teal-600 shadow-lg">
                <CardHeader className="text-center pb-2">
                    <div className="mx-auto w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center text-teal-700 mb-4">
                        <BookOpen size={24} />
                    </div>
                    <CardTitle className="text-2xl font-bold text-slate-900">EduAssist Teacher</CardTitle>
                    <CardDescription>Log in to access your classroom dashboard</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-6">
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 text-sm text-blue-800">
                        <p className="font-bold mb-2">🎓 Demo Teacher Credentials:</p>
                        <ul className="space-y-1 list-disc pl-4">
                            <li><strong>Admin (English):</strong> english@eduassist.com / password123</li>
                            <li><strong>Math:</strong> math@eduassist.com / password123</li>
                            <li><strong>Science:</strong> science@eduassist.com / password123</li>
                        </ul>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-2.5 text-slate-400" size={18} />
                                <Input
                                    type="email"
                                    placeholder="name@school.com"
                                    className="pl-10"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-2.5 text-slate-400" size={18} />
                                <Input
                                    type="password"
                                    placeholder="••••••••"
                                    className="pl-10"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>
                        </div>
                        <Button type="submit" disabled={loading} className="w-full bg-teal-600 hover:bg-teal-700 font-bold h-11">
                            {loading ? <Loader2 className="animate-spin" /> : "Sign In"}
                        </Button>
                    </form>

                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-white px-2 text-slate-500">Or continue with</span>
                        </div>
                    </div>

                    <Button variant="outline" onClick={handleDemoLogin} disabled={loading} className="w-full border-slate-200 hover:bg-slate-50 text-slate-600 font-medium">
                        Use Demo Account
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
