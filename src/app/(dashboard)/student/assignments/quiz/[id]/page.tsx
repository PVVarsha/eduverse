"use client";

import { useEffect, useState, use } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Timer, AlertTriangle, CheckCircle } from "lucide-react";

export default function QuizRunner({ params }: { params: Promise<{ id: string }> }) {
    const supabase = createClient();
    const router = useRouter();
    const { id } = use(params);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [assignment, setAssignment] = useState<any>(null);
    const [questions, setQuestions] = useState<any[]>([]);
    const [answers, setAnswers] = useState<Record<string, string>>({}); // question_id -> selected_option
    const [timeLeft, setTimeLeft] = useState<number | null>(null);

    // Initial Fetch
    useEffect(() => {
        const fetchQuiz = async () => {
            // 1. Get Assignment
            const { data: assign } = await supabase.from('assignments').select('*').eq('id', id).single();
            if (!assign) {
                toast.error("Assignment not found");
                router.push('/student/assignments');
                return;
            }
            setAssignment(assign);
            if (assign.time_limit > 0) setTimeLeft(assign.time_limit * 60);

            // 2. Get Questions
            const { data: qs } = await supabase.from('assignment_questions').select('*').eq('assignment_id', id);

            if (qs && qs.length > 0) {
                setQuestions(qs);
                setLoading(false);
            } else if (assign.syllabus_topic) {
                // Lazy Generate
                setLoading(true);
                toast.info("AI is crafting your quest... please wait!");

                try {
                    const res = await fetch('/api/student/generate-quiz-questions', {
                        method: 'POST',
                        body: JSON.stringify({
                            assignmentId: assign.id,
                            title: assign.title,
                            topic: assign.syllabus_topic,
                            subject: assign.subject
                        })
                    });
                    const genData = await res.json();
                    if (genData.success) {
                        // Fetch again to ensure ID consistency or just use returned
                        setQuestions(genData.questions.map((q: any, i: number) => ({ ...q, id: `gen_${i}` }))); // fast render
                    }
                } catch (e) {
                    toast.error("Failed to generate quest. Try again.");
                } finally {
                    setLoading(false);
                }
            } else {
                setQuestions([]);
                setLoading(false);
            }
        };
        fetchQuiz();
    }, [id, router]);

    // Timer Logic
    useEffect(() => {
        if (timeLeft === null || timeLeft <= 0) return;
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev === null || prev <= 1) {
                    clearInterval(timer);
                    handleSubmit(true); // Auto-submit
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [timeLeft]);

    const handleSelect = (qId: string, option: string) => {
        setAnswers(prev => ({ ...prev, [qId]: option }));
    };

    const calculateScore = () => {
        let score = 0;
        let totalPoints = 0;
        questions.forEach(q => {
            const points = q.points || 10;
            totalPoints += points;
            if (answers[q.id] === q.correct_answer) {
                score += points;
            }
        });
        return Math.round((score / (totalPoints || 1)) * 100); // Normalize to 100
    };

    const handleSubmit = async (auto = false) => {
        setSubmitting(true);
        if (auto) toast.info("Time's up! Submitting automatically...");

        const score = calculateScore();
        const studentId = document.cookie.split('; ').find(row => row.startsWith('student_session='))?.split('=')[1];

        // Save Submission
        const { error } = await supabase.from('assignment_submissions').insert({
            assignment_id: id,
            student_id: studentId, // Ideally validate this
            status: 'completed',
            score: score,
            content: JSON.stringify(answers), // Save raw answers too
            attempt_count: 1
        });

        if (error) {
            toast.error("Failed to submit. Try again.");
            setSubmitting(false);
        } else {
            toast.success(`Quiz Submitted! Score: ${score}/100`);
            router.push('/student/assignments');
        }
    };

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    if (loading) return <div className="p-12 text-center text-slate-500">Loading Quiz...</div>;

    const progress = (Object.keys(answers).length / questions.length) * 100;

    return (
        <div className="max-w-3xl mx-auto p-6 space-y-8 pb-20">
            {/* Header */}
            <div className="flex justify-between items-center sticky top-0 bg-white/90 backdrop-blur-md p-4 rounded-xl shadow-sm z-10 border border-slate-100">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">{assignment.title}</h1>
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">{questions.length} Questions</p>
                </div>
                {timeLeft !== null && (
                    <div className={`flex items-center gap-2 font-mono text-xl font-bold px-4 py-2 rounded-lg ${timeLeft < 60 ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-slate-100 text-slate-700'}`}>
                        <Timer size={20} />
                        {formatTime(timeLeft)}
                    </div>
                )}
            </div>

            <Progress value={progress} className="h-2" />

            {/* Questions */}
            <div className="space-y-8">
                {questions.map((q, idx) => (
                    <Card key={q.id} className="border-2 border-slate-100 shadow-sm">
                        <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                            <CardTitle className="text-lg font-medium leading-relaxed">
                                <span className="text-slate-400 mr-2">Q{idx + 1}.</span>
                                {q.question_text}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                            {q.options?.map((opt: string) => (
                                <button
                                    key={opt}
                                    onClick={() => handleSelect(q.id, opt)}
                                    className={`p-4 rounded-xl border-2 text-left font-medium transition-all
                                        ${answers[q.id] === opt
                                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-md transform scale-[1.02]'
                                            : 'border-slate-200 hover:border-indigo-200 hover:bg-white text-slate-600'
                                        }
                                    `}
                                >
                                    {opt}
                                </button>
                            ))}
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Submit Footer */}
            <div className="fixed bottom-0 left-0 w-full bg-white p-4 border-t border-slate-200 flex justify-center shadow-2xl">
                <Button
                    onClick={() => handleSubmit(false)}
                    disabled={submitting}
                    className="w-full max-w-md h-14 text-lg font-bold bg-indigo-600 hover:bg-indigo-700 rounded-2xl shadow-xl shadow-indigo-200"
                >
                    {submitting ? "Submitting..." : "Submit Quiz"}
                </Button>
            </div>
        </div>
    );
}
