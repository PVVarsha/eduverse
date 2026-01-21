"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, CheckCircle2, AlertCircle, FileText, UploadCloud, BrainCircuit, Sparkles, User, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export default function StudentAssignments() {
    const supabase = createClient();
    const router = useRouter();

    const [assignments, setAssignments] = useState<any[]>([]);
    const [submissions, setSubmissions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        // Assuming user or cookie logic. For now, fetch ALL class assignments.

        // 1. Fetch Assignments
        const { data: output } = await supabase
            .from('assignments')
            .select('*')
            .order('due_date', { ascending: true });

        if (output) setAssignments(output);

        // 2. Fetch My Submissions (Mocked ID for now if no auth user, or use cookie logic)
        // Ideally we used the cookie logic from Home. 
        // For this page, we'll assume we can use the same cookie logic or just fetch all for demo if needed.
        // Let's rely on the global context or cookie if possible.
        const studentId = document.cookie.split('; ').find(row => row.startsWith('student_session='))?.split('=')[1];

        if (studentId) {
            const { data: subs } = await supabase
                .from('assignment_submissions')
                .select('*')
                .eq('student_id', studentId);
            setSubmissions(subs || []);
        }

        setLoading(false);
    };

    const getStatus = (assignmentId: string) => {
        const sub = submissions.find(s => s.assignment_id === assignmentId);
        if (sub) return 'completed';
        return 'pending';
    };

    const handleStart = (assignment: any) => {
        if (assignment.type === 'quiz') {
            // Navigate to Quiz Runner
            router.push(`/student/assignments/quiz/${assignment.id}`);
        } else {
            // Open Upload Dialog (Not implemented yet)
            toast.info("Upload feature coming soon!");
        }
    };

    const pending = assignments.filter(a => getStatus(a.id) === 'pending');
    const completed = assignments.filter(a => getStatus(a.id) === 'completed');

    if (loading) return <div className="p-8 text-center text-slate-400">Loading your mission log...</div>;

    return (
        <div className="max-w-4xl mx-auto p-6 space-y-6">
            <header className="mb-6">
                <h1 className="text-3xl font-black text-slate-800">Mission Log</h1>
                <p className="text-slate-500 font-medium">Complete your missions to earn XP!</p>
            </header>

            <Tabs defaultValue="todo" className="w-full">
                <TabsList className="grid w-full grid-cols-2 bg-slate-100 p-1 rounded-xl">
                    <TabsTrigger value="todo" className="rounded-lg font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm">To Do ({pending.length})</TabsTrigger>
                    <TabsTrigger value="done" className="rounded-lg font-bold data-[state=active]:bg-white data-[state=active]:shadow-sm">Completed ({completed.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="todo" className="space-y-4 mt-6">
                    {pending.map(a => (
                        <Card key={a.id} className="border-2 border-slate-100 hover:border-indigo-100 transition-colors shadow-sm">
                            <CardContent className="p-6 flex items-center justify-between">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                        <Badge variant="outline" className="bg-slate-50 border-slate-200 text-slate-600">
                                            {a.subject}
                                        </Badge>
                                        <Badge className={`
                                            ${a.type === 'quiz' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'} hover:bg-opacity-80
                                        `}>
                                            {a.type === 'quiz' ? <BrainCircuit size={12} className="mr-1" /> : <FileText size={12} className="mr-1" />}
                                            {a.type?.toUpperCase()}
                                        </Badge>
                                        {a.type === 'quiz' && (
                                            a.syllabus_topic ? (
                                                <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 border border-indigo-200">
                                                    <Sparkles size={12} className="mr-1" /> AI Generated
                                                </Badge>
                                            ) : (
                                                <Badge variant="secondary" className="bg-slate-100 text-slate-700 border border-slate-200">
                                                    <User size={12} className="mr-1" /> Teacher Assigned
                                                </Badge>
                                            )
                                        )}
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-800">{a.title}</h3>
                                    <div className="flex items-center gap-4 text-sm text-slate-400 font-medium">
                                        <span className="flex items-center gap-1"><Clock size={14} /> Due: {new Date(a.due_date).toLocaleDateString()}</span>
                                        {a.time_limit > 0 && <span className="text-orange-400 flex items-center gap-1"><AlertCircle size={14} /> {a.time_limit} mins</span>}
                                    </div>
                                </div>
                                <Button onClick={() => handleStart(a)} className="h-12 px-6 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 shadow-md">
                                    {a.type === 'quiz' ? 'Start Quiz' : 'Upload Work'}
                                </Button>
                            </CardContent>
                        </Card>
                    ))}
                    {pending.length === 0 && <div className="text-center py-12 text-slate-400">No active missions! 🎉</div>}
                </TabsContent>

                <TabsContent value="done" className="space-y-4 mt-6">
                    {completed.map(a => (
                        <Card key={a.id} className="bg-slate-50 border-slate-100 opacity-80">
                            <CardContent className="p-6 flex items-center justify-between">
                                <div>
                                    <h3 className="text-lg font-bold text-slate-700 line-through decoration-indigo-500 decoration-2">{a.title}</h3>
                                    <p className="text-sm text-slate-400">Completed</p>
                                </div>
                                <CheckCircle2 className="text-green-500" size={24} />
                            </CardContent>
                        </Card>
                    ))}
                </TabsContent>
            </Tabs>
        </div>
    );
}
