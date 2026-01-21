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
        const { question, answer, subject, studentId, concept_tag } = await req.json();

        // 1. AI Evaluation
        const systemPrompt = `
      You are a teacher evaluating a Grade 4 student's answer.
      Subject: ${subject}
      Question: "${question}"
      Student Answer: "${answer}"
      
      Task:
      1. Determine correctness (loose matching).
      2. Provide short, encouraging feedback.
      3. Assign points (10 for correct, 0 incorrect).
      
      Response Format (JSON):
      {
        "correct": boolean,
        "feedback": string,
        "points": number
      }
    `;

        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: "Evaluate." },
            ],
            response_format: { type: "json_object" }
        });

        const result = JSON.parse(completion.choices[0].message.content || "{}");

        let levelUp = false;
        let finalLevel = 1;
        let progress = 0;

        if (studentId) {
            const today = new Date().toISOString().split('T')[0];
            const startOfDay = `${today}T00:00:00.000Z`;
            const endOfDay = `${today}T23:59:59.999Z`;

            // A. Check SUBJECT Count (Daily Progress)
            const { count: subjectCount } = await supabase
                .from('student_logs')
                .select('*', { count: 'exact', head: true })
                .eq('student_id', studentId)
                .eq('subject', subject)
                .gte('timestamp', startOfDay)
                .lt('timestamp', endOfDay);

            // Current progress including this one (which we are about to insert)
            progress = (subjectCount || 0) + 1;

            if (progress > 5) {
                return NextResponse.json({
                    dailyLimitReached: true,
                    message: `You've already mastered ${subject} for today! Come back tomorrow.`
                });
            }

            // B. Update Data (Levels & Streak)
            const { data: student } = await supabase
                .from('students')
                .select('streak_count, last_active_date, subject_levels, xp')
                .eq('id', studentId)
                .single();

            if (student) {
                // Initialize levels if missing
                const levels = student.subject_levels || { "Mathematics": 1, "Science": 1, "English": 1, "Environment": 1 };
                let currentSubjectLevel = levels[subject] || 1;

                // LEVEL UP LOGIC: If this is the 5th question
                if (progress === 5) {
                    currentSubjectLevel += 1;
                    levels[subject] = currentSubjectLevel;
                    levelUp = true;
                }
                finalLevel = currentSubjectLevel;

                // STREAK LOGIC (Global: 3 Qs total)
                // Fetch Total Count
                const { count: totalCount } = await supabase
                    .from('student_logs')
                    .select('*', { count: 'exact', head: true })
                    .eq('student_id', studentId)
                    .gte('timestamp', startOfDay)
                    .lt('timestamp', endOfDay);

                const totalDaily = (totalCount || 0) + 1;
                let newStreak = student.streak_count;

                if (totalDaily === 3) {
                    const lastActive = student.last_active_date;
                    const yesterday = new Date();
                    yesterday.setDate(yesterday.getDate() - 1);
                    const yesterdayStr = yesterday.toISOString().split('T')[0];

                    if (lastActive === yesterdayStr) {
                        newStreak += 1;
                    } else if (lastActive !== today) {
                        newStreak = 1;
                    }
                }

                // XP (Global Score)
                const currentXP = student.xp || 0;
                const finalXP = result.correct ? currentXP + 20 : currentXP;

                // Update Database
                await supabase.from('students').update({
                    subject_levels: levels,
                    streak_count: newStreak,
                    last_active_date: totalDaily >= 3 ? today : student.last_active_date,
                    xp: finalXP
                }).eq('id', studentId);
            }

            // C. Log Interaction
            await supabase.from('student_logs').insert({
                student_id: studentId,
                activity_type: 'voice_quiz',
                subject: subject,
                question_text: question,
                concept_tag: concept_tag || 'General',
                voice_transcript: answer,
                accuracy_score: result.correct ? 100 : 0,
                teacher_feedback: result.feedback
            });
        }

        return NextResponse.json({
            ...result,
            levelUp,
            newLevel: finalLevel,
            progress,
            dailyLimitReached: progress >= 5 && !levelUp // Force refresh if they try 6th
        });

    } catch (error) {
        console.error('Evaluate API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
