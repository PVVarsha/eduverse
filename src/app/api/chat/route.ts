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
        const { message, role, classId, userId } = await req.json();
        let systemPrompt = "";

        if (role === 'teacher') {
            // --- TEACHER CONTEXT ---
            // 0. Fetch Teacher Profile (for RBAC)
            let teacherSubject = null;
            let isAdmin = false;

            if (userId) {
                const { data: teacher } = await supabase
                    .from('teachers')
                    .select('subject_specialty, is_admin')
                    .eq('id', userId)
                    .single();

                if (teacher) {
                    isAdmin = teacher.is_admin;
                    teacherSubject = teacher.subject_specialty;
                }
            }

            // 1. Fetch Syllabus (Filter by subject if not admin)
            let syllabusQuery = supabase
                .from('syllabus')
                .select('subject, content')
                .eq('class_id', classId || 'default');

            if (!isAdmin && teacherSubject) {
                syllabusQuery = syllabusQuery.eq('subject', teacherSubject);
            }
            const { data: syllabus } = await syllabusQuery;

            // 2. Fetch Recent Logs (Class-wide)
            // Filter by subject if not admin
            let logsQuery = supabase
                .from('student_logs')
                .select('student_id, activity_type, subject, accuracy_score, teacher_feedback, students(name)')
                .order('timestamp', { ascending: false })
                .limit(15);

            if (!isAdmin && teacherSubject) {
                logsQuery = logsQuery.eq('subject', teacherSubject);
            }
            const { data: logs } = await logsQuery;

            const context = `
            CONTEXT DATA:
            [Teacher Role]: ${isAdmin ? 'School Admin (All Subjects)' : `${teacherSubject} Teacher`}
            
            [Active Syllabus]:
            ${syllabus?.map((s: any) => `${s.subject}: ${s.content?.substring(0, 300) || 'No Content'}...`).join('\n') || "No Syllabus Uploaded"}
            
            [Recent Class Activity]:
            ${logs?.map((l: any) => `${l.students?.name || 'Student'} scored ${l.accuracy_score}% in ${l.subject}: "${l.teacher_feedback}"`).join('\n') || "No recent activity"}
            `;

            systemPrompt = `
            You are 'EduAssist', an expert pedagogical assistant and data analyst for a K-12 teacher.
            You have access to the class syllabus and real-time performance logs.
            
            Your Goals:
            1. Analyze student performance based on the logs.
            2. Suggest teaching strategies aligned with the syllabus.
            3. Be professional, encouraging, and succinct.
            
            ${context}
            
            FORMATTING RULES:
            - Use ### Headings to separate main ideas.
            - Use - Bullet points for lists.
            - Use **Bold** for student names or key metrics.
            - Keep paragraphs short used for easy reading.
            `;

        } else {
            // --- STUDENT CONTEXT ---
            // 1. Fetch Recent Logs directly (Dynamic Inference)
            const { data: logs } = await supabase
                .from('student_logs')
                .select(`
                    subject, concept_tag, accuracy_score, teacher_feedback, timestamp,
                    students (name)
                `)
                .order('timestamp', { ascending: false })
                .limit(15);

            // Aggregate by Student for cleaner context
            const studentInsights: Record<string, string[]> = {};

            logs?.forEach((log: any) => {
                const name = log.students?.name || "Unknown";
                if (!studentInsights[name]) studentInsights[name] = [];

                studentInsights[name].push(
                    `- ${log.subject} (${log.concept_tag || 'General'}): ${log.accuracy_score === 100 ? 'Correct' : 'Incorrect'}. AI Note: "${log.teacher_feedback}"`
                );
            });

            const contextText = Object.entries(studentInsights).map(([name, insights]) => {
                return `Student: ${name}\nRecent Activity:\n${insights.join('\n')}`;
            }).join('\n\n') || "No recent student activity.";

            systemPrompt = `
            You are 'Sahayak', an expert pedagogical assistant for a student.
            
            Here is the Live Activity Feed (Inferred Context):
            ${contextText}
            
            User Question: "${message}"
            
            Task:
            - Answer based on the patterns you see above.
            - If a student is repeatedly failing a concept, point it out gently.
            - Suggest specific help.
            `;
        }

        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: systemPrompt + "\n\nIMPORTANT: Format your response using Markdown. Use **Bold** for key terms, lists for steps, and ### Headings for sections. Keep it structured and easy to read." },
                { role: "user", content: message }
            ],
            temperature: 0.7,
        });

        return NextResponse.json({ reply: response.choices[0].message.content });

    } catch (error) {
        console.error("Chat API Error:", error);
        return NextResponse.json({ error: "Failed to generate response" }, { status: 500 });
    }
}
