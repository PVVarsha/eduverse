"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { VoiceRecorder } from "@/components/student/VoiceRecorder";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Flame, Atom, Calculator, Languages, Lock, XCircle, ScrollText, Trophy, Star, Crown, Zap, Leaf, BookOpen, Users, ClipboardList, LogOut } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import ReactLenis from '@studio-freight/react-lenis';
import confetti from "canvas-confetti";

export default function StudentHome() {
    const router = useRouter();
    const supabase = createClient();

    // State
    const [student, setStudent] = useState<any>(null);
    const [currentQuestion, setCurrentQuestion] = useState<string | null>(null);
    const [currentConceptTag, setCurrentConceptTag] = useState<string | null>(null);

    // Subject State
    const [dynamicSubjects, setDynamicSubjects] = useState<any[]>([]);
    const [selectedSubject, setSelectedSubject] = useState<string>("Mathematics");
    const [subjectProgress, setSubjectProgress] = useState<Record<string, number>>({});

    const [processing, setProcessing] = useState(false);
    const [lastFeedback, setLastFeedback] = useState<string | null>(null);
    const [lastScore, setLastScore] = useState<{ correct: boolean } | null>(null);

    // UI State
    const [reportOpen, setReportOpen] = useState(false);
    const [reportContent, setReportContent] = useState<string | null>(null);
    const [levelUpOpen, setLevelUpOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [queryOpen, setQueryOpen] = useState(false);
    const [isQuizMode, setIsQuizMode] = useState(false);

    // Query State
    const [teachers, setTeachers] = useState<any[]>([]);
    const [queryText, setQueryText] = useState("");
    const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");

    // Unified Quiz State
    const [quizQuestions, setQuizQuestions] = useState<any[]>([]);
    const [quizIndex, setQuizIndex] = useState(0);
    const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});

    useEffect(() => {
        fetchStudentData();

        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isQuizMode) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isQuizMode, levelUpOpen]); // Refresh progress on level up too

    // Helper to get cookie
    const getCookie = (name: string) => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) return parts.pop()?.split(';').shift();
    }

    const fetchStudentData = async () => {
        // Fix: Get ID from cookie instead of random single()
        const studentId = getCookie('student_session');
        if (!studentId) {
            console.log("No session cookie found, but maybe auth middleware handled it? Fallback to whatever.");
            // If no cookie, we might strictly rely on Supabase Auth, but let's try to fetch if we have a user
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                // Try fetching by user? Not linked yet.
            }
            // Fallback for demo if cookie missing (shouldn't happen if logged in via PIN)
            return;
        }

        const { data } = await supabase.from('students').select('*, classes(school_id)').eq('id', studentId).single();
        if (data) {
            setStudent(data);
            fetchDailyProgressForId(data.id);
            fetchSubjectsAndTeachers(data.class_id, data.classes?.school_id);
        }
    };

    // Helper to fetch progress properly
    const fetchDailyProgress = async () => {
        // Deprecated, handled in fetchStudentData sequence
    };

    const fetchSubjectsAndTeachers = async (classId: string, schoolId: string) => {
        // 1. Fetch Dynamic Subjects from Assignments (Active Curriculum)
        const { data: assignments } = await supabase.from('assignments').select('subject').eq('class_id', classId);
        const uniqueSubjects = Array.from(new Set(assignments?.map(a => a.subject) || []));

        // Base icons map
        const baseSubjects = [
            { name: "Mathematics", icon: <Calculator size={20} />, color: "from-blue-500 to-indigo-600", light: "bg-blue-50 text-blue-700" },
            { name: "Science", icon: <Atom size={20} />, color: "from-emerald-500 to-teal-600", light: "bg-emerald-50 text-emerald-700" },
            { name: "English", icon: <Languages size={20} />, color: "from-rose-500 to-pink-600", light: "bg-rose-50 text-rose-700" },
            { name: "Environment", icon: <Leaf size={20} />, color: "from-lime-500 to-green-600", light: "bg-lime-50 text-lime-700" },
        ];

        // Merge: If assignment subject exists, use it. If standard one missing, add it?
        // For gamification, let's keep the base 4 but ensure they handle duplicates if needed.
        // Actually, let's just use the Base 4 for now to keep UI clean, OR filter base by what's active?
        // Let's stick to Base 4 + any new ones mapped to generic icons.

        const finalSubjects = [...baseSubjects];
        uniqueSubjects.forEach(sub => {
            if (!finalSubjects.find(s => s.name === sub)) {
                finalSubjects.push({
                    name: sub,
                    icon: <BookOpen size={20} />, // Generic icon
                    color: "from-purple-500 to-violet-600",
                    light: "bg-purple-50 text-purple-700"
                });
            }
        });
        setDynamicSubjects(finalSubjects);

        // 2. Fetch Teachers
        if (schoolId) {
            const { data: teacherData } = await supabase.from('teachers').select('*').eq('school_id', schoolId);
            setTeachers(teacherData || []);
        }
    };

    const fetchDailyProgressForId = async (studentId: string) => {
        const today = new Date().toISOString().split('T')[0];
        const { data } = await supabase
            .from('student_logs')
            .select('subject')
            .eq('student_id', studentId)
            .gte('timestamp', `${today}T00:00:00.000Z`);

        const progress: Record<string, number> = {};
        data?.forEach(log => {
            progress[log.subject] = (progress[log.subject] || 0) + 1;
        });
        setSubjectProgress(progress);
    }

    const fetchWeeklyReport = async () => {
        setReportContent("Generating your magical report...");
        setReportOpen(true);
        try {
            const res = await fetch("/api/student/weekly-report", {
                method: "POST",
                body: JSON.stringify({ studentId: student?.id, studentName: student?.name })
            });
            const data = await res.json();
            setReportContent(data.markdown);
        } catch (e) {
            setReportContent("Failed to load report.");
        }
    };

    const handleStartQuiz = async () => {
        setProcessing(true);
        setLastFeedback(null);
        setLastScore(null);
        setIsQuizMode(true);
        // Reset or Initialize Quiz State
        setQuizQuestions([]);
        setQuizIndex(0);
        setQuizAnswers({});

        try {
            // Fetch Daily Quiz for SELECTED SUBJECT only
            const res = await fetch("/api/student/daily-quiz", {
                method: "POST",
                body: JSON.stringify({ subjects: [selectedSubject], studentId: student?.id })
            });
            const data = await res.json();

            if (data.questions && data.questions.length > 0) {
                setQuizQuestions(data.questions);
                setCurrentQuestion(data.questions[0].question_text);
                // currentSubject for UI display
                // We'll update this as we progress through questions
            } else {
                toast.error("No quests available right now!");
                setIsQuizMode(false);
            }
        } catch (err) {
            toast.error("Failed to start quest.");
            setIsQuizMode(false);
        } finally {
            setProcessing(false);
        }
    };

    const handleVoiceInput = async (transcript: string) => {
        if (!currentQuestion) return;
        setProcessing(true);

        // Current Question Logic
        const currentQ = quizQuestions[quizIndex];

        try {
            // Evaluate Answer (Simple match for now, or AI)
            // Ideally we use text similarity or just check if the transcript matches the option text
            // For MVP, lets assume we still use the evaluate endpoint but we pass the transcript

            const res = await fetch("/api/student/evaluate", {
                method: "POST",
                body: JSON.stringify({
                    question: currentQ.question_text,
                    answer: transcript,
                    subject: currentQ.subject,
                    concept_tag: "general", // generic
                    studentId: student?.id
                })
            });
            const data = await res.json();

            setLastFeedback(data.feedback);
            const isCorrect = data.correct;
            setLastScore({ correct: isCorrect });

            if (isCorrect) {
                confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
                toast.success(`Correct! +${data.xpGain || 10} XP`); // Assuming evaluate returns XP
            } else {
                toast.error("Keep trying!");
            }

            // Wait a moment then allow next
            // (We handle "Next" via button in UI)

        } catch (err) {
            console.error(err);
        } finally {
            setProcessing(false);
        }
    };

    const handleNextQuestion = () => {
        const nextIdx = quizIndex + 1;
        if (nextIdx < quizQuestions.length) {
            setQuizIndex(nextIdx);
            setCurrentQuestion(quizQuestions[nextIdx].question_text);
            setLastFeedback(null); // Reset for next
        } else {
            // Finish Quiz
            toast.success("Daily Quest Complete!");
            setIsQuizMode(false);
            setLevelUpOpen(true); // Mock level up for demo

            // Check for demo assignment unlock?
            // "In My Missions, make sure each subject has a demo assignment"
        }
    };

    const handleExitQuiz = () => {
        if (window.confirm("Abandon quest? progress will be lost.")) {
            setIsQuizMode(false);
            setCurrentQuestion(null);
        }
    };

    const handleSendQuery = async () => {
        if (!queryText || !selectedTeacherId) {
            toast.error("Please select a teacher and type a question.");
            return;
        }

        const { error } = await supabase.from('student_queries').insert({
            student_id: student?.id,
            teacher_id: selectedTeacherId,
            subject: selectedSubject,
            query_text: queryText
        });

        if (error) {
            toast.error("Failed to send.");
        } else {
            toast.success("Message sent to teacher!");
            setQueryOpen(false);
            setQueryText("");
        }
    };

    // Derived Logic
    const subjectsToRender = dynamicSubjects.length > 0 ? dynamicSubjects : [
        { name: "Mathematics", icon: <Calculator size={20} />, color: "from-blue-500 to-indigo-600", light: "bg-blue-50 text-blue-700" },
        // Fallback
    ];

    // Find info for selected
    const currentSubjectInfo = subjectsToRender.find(s => s.name === selectedSubject) || subjectsToRender[0];
    const levels = student?.subject_levels || {};
    const currentLevel = levels[selectedSubject] || 1;
    const currentDailyProgress = subjectProgress[selectedSubject] || 0;
    const isLocked = currentDailyProgress >= 5;

    // Trophies - Dynamic based on subjectsToRender
    const streak = student?.streak_count || 0;
    const allTrophies = [
        // Streak Trophies
        { id: 's3', name: 'Spark', desc: '3 Day Streak', icon: <Flame className={streak >= 3 ? "text-orange-500" : "text-slate-300"} />, unlocked: streak >= 3 },
        { id: 's7', name: 'Wildfire', desc: '7 Day Streak', icon: <Flame className={streak >= 7 ? "text-red-500 fill-red-500" : "text-slate-300"} />, unlocked: streak >= 7 },
        { id: 's30', name: 'Eternal', desc: '30 Day Streak', icon: <Zap className={streak >= 30 ? "text-yellow-500 fill-yellow-500" : "text-slate-300"} />, unlocked: streak >= 30 },
    ];

    // Add Subject Trophies dynamically
    subjectsToRender.forEach(sub => {
        const lvl = levels[sub.name] || 1;
        allTrophies.push({
            id: `lvl3_${sub.name}`,
            name: `${sub.name.slice(0, 4)} Master`,
            desc: `Lvl 3`,
            icon: <div className={lvl >= 3 ? "text-yellow-500" : "text-slate-300"}>{sub.icon}</div>,
            unlocked: lvl >= 3
        });
    });

    return (
        <ReactLenis root>
            <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden selection:bg-yellow-200">

                {/* Navbar */}
                <header className="p-4 bg-white/90 backdrop-blur-md shadow-sm flex justify-between items-center sticky top-0 z-40 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setProfileOpen(true)}>
                            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center border-2 border-indigo-200 shadow-sm relative group">
                                <span className="text-xl">🦁</span>
                                <div className="absolute inset-0 bg-black/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <div>
                                <h1 className="text-lg font-black text-slate-800 leading-none">EduAssist</h1>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{student?.name}</p>
                            </div>
                        </div>
                        <Button
                            onClick={() => router.push('/student/assignments')}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md flex items-center gap-2 px-4 py-2 ml-4 animate-in slide-in-from-left-4"
                        >
                            <ClipboardList size={18} />
                            My Missions
                        </Button>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={() => setQueryOpen(true)} className="text-slate-400 hover:text-indigo-600">
                            <div className="relative">
                                <Users size={20} />
                                <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border border-white"></div>
                            </div>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={fetchWeeklyReport} className="text-slate-400 hover:text-indigo-600 hidden md:flex" title="Weekly Report">
                            <ScrollText size={18} />
                        </Button>
                        <div className="bg-slate-900 text-white px-3 py-1 rounded-lg flex items-center gap-1.5 shadow-sm">
                            <Flame className="text-orange-500 fill-orange-500" size={14} />
                            <span className="font-bold text-sm">{student?.streak_count || 0}</span>
                        </div>
                    </div>
                </header>

                <main className="flex-1 p-6 flex flex-col items-center max-w-lg mx-auto w-full gap-6 relative z-0">

                    {/* Subject Tabs */}
                    <div className="w-full grid grid-cols-4 gap-2">
                        {subjectsToRender.map((sub) => (
                            <button
                                key={sub.name}
                                onClick={() => setSelectedSubject(sub.name)}
                                className={`flex flex-col items-center justify-center gap-1 p-2 rounded-xl border-2 transition-all
                        ${selectedSubject === sub.name
                                        ? `bg-white border-slate-900 shadow-md scale-105 z-10`
                                        : 'bg-slate-100 border-transparent opacity-60 hover:opacity-100'}`}
                            >
                                <div className={`${selectedSubject === sub.name ? 'text-slate-900' : 'text-slate-500'}`}>
                                    {sub.icon}
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* Hero Card */}
                    <motion.section
                        key={selectedSubject} // Animate on switch
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="w-full"
                    >
                        <Card className="border-0 shadow-2xl rounded-[2rem] overflow-hidden bg-white ring-1 ring-slate-100 group relative">
                            <div className={`bg-gradient-to-br ${currentSubjectInfo?.color} p-8 pb-12 text-white relative overflow-hidden transition-colors duration-500`}>
                                <div className="absolute top-0 right-0 p-8 bg-white/20 rounded-full blur-2xl -mr-8 -mt-8 animate-pulse"></div>
                                <div className="relative z-10">
                                    <div className="flex justify-between items-start mb-4">
                                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-black/20 rounded-full text-[10px] font-bold tracking-widest uppercase text-white/90">
                                            <Crown size={10} /> Level {currentLevel}
                                        </span>
                                        {isLocked && <Lock className="text-white/50" />}
                                    </div>
                                    <h2 className="text-3xl font-black leading-none mb-1">{selectedSubject}</h2>
                                    <p className="text-white/80 text-sm font-medium">Daily Mission</p>
                                </div>
                            </div>

                            <div className="p-6 relative -mt-6">
                                <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate-100 relative z-20">
                                    <div className="flex justify-between text-xs font-bold text-slate-500 mb-2 uppercase tracking-wide">
                                        <span>Progress</span>
                                        <span>{currentDailyProgress}/5</span>
                                    </div>
                                    <div className="h-4 bg-slate-100 rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${(currentDailyProgress / 5) * 100}%` }}
                                            className={`h-full bg-gradient-to-r ${currentSubjectInfo?.color}`}
                                        />
                                    </div>

                                    {/* SCORE FEEDBACK */}
                                    <div className="mt-4 pt-4 border-t border-slate-100 text-center">
                                        <p className="text-xs font-bold text-slate-400 uppercase">Today&apos;s Score</p>
                                        <div className="text-2xl font-black text-slate-800">
                                            <span className="text-indigo-600">{currentDailyProgress}</span>
                                            <span className="text-slate-300">/</span>
                                            <span>5</span>
                                            <span className="text-sm font-medium text-slate-400 ml-1">Completed</span>
                                        </div>
                                    </div>

                                </div>

                                <div className="mt-8">
                                    <Button
                                        onClick={handleStartQuiz}
                                        disabled={processing || isLocked}
                                        className={`w-full h-14 rounded-2xl font-bold text-lg shadow-xl shadow-slate-200 transition-all active:scale-95
                                ${isLocked ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : `bg-gradient-to-r ${currentSubjectInfo?.color} text-white hover:opacity-90`}`}
                                    >
                                        {isLocked ? "Mission Complete" : (processing ? "Loading..." : "Start Adventure")}
                                    </Button>
                                    {isLocked && <p className="text-center text-xs text-slate-400 font-bold mt-3">Next Level unlocks tomorrow!</p>}
                                </div>
                            </div>
                        </Card>
                    </motion.section>

                    {/* Trophies Section - Dynamic */}
                    <section className="w-full bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Trophy size={14} className="text-yellow-500" /> Trophy Cabinet
                        </h3>
                        <div className="grid grid-cols-4 gap-2">
                            {subjectsToRender.map(sub => {
                                const lvl = levels[sub.name] || 1;
                                return (
                                    <Dialog key={sub.name}>
                                        <DialogTrigger>
                                            <div className="flex flex-col items-center gap-2 cursor-pointer hover:scale-105 transition-transform active:scale-95">
                                                <div className={`w-12 h-12 rounded-full flex items-center justify-center bg-gradient-to-br ${sub.color} shadow-md relative`}>
                                                    {sub.icon}
                                                    <div className="absolute -bottom-1 -right-1 bg-white text-slate-900 border border-slate-200 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm">
                                                        {lvl}
                                                    </div>
                                                </div>
                                            </div>
                                        </DialogTrigger>
                                        <DialogContent className="bg-slate-900 border-slate-800 text-white">
                                            <DialogHeader>
                                                <DialogTitle className="flex items-center gap-3 text-2xl">
                                                    <span className="p-2 rounded-xl bg-slate-800">{sub.icon}</span>
                                                    {sub.name} Mastery
                                                </DialogTitle>
                                            </DialogHeader>
                                            <div className="space-y-6 py-4">
                                                <div className="text-center">
                                                    <div className="text-6xl font-black mb-2 flex justify-center items-center gap-2">
                                                        <Crown size={48} className="text-yellow-500" /> {lvl}
                                                    </div>
                                                    <p className="text-slate-400 font-medium uppercase tracking-widest">Current Level</p>
                                                </div>

                                                <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700">
                                                    <div className="flex justify-between text-sm font-bold text-slate-400 mb-2">
                                                        <span>Progress to Level {lvl + 1}</span>
                                                        <span>{subjectProgress[sub.name] || 0} / 5</span>
                                                    </div>
                                                    <div className="h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
                                                        <div
                                                            className={`h-full bg-gradient-to-r ${sub.color}`}
                                                            style={{ width: `${Math.min(((subjectProgress[sub.name] || 0) / 5) * 100, 100)}%` }}
                                                        />
                                                    </div>
                                                    <p className="text-xs text-slate-500 mt-2 text-center">
                                                        Complete {5 - (subjectProgress[sub.name] || 0)} more missions to level up!
                                                    </p>
                                                </div>
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                )
                            })}
                        </div>
                    </section>

                    {/* Footer Actions */}
                    <div className="w-full flex justify-center pb-8">
                        <Button
                            variant="destructive"
                            className="bg-red-50 text-red-500 hover:bg-red-100 border-2 border-red-100 font-bold rounded-xl px-6 gap-2"
                            onClick={async () => {
                                await supabase.auth.signOut();
                                router.push('/');
                            }}
                        >
                            <LogOut size={18} />
                            Log Out
                        </Button>
                    </div>
                </main>

                {/* ASK TEACHER MODAL */}
                <Dialog open={queryOpen} onOpenChange={setQueryOpen}>
                    <DialogContent className="max-w-md bg-white border-2 border-indigo-100 rounded-3xl">
                        <DialogHeader>
                            <DialogTitle className="text-2xl font-black text-indigo-900 flex items-center gap-2">
                                <Users className="text-indigo-600" /> Ask a Teacher
                            </DialogTitle>
                        </DialogHeader>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase block mb-2">Select Teacher</label>
                                <div className="flex flex-wrap gap-2 pb-2">
                                    {teachers.filter(t => !t.is_admin).map(t => (
                                        <button
                                            key={t.id}
                                            onClick={() => setSelectedTeacherId(t.id)}
                                            className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 transition-all whitespace-nowrap
                                            ${selectedTeacherId === t.id ? 'border-indigo-500 bg-indigo-50 text-indigo-900' : 'border-slate-100 hover:border-indigo-200'}`}
                                        >
                                            <div className="w-6 h-6 rounded-full bg-indigo-200 flex items-center justify-center text-xs font-bold text-indigo-700">
                                                {t.name.charAt(0)}
                                            </div>
                                            <span className="text-sm font-bold">{t.name}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase block mb-2">Your Question</label>
                                <textarea
                                    className="w-full p-3 rounded-xl border-2 border-slate-200 focus:border-indigo-500 bg-slate-50 min-h-[100px] font-medium"
                                    placeholder="I don't understand fractions..."
                                    value={queryText}
                                    onChange={(e) => setQueryText(e.target.value)}
                                />
                            </div>

                            <Button onClick={handleSendQuery} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-12 rounded-xl">
                                Send Message
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* QUIZ MODAL */}
                <AnimatePresence>
                    {isQuizMode && currentQuestion && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-6 text-white"
                        >
                            <button onClick={handleExitQuiz} className="absolute top-6 right-6 text-slate-600 hover:text-white transition-colors">
                                <XCircle size={32} />
                            </button>

                            <div className="max-w-md w-full space-y-8">
                                <motion.div
                                    initial={{ y: 50, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    className="bg-slate-900 p-8 rounded-[2rem] border border-slate-800 shadow-2xl relative"
                                >
                                    {/* Show Subject of Current Question */}
                                    <div className={`absolute -top-6 left-8 px-4 py-1 rounded-full text-xs font-bold tracking-widest uppercase shadow-lg bg-indigo-500`}>
                                        {quizQuestions[quizIndex]?.subject || "Daily Quest"}
                                    </div>

                                    <div className="text-xs text-slate-500 font-bold uppercase text-center mb-4">
                                        Question {quizIndex + 1} of {quizQuestions.length}
                                    </div>

                                    <h2 className="text-2xl font-bold leading-relaxed mb-8 text-center text-slate-100">
                                        &quot;{currentQuestion}&quot;
                                    </h2>

                                    <div className="flex justify-center">
                                        <div className="bg-slate-800 rounded-2xl p-2 w-full">
                                            <VoiceRecorder onTranscript={handleVoiceInput} isProcessing={processing} />
                                        </div>
                                    </div>

                                    {lastFeedback && (
                                        <motion.div
                                            initial={{ scale: 0.9, opacity: 0 }}
                                            animate={{ scale: 1, opacity: 1 }}
                                            className="mt-6 p-4 rounded-xl border-l-4 bg-white/5 border-white/20"
                                        >
                                            <p className="font-medium text-slate-300">{lastFeedback}</p>
                                            <Button onClick={handleNextQuestion} variant="secondary" className="mt-4 w-full h-12 rounded-xl font-bold">
                                                {quizIndex < quizQuestions.length - 1 ? "Next Quest →" : "Finish Adventure 🎉"}
                                            </Button>
                                        </motion.div>
                                    )}
                                </motion.div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Level Up Dialog */}
                <Dialog open={levelUpOpen} onOpenChange={setLevelUpOpen}>
                    <DialogContent className="border-none bg-transparent shadow-none text-white text-center flex flex-col items-center">
                        <div className="relative">
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-0 bg-yellow-400 blur-3xl opacity-30 rounded-full"
                            />
                            <div className={`w-32 h-32 bg-gradient-to-br ${currentSubjectInfo.color} rounded-full flex items-center justify-center shadow-2xl relative z-10 mx-auto border-4 border-white/20`}>
                                <Crown size={64} className="text-white drop-shadow-md" />
                            </div>
                        </div>

                        <DialogHeader className="space-y-4 mt-4">
                            <DialogTitle className="text-4xl font-black text-white tracking-tighter drop-shadow-md uppercase">Level Up!</DialogTitle>
                            <DialogDescription className="text-white/80 text-xl font-medium">
                                You are now {selectedSubject} Level {currentLevel + 1}!
                            </DialogDescription>
                        </DialogHeader>
                    </DialogContent>
                </Dialog>

                {/* Report Dialog */}
                <Dialog open={reportOpen} onOpenChange={setReportOpen}>
                    <DialogContent className="max-w-md bg-white border-2 border-indigo-100 rounded-3xl">
                        <DialogHeader>
                            <DialogTitle className="text-2xl font-black text-indigo-900 flex items-center gap-2">
                                <ScrollText className="text-indigo-600" /> Weekly Report
                            </DialogTitle>
                        </DialogHeader>
                        <div className="max-h-[60vh] overflow-y-auto prose prose-sm prose-indigo p-4">
                            <ReactMarkdown>{reportContent}</ReactMarkdown>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* PROFILE TROPHY DIALOG */}
                <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
                    <DialogContent className="max-w-md bg-slate-900 text-white border-slate-800 rounded-3xl">
                        <DialogHeader>
                            <div className="flex flex-col items-center gap-4 mb-4">
                                <div className="w-20 h-20 bg-indigo-500 rounded-full flex items-center justify-center text-4xl shadow-lg border-4 border-slate-800 ring-2 ring-indigo-400">
                                    🦁
                                </div>
                                <div className="text-center">
                                    <DialogTitle className="text-2xl font-black tracking-wide">{student?.name}</DialogTitle>
                                    <DialogDescription className="text-slate-400 font-medium">Novice Explorer</DialogDescription>
                                </div>
                            </div>
                        </DialogHeader>

                        <div className="grid grid-cols-2 gap-3 mb-6">
                            <div className="bg-slate-800 p-3 rounded-2xl flex items-center gap-3">
                                <div className="p-2 bg-orange-500/20 text-orange-400 rounded-lg"><Flame size={20} /></div>
                                <div>
                                    <div className="text-xs font-bold text-slate-400 uppercase">Streak</div>
                                    <div className="font-bold text-lg">{student?.streak_count || 0} Days</div>
                                </div>
                            </div>
                            <div className="bg-slate-800 p-3 rounded-2xl flex items-center gap-3">
                                <div className="p-2 bg-yellow-500/20 text-yellow-400 rounded-lg"><Star size={20} /></div>
                                <div>
                                    <div className="text-xs font-bold text-slate-400 uppercase">Total XP</div>
                                    <div className="font-bold text-lg">{student?.xp || 0}</div>
                                </div>
                            </div>
                        </div>

                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Trophies & Badges</h4>
                        <div className="grid grid-cols-4 gap-3">
                            {subjectsToRender.map(sub => {
                                const lvl = levels[sub.name] || 1;
                                return (
                                    <div key={sub.name} className="aspect-square rounded-2xl flex flex-col items-center justify-center p-1 text-center border-2 border-slate-700 bg-slate-800">
                                        <div className={`w-12 h-12 mb-2 rounded-full flex items-center justify-center bg-gradient-to-br ${sub.color} shadow-md relative`}>
                                            {sub.icon}
                                            <div className="absolute -bottom-1 -right-1 bg-white text-slate-900 border border-slate-200 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm">
                                                {lvl}
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-bold text-slate-400 leading-tight">{sub.name}</span>
                                    </div>
                                )
                            })}
                        </div>
                    </DialogContent>
                </Dialog>

            </div>
        </ReactLenis>
    );
}
