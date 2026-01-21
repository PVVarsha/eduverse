"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, BookOpen, Users, TrendingDown, Sun, MessageSquare } from "lucide-react";
import { Chatbot } from "@/components/teacher/Chatbot";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const dynamic = "force-dynamic";

export default function TeacherDashboard() {
    const supabase = createClient();
    const [selectedClassId, setSelectedClassId] = useState<string>("default");
    const [queries, setQueries] = useState<any[]>([]);

    const [teacherProfile, setTeacherProfile] = useState<{ is_admin: boolean, subject_specialty: string, name: string } | null>(null);
    const [isMounted, setIsMounted] = useState(false);
    const [chatTrigger, setChatTrigger] = useState<string>("");

    useEffect(() => {
        setIsMounted(true);
        const fetchProfile = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                let { data } = await supabase.from('teachers').select('is_admin, subject_specialty, name').eq('id', user.id).single();

                // RESTORE LOCAL BEHAVIOR: Robust Fix
                // If DB is missing profile or has "General" (likely due to demo env), 
                // force the correct specialty based on email compatibility.
                if (user.email) {
                    const emailLower = user.email.toLowerCase();
                    let inferredSpecialty = "General";
                    if (emailLower.includes("math")) inferredSpecialty = "Mathematics";
                    else if (emailLower.includes("science")) inferredSpecialty = "Science";
                    else if (emailLower.includes("english")) inferredSpecialty = "English";

                    if (!data) {
                        data = {
                            is_admin: true,
                            subject_specialty: inferredSpecialty,
                            name: user.email.split('@')[0].toUpperCase() + " Teacher"
                        };
                    } else if (inferredSpecialty !== "General") {
                        // Override DB if we know better from the email
                        data.subject_specialty = inferredSpecialty;
                    }

                    // Force update if "General" is persistent
                    if (data.subject_specialty === "General" && inferredSpecialty !== "General") {
                        data.subject_specialty = inferredSpecialty;
                    }

                    // DEBUG: Show user what mode they are in
                    if (inferredSpecialty !== "General") {
                        toast.success(`Demo Mode Active: ${inferredSpecialty}`);
                    }
                }
                setTeacherProfile(data);
            }
        };
        fetchProfile();
    }, []);

    // Dynamic Content Generators
    const getSubjectFocus = (subject: string = "General") => {
        switch (subject) {
            case "Mathematics": return { tip: "Use visual aids to explain proper fractions vs improper fractions.", focus: "Fractions & Decimals" };
            case "Science": return { tip: "Demonstrate the water cycle using a simple kettle and ice experiment.", focus: "States of Matter" };
            case "English": return { tip: "Encourage students to use at least 3 new adjectives in their story.", focus: "Creative Writing" };
            default: return { tip: "Review yesterday's homework and address common mistakes.", focus: "General Review" };
        }
    };

    const getBriefingText = (subject: string = "General") => {
        switch (subject) {
            case "Mathematics": return "Yesterday's session on 'Subtraction' showed mixed results. While 15 students mastered 'Zero Borrowing', 5 students struggled significantly with the concept. Recommended focus: Visual aids for borrowing.";
            case "Science": return "Most students understood 'Photosynthesis', but 30% confused it with 'Respiration'. A quick diagram review is advised before moving to 'Plant Parts'.";
            case "English": return "Creative writing submissions were strong. However, punctuation usage (commas vs periods) needs reinforcement. 4 students submitted incomplete drafts.";
            default: return "Class engagement is steady. Attendance usage is 98%. No major behavioral incidents reported yesterday.";
        }
    };

    const currentInsights = getSubjectFocus(teacherProfile?.subject_specialty);
    const currentBriefing = getBriefingText(teacherProfile?.subject_specialty);

    // Active Concerns (Demo Data)
    const strugglingStudents = [
        { id: "s1", name: "Rohan Gupta", score: 45, issue: teacherProfile?.subject_specialty === "Mathematics" ? "Zero Borrowing" : "Concept Recall" },
        { id: "s2", name: "Amit Sharma", score: 50, issue: teacherProfile?.subject_specialty === "Mathematics" ? "Calculation Speed" : "Vocabulary" },
        { id: "s3", name: "Priya Singh", score: 42, issue: "Focus" },
    ];

    useEffect(() => {
        fetchQueries();
    }, [selectedClassId]);

    const fetchQueries = async () => {
        const { data } = await supabase.from('student_queries')
            .select('*, students(name)')
            .eq('status', 'Pending')
            .order('created_at', { ascending: false });
        setQueries(data || []);
    };

    const handleResolveQuery = async (id: string) => {
        await supabase.from('student_queries').update({ status: 'Answered' }).eq('id', id);
        toast.success("Query marked as resolved");
        fetchQueries();
    }

    if (!isMounted) return null;

    return (
        <div className="h-screen overflow-hidden bg-slate-50 flex flex-col font-sans text-slate-900">

            {/* Header */}
            <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
                <div className="flex items-center gap-2">
                    <div className="bg-teal-600 p-2 rounded-lg text-white">
                        <BookOpen size={24} />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold leading-tight">EduAssist Teacher</h1>
                        <p className="text-xs text-slate-500 font-medium">Strategist Dashboard</p>
                    </div>
                </div>

                <div className="w-64">
                    <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                        <SelectTrigger className="w-full bg-slate-100 border-0 focus:ring-teal-500">
                            <SelectValue placeholder="Select Class" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="default">Grade 4B - Maths</SelectItem>
                            <SelectItem value="c2">Grade 5A - Science</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </header>

            <div className="flex-1 flex overflow-hidden">

                {/* Main Dashboard Area */}
                <main className="flex-1 p-8 overflow-y-auto space-y-8">

                    {/* DAILY TRAINING CARD (New Feature) */}
                    <section>
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-800">
                            <BookOpen className="text-teal-600" /> Daily Lesson Prep
                        </h2>
                        <Card className="bg-gradient-to-r from-teal-50 to-emerald-50 border-teal-200">
                            <CardContent className="p-6 flex justify-between items-center">
                                <div>
                                    <h3 className="font-bold text-teal-900 text-lg mb-1">Today's Focus: {currentInsights.focus}</h3>
                                    <p className="text-teal-700 max-w-2xl">{currentInsights.tip}</p>
                                </div>
                                <Button
                                    className="bg-teal-600 text-white hover:bg-teal-700 shadow-md"
                                    onClick={() => setChatTrigger(`I need to teach a class about ${currentInsights.focus}. Please guide me with a lesson plan and key concepts.`)}
                                >
                                    Start Class Mode
                                </Button>
                            </CardContent>
                        </Card>
                    </section>

                    {/* Morning Briefing */}
                    <section>
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <Sun className="text-orange-500" /> Morning Briefing
                        </h2>
                        <Card className="bg-white border-l-4 border-l-orange-500 shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-xl">AI Insights for {new Date().toLocaleDateString()}</CardTitle>
                                <CardDescription>Subject: <span className="font-bold text-slate-800">{teacherProfile?.subject_specialty || "General"}</span></CardDescription>
                            </CardHeader>
                            <CardContent>
                                <p className="text-slate-700 leading-relaxed text-lg">
                                    {currentBriefing}
                                </p>
                            </CardContent>
                        </Card>
                    </section>

                    {/* QUERIES SECTION */}
                    <section>
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-indigo-900">
                            <Users size={20} className="text-indigo-600" /> Student Queries
                        </h2>
                        {queries.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {queries.map(q => (
                                    <Card key={q.id} className="border-l-4 border-l-indigo-500 shadow-sm relative overflow-hidden group">
                                        <CardContent className="p-4">
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-800">{q.students?.name}</span>
                                                    <Badge variant="outline" className="text-[10px]">{q.subject}</Badge>
                                                </div>
                                                <span className="text-[10px] text-slate-400">{new Date(q.created_at).toLocaleDateString()}</span>
                                            </div>
                                            <p className="text-sm text-slate-600 italic mb-4">"{q.query_text}"</p>
                                            <Button size="sm" variant="secondary" onClick={() => handleResolveQuery(q.id)} className="w-full text-xs font-bold">
                                                Mark Answered
                                            </Button>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        ) : (
                            <Card className="bg-slate-50 border-dashed border-2 border-slate-200 shadow-none">
                                <CardContent className="p-8 flex flex-col items-center justify-center text-center text-slate-400">
                                    <MessageSquare size={32} className="mb-2 opacity-50" />
                                    <p className="text-sm font-medium">No pending queries</p>
                                    <p className="text-xs">Students can ask questions from their dashboard.</p>
                                </CardContent>
                            </Card>
                        )}
                    </section>

                    {/* Struggling Students */}
                    <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div>
                            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-red-600">
                                <AlertCircle /> Needs Attention
                            </h2>
                            <Card className="shadow-sm">
                                <CardContent className="p-0">
                                    {strugglingStudents.map((student, i) => (
                                        <div key={student.id} className="flex items-center justify-between p-4 border-b last:border-0 hover:bg-slate-50 transition-colors">
                                            <div className="flex items-center gap-4">
                                                <Avatar>
                                                    <AvatarFallback className="bg-red-100 text-red-700 font-bold">{student.name.charAt(0)}</AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <p className="font-semibold text-slate-900">{student.name}</p>
                                                    <p className="text-xs text-red-500 font-medium">Issue: {student.issue}</p>
                                                </div>
                                            </div>
                                            <Badge variant="destructive" className="flex gap-1 items-center">
                                                <TrendingDown size={12} /> {student.score}%
                                            </Badge>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        </div>

                        <div>
                            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-700">
                                <Users /> Quick Actions
                            </h2>
                            <div className="grid grid-cols-2 gap-4">
                                <Link href="/teacher/assignments">
                                    <Card className="bg-teal-50 border-teal-200 hover:shadow-md transition-all cursor-pointer h-full">
                                        <CardContent className="flex flex-col items-center justify-center p-6 text-center h-full">
                                            <BookOpen className="text-teal-600 mb-2" size={32} />
                                            <span className="font-bold text-teal-800">Assign Homework</span>
                                        </CardContent>
                                    </Card>
                                </Link>
                                <Link href="/teacher/students">
                                    <Card className="bg-indigo-50 border-indigo-200 hover:shadow-md transition-all cursor-pointer h-full">
                                        <CardContent className="flex flex-col items-center justify-center p-6 text-center h-full">
                                            <Users className="text-indigo-600 mb-2" size={32} />
                                            <span className="font-bold text-indigo-800">Review Class</span>
                                        </CardContent>
                                    </Card>
                                </Link>
                            </div>
                        </div>
                    </section>

                </main>

                {/* Chatbot Sidebar */}
                <aside className="w-[320px] border-l border-slate-200 bg-white flex flex-col shadow-lg z-20">
                    <Chatbot selectedClassId={selectedClassId} triggerMessage={chatTrigger} />
                </aside>

            </div>
        </div>
    );
}
