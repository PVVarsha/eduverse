"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Save, BookOpen, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
    const supabase = createClient();

    // State
    const [selectedClassId, setSelectedClassId] = useState<string>("default");
    const [selectedSubject, setSelectedSubject] = useState<string>("Mathematics");
    const [syllabusText, setSyllabusText] = useState<string>("");
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);

    // Teacher Profile State
    const [teacherProfile, setTeacherProfile] = useState<{ is_admin: boolean, subject_specialty: string } | null>(null);

    const [isMounted, setIsMounted] = useState(false);

    // Class Configuration
    const classes = [
        { id: "default", name: "Grade 4B" },
        { id: "c2", name: "Grade 5A" }
    ];

    const subjects = ["Mathematics", "Science", "English", "Environment"];

    useEffect(() => {
        setIsMounted(true);
        const loadProfile = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                const { data } = await supabase.from('teachers').select('is_admin, subject_specialty').eq('id', user.id).single();
                setTeacherProfile(data);
                // Auto-select specialty if not admin
                if (data && !data.is_admin && data.subject_specialty) {
                    setSelectedSubject(data.subject_specialty);
                }
            }
        };
        loadProfile();
    }, []);

    useEffect(() => {
        fetchSyllabus();
    }, [selectedClassId, selectedSubject]);

    const fetchSyllabus = async () => {
        setFetching(true);
        const { data } = await supabase
            .from('syllabus')
            .select('content')
            .eq('class_id', selectedClassId)
            .eq('subject', selectedSubject)
            .single();

        if (data) {
            setSyllabusText(data.content);
        } else {
            setSyllabusText("");
        }
        setFetching(false);
    };


    const handleSave = async () => {
        setLoading(true);

        const { error } = await supabase
            .from('syllabus')
            .upsert({
                class_id: selectedClassId,
                subject: selectedSubject,
                content: syllabusText
            }, { onConflict: 'class_id, subject' });

        if (error) {
            console.error(error);
            toast.error("Failed to save syllabus.");
        } else {
            toast.success("Syllabus updated successfully!");
        }
        setLoading(false);
    };

    // Filter Subjects Logic
    const availableSubjects = teacherProfile?.is_admin
        ? ["Mathematics", "Science", "English", "Environment"]
        : (teacherProfile?.subject_specialty ? [teacherProfile.subject_specialty] : []);

    if (!isMounted) return null;

    return (
        <div className="max-w-4xl mx-auto p-8 space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Class Settings</h1>
                <p className="text-slate-500">Manage curriculum and configuration</p>
            </div>

            <Card className="border shadow-sm">
                <CardHeader className="bg-slate-50 border-b border-slate-100">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <BookOpen className="text-teal-600" />
                            <div>
                                <CardTitle className="text-lg">Syllabus Management</CardTitle>
                                <CardDescription>The AI uses this to generate assignments and quizzes.</CardDescription>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                                <SelectTrigger className="w-[140px] bg-white">
                                    <SelectValue placeholder="Class" />
                                </SelectTrigger>
                                <SelectContent>
                                    {classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                </SelectContent>
                            </Select>

                            <Select
                                value={selectedSubject}
                                onValueChange={setSelectedSubject}
                                disabled={!teacherProfile?.is_admin && availableSubjects.length === 1}
                            >
                                <SelectTrigger className="w-[140px] bg-white">
                                    <SelectValue placeholder="Subject" />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableSubjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                    <div className="flex justify-between items-center text-sm font-medium text-slate-700">
                        <span>Syllabus Content (Paste Chapters/Topics)</span>
                        {fetching && <span className="text-slate-400 text-xs animate-pulse">Loading...</span>}
                    </div>

                    <textarea
                        value={syllabusText}
                        onChange={(e) => setSyllabusText(e.target.value)}
                        placeholder={`Paste the ${selectedSubject} syllabus here...\n\nChapter 1: Numbers\n- Place value\n- Rounding off\n\nChapter 2: Addition\n- 4-digit addition...`}
                        className="w-full h-[400px] p-4 rounded-lg border border-slate-200 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 font-mono text-sm leading-relaxed resize-none bg-slate-50 focus:bg-white transition-all"
                    />

                    <div className="flex justify-between items-center bg-blue-50 text-blue-800 text-xs p-3 rounded-lg border border-blue-100">
                        <div className="flex items-center gap-2">
                            <AlertCircle size={14} />
                            <span>Tip: Be specific. List exact concepts so the AI can test them.</span>
                        </div>
                        <Button onClick={handleSave} disabled={loading} className="bg-teal-600 hover:bg-teal-700 text-white font-bold">
                            {loading ? "Saving..." : <><Save size={16} className="mr-2" /> Save Syllabus</>}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
