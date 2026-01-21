import Link from "next/link";
import { Button } from "@/components/ui/button";
import { GraduationCap, BookOpen, ArrowRight } from "lucide-react";

export default function LandingPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex flex-col items-center justify-center p-4 font-sans">

            <div className="text-center mb-12 space-y-4">
                <h1 className="text-6xl font-black text-slate-900 tracking-tight">EDUASSIST</h1>
                <p className="text-xl text-slate-600 font-medium">The AI Companion for Personalized Learning</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl w-full">

                {/* Student Card */}
                <Link href="/student/login" className="group">
                    <div className="bg-white border-4 border-yellow-400 rounded-3xl p-8 hover:shadow-2xl hover:scale-105 transition-all cursor-pointer h-full flex flex-col items-center text-center">
                        <div className="w-24 h-24 bg-yellow-100 rounded-full flex items-center justify-center text-yellow-600 mb-6 group-hover:rotate-12 transition-transform">
                            <GraduationCap size={48} />
                        </div>
                        <h2 className="text-3xl font-bold text-slate-800 mb-2">I am a Student</h2>
                        <p className="text-slate-500 mb-6">Play, Learn, and Speak with your AI tutor.</p>
                        <Button className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold text-lg h-12 rounded-xl">
                            Enter Class <ArrowRight className="ml-2" />
                        </Button>
                    </div>
                </Link>

                {/* Teacher Card */}
                <Link href="/teacher/dashboard" className="group">
                    <div className="bg-white border-4 border-teal-500 rounded-3xl p-8 hover:shadow-2xl hover:scale-105 transition-all cursor-pointer h-full flex flex-col items-center text-center">
                        <div className="w-24 h-24 bg-teal-100 rounded-full flex items-center justify-center text-teal-600 mb-6 group-hover:-rotate-6 transition-transform">
                            <BookOpen size={48} />
                        </div>
                        <h2 className="text-3xl font-bold text-slate-800 mb-2">I am a Teacher</h2>
                        <p className="text-slate-500 mb-6">Track progress, identify gaps, and plan lessons.</p>
                        <Button className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold text-lg h-12 rounded-xl">
                            Go to Dashboard <ArrowRight className="ml-2" />
                        </Button>
                    </div>
                </Link>

            </div>

        </div>
    );
}
