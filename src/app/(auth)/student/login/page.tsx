"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { School, Class, Student } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Loader2, Music, GraduationCap, Users, User, ArrowLeft, CheckCircle2 } from "lucide-react";
import { toast } from "sonner"; // We need to add sonner if not present, checking later
import clsx from "clsx";

export const dynamic = "force-dynamic";

export default function StudentLogin() {
    const router = useRouter();
    const supabase = createClient();

    // State
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // Data State
    const [schoolCode, setSchoolCode] = useState("");
    const [school, setSchool] = useState<School | null>(null);
    const [classes, setClasses] = useState<Class[]>([]);
    const [uniqueGrades, setUniqueGrades] = useState<string[]>([]);
    const [selectedGrade, setSelectedGrade] = useState<string>("");
    const [selectedClassId, setSelectedClassId] = useState<string>("");
    const [students, setStudents] = useState<Student[]>([]);
    const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
    const [pin, setPin] = useState("");

    // Step 1: Verify School Code
    const handleVerifySchool = async () => {
        if (!schoolCode) return;
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from("schools")
                .select("*")
                .eq("school_code", schoolCode)
                .single();

            if (error || !data) {
                alert("School not found! Please check the code.");
            } else {
                setSchool(data);
                await fetchClasses(data.id);
                setStep(2);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchClasses = async (schoolId: string) => {
        const { data } = await supabase
            .from("classes")
            .select("*")
            .eq("school_id", schoolId);

        if (data) {
            setClasses(data);
            // Extract unique grades
            const grades = Array.from(new Set(data.map(c => c.grade))).sort();
            setUniqueGrades(grades);
        }
    };

    // Step 2: Select Grade
    const handleGradeSelect = (grade: string) => {
        setSelectedGrade(grade);
        setStep(2.5); // Intermediate step
    };

    // Step 2.5: Select Section (Class)
    const handleClassSelect = async (classId: string) => {
        setSelectedClassId(classId);
        setLoading(true);
        const { data } = await supabase
            .from("students")
            .select("*")
            .eq("class_id", classId);

        if (data) {
            setStudents(data);
            setStep(3);
        }
        setLoading(false);
    };

    const [inputName, setInputName] = useState("");

    // Step 3: Verify Name
    const handleNameSubmit = () => {
        const foundStudent = students.find(s => s.name.toLowerCase().trim() === inputName.toLowerCase().trim());

        if (foundStudent) {
            setSelectedStudent(foundStudent);
            setStep(4); // Go directly to PIN entry
        } else {
            alert("Student name not found in this class! Please check spelling.");
        }
    };

    // Step 4: Verify PIN
    const handlePinSubmit = async () => {
        if (!selectedStudent || pin.length !== 4) return;
        setLoading(true);

        if (pin === selectedStudent.passcode) {
            document.cookie = `student_session=${selectedStudent.id}; path=/`;
            router.push("/student/home");
        } else {
            alert("Incorrect PIN! Try again.");
            setPin("");
        }
        setLoading(false);
    };

    // Helper for Numpad
    const handlePinInput = (num: string) => {
        if (pin.length < 4) setPin(prev => prev + num);
    };

    const handleBackspace = () => {
        setPin(prev => prev.slice(0, -1));
    };

    return (
        <div className="min-h-screen bg-yellow-400 flex flex-col items-center justify-center p-4">
            {/* Background Decorations */}
            <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
                <div className="absolute top-10 left-10 text-yellow-600 opacity-20"><Music size={100} /></div>
                <div className="absolute bottom-10 right-10 text-yellow-600 opacity-20"><GraduationCap size={120} /></div>
            </div>

            <Button variant="ghost" className="fixed top-4 left-4" onClick={() => router.push("/")}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Home
            </Button>

            <Card className="w-full max-w-md shadow-xl border-4 border-black rounded-3xl overflow-hidden bg-white">
                <div className="bg-blue-600 p-6 text-center">
                    <h1 className="text-3xl font-extrabold text-white tracking-wider">EDUASSIST</h1>
                    <p className="text-blue-100 opacity-90 text-sm">Your Learning Companion</p>
                </div>
                <CardContent className="p-6">
                    {step > 1 && (
                        <Button variant="ghost" size="sm" onClick={() => {
                            setStep(step - 1);
                            setPin("");
                        }} className="mb-4 text-gray-500 hover:text-black">
                            <ArrowLeft className="mr-2 h-4 w-4" /> Back
                        </Button>
                    )}

                    {/* STEP 1: SCHOOL CODE */}
                    {step === 1 && (
                        <div className="space-y-6 text-center animate-in fade-in slide-in-from-bottom-4">
                            <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mb-4">
                                <SchoolIcon size={32} />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-800">Enter School Code</h2>
                            <Input
                                placeholder="e.g. SCH-88"
                                className="text-center text-xl tracking-widest uppercase border-2 border-gray-300 focus:border-blue-500 rounded-xl h-14"
                                value={schoolCode}
                                onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
                            />
                            <Button
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold h-12 rounded-xl text-lg"
                                onClick={handleVerifySchool}
                                disabled={loading || !schoolCode}
                            >
                                {loading ? <Loader2 className="animate-spin" /> : "Next"}
                            </Button>

                            <div className="mt-4 p-3 bg-blue-50 rounded-lg text-xs text-blue-700 border border-blue-100 text-left">
                                <strong>Try Demo School Code:</strong> <span className="font-mono bg-blue-100 px-1 rounded">SCH-88</span>
                            </div>
                        </div>
                    )}

                    {/* STEP 2: GRADE SELECTION */}
                    {
                        step === 2 && (
                            <div className="space-y-6 text-center animate-in fade-in slide-in-from-bottom-4">
                                <div className="mx-auto w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 mb-4">
                                    <Users size={32} />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-800">Select Grade</h2>
                                <p className="text-gray-500">School: {school?.name}</p>
                                <div className="grid grid-cols-2 gap-3">
                                    {uniqueGrades.map((grade) => (
                                        <button
                                            key={grade}
                                            onClick={() => handleGradeSelect(grade)}
                                            className="p-4 border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all text-lg font-bold text-gray-700"
                                        >
                                            Grade {grade}
                                        </button>
                                    ))}
                                </div>
                                {uniqueGrades.length === 0 && <p className="text-sm text-red-500">No grades found.</p>}

                                <div className="mt-4 p-3 bg-purple-50 rounded-lg text-xs text-purple-700 border border-purple-100 text-left">
                                    <strong>Demo:</strong> Select <span className="font-mono bg-purple-100 px-1 rounded">Grade 4</span> &rarr; <span className="font-mono bg-purple-100 px-1 rounded">Section A</span>
                                </div>
                            </div>
                        )
                    }

                    {/* STEP 2.5: SECTION SELECTION */}
                    {
                        step === 2.5 && (
                            <div className="space-y-6 text-center animate-in fade-in slide-in-from-bottom-4">
                                <Button variant="ghost" size="sm" onClick={() => setStep(2)} className="absolute top-4 left-4 text-gray-500">
                                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Grades
                                </Button>

                                <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center text-green-600 mb-4">
                                    <Users size={32} />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-800">Select Section</h2>
                                <p className="text-gray-500">Grade {selectedGrade}</p>
                                <div className="grid grid-cols-2 gap-3">
                                    {classes.filter(c => c.grade === selectedGrade).map((cls) => (
                                        <button
                                            key={cls.id}
                                            onClick={() => handleClassSelect(cls.id)}
                                            className="p-4 border-2 border-gray-200 rounded-xl hover:border-green-500 hover:bg-green-50 transition-all text-lg font-bold text-gray-700"
                                        >
                                            Section {cls.section}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )
                    }

                    {/* STEP 3: STUDENT IDENTIFICATION */}
                    {
                        step === 3 && (
                            <div className="space-y-6 text-center animate-in fade-in slide-in-from-bottom-4">
                                <h2 className="text-2xl font-bold text-gray-800">Who are you?</h2>
                                <p className="text-gray-500 text-sm">Type your name exactly as registered.</p>

                                <Input
                                    placeholder="Enter your full name"
                                    className="text-center text-lg h-14 border-2 border-gray-300 focus:border-blue-500 rounded-xl"
                                    value={inputName}
                                    onChange={(e) => setInputName(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && handleNameSubmit()}
                                />

                                <Button
                                    onClick={handleNameSubmit}
                                    disabled={!inputName.trim()}
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold h-12 rounded-xl text-lg"
                                >
                                    Next
                                </Button>

                                <div className="mt-4 p-3 bg-yellow-50 rounded-lg text-xs text-yellow-800 border border-yellow-100">
                                    <p><strong>Demo Student:</strong> Rohan Gupta (Grade 4 - A)</p>
                                    <p><strong>PIN:</strong> 1234</p>
                                </div>
                            </div>
                        )
                    }

                    {/* STEP 4: PIN ENTRY */}
                    {
                        step === 4 && selectedStudent && (
                            <div className="space-y-6 text-center animate-in fade-in slide-in-from-bottom-4">
                                <div className="flex flex-col items-center gap-2 mb-6">
                                    <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 border-4 border-blue-500">
                                        <span className="text-4xl font-bold">{selectedStudent.name.charAt(0)}</span>
                                    </div>
                                    <h2 className="text-xl font-bold text-gray-800">Hello, {selectedStudent.name.split(" ")[0]}!</h2>
                                    <p className="text-gray-500 text-sm">Enter your secret PIN</p>
                                </div>

                                <div className="flex justify-center gap-2 mb-6">
                                    {[0, 1, 2, 3].map((i) => (
                                        <div
                                            key={i}
                                            className={clsx(
                                                "w-4 h-4 rounded-full border-2 border-gray-400 transition-all",
                                                pin.length > i ? "bg-blue-600 border-blue-600" : "bg-transparent"
                                            )}
                                        />
                                    ))}
                                </div>

                                {/* Numpad */}
                                <div className="grid grid-cols-3 gap-3 w-3/4 mx-auto">
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                                        <button
                                            key={num}
                                            onClick={() => handlePinInput(num.toString())}
                                            className="h-14 w-14 rounded-full bg-gray-100 text-xl font-bold text-gray-700 hover:bg-blue-100 hover:text-blue-600 transition-colors"
                                        >
                                            {num}
                                        </button>
                                    ))}
                                    <div /> {/* Spacer */}
                                    <button
                                        onClick={() => handlePinInput("0")}
                                        className="h-14 w-14 rounded-full bg-gray-100 text-xl font-bold text-gray-700 hover:bg-blue-100 hover:text-blue-600 transition-colors"
                                    >
                                        0
                                    </button>
                                    <button
                                        onClick={handleBackspace}
                                        className="h-14 w-14 rounded-full bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 transition-colors"
                                    >
                                        <ArrowLeft size={20} />
                                    </button>
                                </div>

                                <div className="mt-4">
                                    <Button
                                        onClick={handlePinSubmit}
                                        disabled={loading || pin.length !== 4}
                                        className="w-full bg-green-500 hover:bg-green-600 text-white font-bold h-12 rounded-xl text-lg shadow-md"
                                    >
                                        {loading ? <Loader2 className="animate-spin" /> : "Let's Go!"}
                                    </Button>
                                </div>

                            </div>
                        )
                    }

                </CardContent>
            </Card>

            {/* Footer */}
            <div className="mt-8 text-yellow-800 font-medium text-sm text-center opacity-80">
                Powered by EduAssist AI • Learning for Everyone
            </div>
        </div>
    );
}

function SchoolIcon({ size }: { size: number }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M14 22v-4a2 2 0 1 0-4 0v4" />
            <path d="m18 10 4 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8l4-2" />
            <path d="M18 5v17" />
            <path d="m4 6 8-4 8 4" />
            <path d="M6 5v17" />
            <circle cx="12" cy="9" r="2" />
        </svg>
    )
}
