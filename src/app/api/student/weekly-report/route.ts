import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { createClient } from '@supabase/supabase-js';


export async function POST(req: Request) {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
    });

    try {
        const { studentId, studentName } = await req.json();

        // 1. Fetch Logs (Last 7 Days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const { data: logs } = await supabase
            .from('student_logs')
            .select('*')
            .eq('student_id', studentId)
            .gte('timestamp', sevenDaysAgo.toISOString());

        if (!logs || logs.length === 0) {
            return NextResponse.json({
                markdown: "### No activity yet! 🌟\n\nStart your first adventure today to earn your Weekly Report Card!"
            });
        }

        // 2. Aggregate Data
        const subjectStats: Record<string, { total: number, correct: number }> = {};
        logs.forEach(log => {
            const sub = log.subject || "General";
            if (!subjectStats[sub]) subjectStats[sub] = { total: 0, correct: 0 };
            subjectStats[sub].total += 1;
            if (log.accuracy_score > 50) subjectStats[sub].correct += 1;
        });

        const summary = Object.entries(subjectStats)
            .map(([sub, stats]) => `${sub}: ${stats.correct}/${stats.total}`)
            .join(', ');

        const streak = logs.length; // rough "activity" count

        // 3. Generate Report Card
        const systemPrompt = `
      You are the Headmaster of a magical school. Write a Weekly Report Card for ${studentName || 'Student'}.
      
      Performance Data:
      ${summary}
      Total Activities: ${streak}
      
      Task:
      - Give a fun "Grade" (e.g. "Wizard Class", "Jedi Master", or "Apprentice").
      - Highlight Strongest Subject.
      - Gentle advice for Weakest Subject.
      - Use emojis and markdown. Keep it encouraging!
    `;

        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: "Generate report." },
            ],
        });

        const report = completion.choices[0].message.content || "Great job! Keep learning!";

        return NextResponse.json({ markdown: report });

    } catch (error) {
        console.error('Report API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
