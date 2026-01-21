"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { TrendingUp, FileText, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import ClassPerformance from "@/components/teacher/ClassPerformance";

export const dynamic = "force-dynamic";

export default function StudentsPage() {
    const supabase = createClient();

    const [students, setStudents] = useState<any[]>([]);
    const [selectedStudent, setSelectedStudent] = useState<any>(null);
    const [studentLogs, setStudentLogs] = useState<any[]>([]);

    const [loading, setLoading] = useState(true);
    const [teacherProfile, setTeacherProfile] = useState<{ is_admin: boolean, subject_specialty: string } | null>(null);

    useEffect(() => {
        fetchStudents();
        fetchTeacherProfile();
    }, []);

    const fetchTeacherProfile = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
            const { data } = await supabase
                .from('teachers')
                .select('is_admin, subject_specialty')
                .eq('id', user.id)
                .single();
            setTeacherProfile(data);
        }
    };

    const fetchStudents = async () => {
        // Query students with aggregating logs would be ideal, but for MVP we fetch basic info
        // and calculate stats client side or assume aggregating fields exist
        const { data } = await supabase.from('students').select('*').order('name');
        setStudents(data || []);
        setLoading(false);
    };

    const handleViewStudent = async (student: any) => {
        setSelectedStudent(student);
        // Fetch logs for this student
        let query = supabase.from('student_logs')
            .select('*')
            .eq('student_id', student.id)
            .order('timestamp', { ascending: false })
            .limit(20);

        if (teacherProfile && !teacherProfile.is_admin && teacherProfile.subject_specialty) {
            query = query.eq('subject', teacherProfile.subject_specialty);
        }

        const { data } = await query;
        setStudentLogs(data || []);
    };

    // Calculate mock accuracy for list view based on available data or field
    const getVariant = (score: number) => {
        if (score >= 80) return "default"; // Greenish
        if (score >= 50) return "secondary"; // Yellowish
        return "destructive"; // Red
    };

    return (
        <div className="max-w-6xl mx-auto p-8 space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Student Analyst</h1>
                <p className="text-slate-500">Academic performance and behavioral insights</p>
            </div>

            <ClassPerformance />

            <Card className="border shadow-sm">
                <CardHeader>
                    <CardTitle>Class Roster (Grade 4B)</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Streak</TableHead>
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {students.map(s => (
                                <TableRow key={s.id} className="cursor-pointer hover:bg-slate-50" onClick={() => handleViewStudent(s)}>
                                    <TableCell className="font-medium flex items-center gap-3">
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback className="bg-slate-100 text-slate-600 font-bold">{s.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        {s.name}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className={s.streak_count > 0 ? "text-green-600 bg-green-50 border-green-200" : "text-slate-500"}>
                                            {s.streak_count > 0 ? "Active" : "Inactive"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1">
                                            <TrendingUp size={14} className="text-slate-400" />
                                            {s.streak_count} Days
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button size="sm" variant="ghost">View Profile</Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Student Detail Modal */}
            <Dialog open={!!selectedStudent} onOpenChange={(open) => !open && setSelectedStudent(null)}>
                <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-xl">
                            <Avatar>
                                <AvatarFallback>{selectedStudent?.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            {selectedStudent?.name}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="flex-1 overflow-hidden flex flex-col gap-6">
                        {/* Stats Row */}
                        <div className="grid grid-cols-3 gap-4">
                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
                                <div className="text-xs font-bold text-slate-400 uppercase">Total Quests</div>
                                <div className="text-2xl font-black text-slate-800">{studentLogs.length}</div>
                            </div>
                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
                                <div className="text-xs font-bold text-slate-400 uppercase">Avg Accuracy</div>
                                <div className="text-2xl font-black text-teal-600">
                                    {studentLogs.length > 0
                                        ? Math.round(studentLogs.reduce((acc, l) => acc + (l.accuracy_score || 0), 0) / studentLogs.length)
                                        : 0}%
                                </div>
                            </div>
                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
                                <div className="text-xs font-bold text-slate-400 uppercase">Last Active</div>
                                <div className="text-lg font-bold text-slate-800">
                                    {selectedStudent?.last_active_date
                                        ? new Date(selectedStudent.last_active_date).toLocaleDateString()
                                        : "N/A"}
                                </div>
                            </div>
                        </div>

                        {/* Logs Timeline */}
                        <div className="flex-1 overflow-hidden flex flex-col">
                            <h4 className="font-bold text-sm text-slate-500 mb-3 flex items-center gap-2">
                                <FileText size={16} /> Recent Activity Logs
                            </h4>
                            <ScrollArea className="flex-1 pr-4">
                                <div className="space-y-4">
                                    {studentLogs.map((log) => (
                                        <div key={log.id} className="p-4 rounded-xl border border-slate-100 hover:border-slate-300 transition-colors">
                                            <div className="flex justify-between items-start mb-2">
                                                <Badge variant="outline" className="bg-white">{log.subject || "General"}</Badge>
                                                <span className="text-[10px] text-slate-400">{new Date(log.timestamp).toLocaleString()}</span>
                                            </div>

                                            <div className="mb-2">
                                                <span className="text-xs font-bold text-slate-400 block mb-1">TRANSCRIPT</span>
                                                <p className="text-slate-800 italic">"{log.voice_transcript}"</p>
                                            </div>

                                            <div className="bg-slate-50 p-3 rounded-lg text-sm">
                                                <span className="text-xs font-bold text-slate-400 block mb-1">AI FEEDBACK</span>
                                                <div className="flex items-start gap-2">
                                                    {(log.accuracy_score > 60)
                                                        ? <CheckCircle size={16} className="text-green-500 mt-0.5 shrink-0" />
                                                        : <XCircle size={16} className="text-red-500 mt-0.5 shrink-0" />
                                                    }
                                                    <p className="text-slate-600">{log.teacher_feedback}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {studentLogs.length === 0 && <p className="text-center text-slate-400 py-8">No specific activity recorded yet.</p>}
                                </div>
                            </ScrollArea>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
