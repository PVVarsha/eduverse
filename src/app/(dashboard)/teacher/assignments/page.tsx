"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Plus, Sparkles, Calendar, Book, Trash2, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default function AssignmentsPage() {
    const supabase = createClient();

    const [assignments, setAssignments] = useState<any[]>([]);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    // Form State
    const [title, setTitle] = useState("");
    const [subject, setSubject] = useState("Mathematics");
    const [dueDate, setDueDate] = useState("");
    const [useAI, setUseAI] = useState(true);
    const [aiTopic, setAiTopic] = useState("");

    // New Fields
    const [type, setType] = useState("quiz");
    const [timeLimit, setTimeLimit] = useState(0);

    // Teacher Profile
    const [teacherProfile, setTeacherProfile] = useState<{ is_admin: boolean, subject_specialty: string } | null>(null);

    useEffect(() => {
        const loadProfile = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                const { data } = await supabase.from('teachers').select('is_admin, subject_specialty').eq('id', user.id).single();
                setTeacherProfile(data);
                if (data && !data.is_admin && data.subject_specialty) {
                    setSubject(data.subject_specialty);
                }
            }
        };
        loadProfile();
    }, []);

    useEffect(() => {
        if (teacherProfile) fetchAssignments();
    }, [teacherProfile]);

    const fetchAssignments = async () => {
        let query = supabase.from('assignments').select('*').order('created_at', { ascending: false });

        // Filter by Subject Specialty if NOT Admin
        if (teacherProfile && !teacherProfile.is_admin && teacherProfile.subject_specialty) {
            query = query.eq('subject', teacherProfile.subject_specialty);
        }

        const { data } = await query;
        setAssignments(data || []);
    };

    const handleCreateWrapper = async () => {
        setLoading(true);
        try {
            if (useAI) {
                // Call AI Generator
                const res = await fetch("/api/teacher/generate-assignment", {
                    method: "POST",
                    body: JSON.stringify({
                        subject,
                        topic: aiTopic,
                        classId: 'default', // Mocked
                        type // Pass type
                    })
                });
                const data = await res.json();

                if (!res.ok) throw new Error(data.error || "Generation failed");

                // Save basic assignment record
                const assignmentId = await createAssignmentRecord(data.title);

                // If Questions exist (Quiz), save them
                if (data.questions && data.questions.length > 0 && assignmentId) {
                    const questionsToInsert = data.questions.map((q: any) => ({
                        assignment_id: assignmentId,
                        question_text: q.question_text,
                        options: q.options,
                        correct_answer: q.correct_answer,
                        points: q.points || 10
                    }));

                    const { error: qError } = await supabase.from('assignment_questions').insert(questionsToInsert);
                    if (qError) throw new Error("Failed to save questions: " + qError.message);
                }

                toast.success(`Generated: ${data.title}`);

            } else {
                await createAssignmentRecord(title);
            }
            fetchAssignments();
            setOpen(false);
        } catch (e: any) {
            toast.error(e.message);
        } finally {
            setLoading(false);
        }
    };

    const createAssignmentRecord = async (finalTitle: string) => {
        const { data, error } = await supabase.from('assignments').insert({
            class_id: 'default',
            subject: subject,
            title: finalTitle,
            due_date: dueDate || new Date().toISOString(),
            status: 'Pending',
            type: type,
            time_limit: timeLimit,
            syllabus_topic: useAI ? aiTopic : null
        }).select().single();

        if (error) throw error;
        return data.id;
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Delete assignment?")) return;
        await supabase.from('assignments').delete().eq('id', id);
        fetchAssignments();
    }

    return (
        <div className="max-w-6xl mx-auto p-8 space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Assignments</h1>
                    <p className="text-slate-500">Manage daily tasks and AI-generated quizzes</p>
                </div>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogTrigger asChild>
                        <Button className="bg-teal-600 hover:bg-teal-700 text-white font-bold gap-2 shadow-sm">
                            <Plus size={18} /> Create New
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Create Assignment</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <div className="flex items-center gap-2">
                                    <Sparkles className={`transition-colors ${useAI ? 'text-teal-500' : 'text-slate-300'}`} size={20} />
                                    <span className="text-sm font-medium">Use AI Generator</span>
                                </div>
                                <Switch checked={useAI} onCheckedChange={setUseAI} />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase">Subject</label>
                                <Select value={subject} onValueChange={setSubject}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Mathematics">Mathematics</SelectItem>
                                        <SelectItem value="Science">Science</SelectItem>
                                        <SelectItem value="English">English</SelectItem>
                                        <SelectItem value="History">History</SelectItem>
                                        <SelectItem value="Geography">Geography</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {useAI ? (
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Topic / Chapter</label>
                                    <Input
                                        placeholder="e.g. Chapter 3: Solar System"
                                        value={aiTopic}
                                        onChange={(e) => setAiTopic(e.target.value)}
                                    />
                                    <p className="text-[10px] text-slate-400">The AI will check the updated Syllabus for this topic.</p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Title</label>
                                    <Input
                                        placeholder="Assignment Name"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Type</label>
                                    <Select value={type} onValueChange={setType}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="quiz">Quiz (AI / Manual)</SelectItem>
                                            <SelectItem value="essay">Essay</SelectItem>
                                            <SelectItem value="pdf">PDF Upload</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {type === 'quiz' && (
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-500 uppercase">Time Limit (mins)</label>
                                        <Input
                                            type="number"
                                            placeholder="0 = No Limit"
                                            value={timeLimit}
                                            onChange={(e) => setTimeLimit(Number(e.target.value))}
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase">Due Date</label>
                                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                            </div>

                            <Button onClick={handleCreateWrapper} disabled={loading} className="w-full bg-teal-600 hover:bg-teal-700 font-bold">
                                {loading && <Loader2 className="animate-spin mr-2" size={16} />}
                                {useAI ? "Generat & Assign" : "Create Assignment"}
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {assignments.map(a => (
                    <Card key={a.id} className="hover:shadow-md transition-shadow group relative">
                        <Button variant="ghost" size="icon" className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity" onClick={() => handleDelete(a.id)}>
                            <Trash2 size={16} />
                        </Button>
                        <CardHeader>
                            <div className="flex justify-between items-start mb-2">
                                <Badge variant="outline" className="bg-slate-50">{a.subject}</Badge>
                                <span className="text-xs font-medium text-slate-400 flex items-center gap-1">
                                    <Calendar size={12} /> {new Date(a.due_date).toLocaleDateString()}
                                </span>
                            </div>
                            <CardTitle className="text-lg leading-tight">{a.title}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-2 text-sm text-slate-500">
                                <Book size={16} />
                                <span>Active for Grade 4B</span>
                            </div>
                        </CardContent>
                    </Card>
                ))}

                {assignments.length === 0 && (
                    <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                        <Book size={48} className="mb-4 opacity-20" />
                        <p>No assignments yet.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
