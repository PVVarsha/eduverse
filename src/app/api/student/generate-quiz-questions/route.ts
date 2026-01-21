
import { createClient } from "@/lib/supabase/server";
import { OpenAI } from "openai";


export async function POST(req: Request) {
    const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
    });

    const { assignmentId, title, topic, subject } = await req.json();

    try {
        const supabase = await createClient();

        // 1. Check if questions already exist (Idempotency)
        const { data: existing } = await supabase.from('assignment_questions').select('*').eq('assignment_id', assignmentId);
        if (existing && existing.length > 0) {
            return Response.json({ success: true, questions: existing });
        }

        // 2. Generate if not found
        const prompt = `
            Generate a quiz for a Grade 4 student on the topic: "${topic || title}" (Subject: ${subject}).
            Generate exactly 5 multiple choice questions.
            
            Structure:
            {
                "questions": [
                    {
                        "question_text": "...",
                        "options": ["A", "B", "C", "D"],
                        "correct_answer": "A",
                        "points": 10
                    }
                ]
            }
        `;

        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                { role: "system", content: "You are a teacher creating a quiz." },
                { role: "user", content: prompt }
            ],
            response_format: { type: "json_object" }
        });

        const content = JSON.parse(response.choices[0].message.content || "{}");
        const questions = content.questions;



        // Insert questions into DB
        if (questions && questions.length > 0) {
            const { error } = await supabase.from('assignment_questions').insert(
                questions.map((q: any) => ({
                    assignment_id: assignmentId,
                    question_text: q.question_text,
                    options: q.options,
                    correct_answer: q.correct_answer,
                    points: q.points || 10
                }))
            );
            if (error) throw error;
        }

        return Response.json({ success: true, questions });
    } catch (e) {
        console.error(e);
        return Response.json({ error: "Failed to generate questions" }, { status: 500 });
    }
}
