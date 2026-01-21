"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Sparkles, TrendingUp, AlertCircle, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";

export default function ClassPerformance() {
    const supabase = createClient();
    const [report, setReport] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const generateReport = async () => {
        setLoading(true);
        try {
            // 1. Fetch Submissions
            const { data: submissions } = await supabase
                .from('assignment_submissions')
                .select('*, assignments(title, subject), students(name)')
                .order('submitted_at', { ascending: false });

            if (!submissions || submissions.length === 0) {
                setReport("No submissions found to analyze yet.");
                setLoading(false);
                return;
            }

            // 2. Aggregate Data (Mocked for simple prompt)
            const summary = submissions.map(s =>
                `${s.students?.name} scored ${s.score}/100 on "${s.assignments?.title}" (${s.assignments?.subject})`
            ).join('\n');

            // 3. Call AI
            const res = await fetch('/api/teacher/class-insight', {
                method: 'POST',
                body: JSON.stringify({
                    submissionData: summary
                })
            });

            const data = await res.json();
            setReport(data.report || "No report generated.");
        } catch (e) {
            console.error(e);
            setReport("Failed to generate report.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="bg-gradient-to-br from-indigo-50 to-white border-2 border-indigo-100">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-indigo-900">
                    <Sparkles className="text-indigo-500" /> Class Insights & Intelligence
                </CardTitle>
                <CardDescription>AI-powered analysis of overall class performance</CardDescription>
            </CardHeader>
            <CardContent>
                {!report && !loading && (
                    <div className="text-center py-6">
                        <TrendingUp className="mx-auto text-indigo-200 mb-3" size={48} />
                        <p className="text-slate-500 mb-4 text-sm">Analyze submission trends to find learning gaps.</p>
                        <Button onClick={generateReport} className="bg-indigo-600 hover:bg-indigo-700 font-bold">
                            Generate Class Report
                        </Button>
                    </div>
                )}

                {loading && (
                    <div className="flex flex-col items-center justify-center py-8 text-indigo-500">
                        <Loader2 className="animate-spin mb-2" />
                        <span className="text-xs font-bold uppercase tracking-widest">Crunching Numbers...</span>
                    </div>
                )}

                {report && (
                    <div className="prose prose-sm prose-indigo bg-white p-4 rounded-xl border border-indigo-100 shadow-sm">
                        <ReactMarkdown>{report}</ReactMarkdown>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
