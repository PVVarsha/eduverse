
import { createClient } from "@/lib/supabase/server";
import { OpenAI } from "openai";


export async function POST(req: Request) {
    const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
    });

    const { subjects, studentId } = await req.json();

    // Subjects array: ["Mathematics", "Science", "English", "Environment"]

    try {
        const prompt = `
            Generate a Daily Quiz for a Grade 4 student.
            Topic: ${subjects[0]} (Subject: ${subjects[0]}).
            
            CRITICAL RULES:
            1. Generate EXACTLY 5 questions for this subject.
            2. The questions should be fun, engaging, and appropriate for Grade 4.
            3. Return the result as a single JSON object with a "questions" array.
            
            Structure:
            {
                "questions": [
                    {
                        "subject": "${subjects[0]}",
                        "question_text": "...",
                        "options": ["A", "B", "C", "D"],
                        "correct_answer": "A"
                    },
                    ...
                ]
            }
        `;

        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                { role: "system", content: "You are a Grade 4 quiz generator. You must output valid JSON." },
                { role: "user", content: prompt }
            ],
            temperature: 0.7,
            response_format: { type: "json_object" }
        });

        const content = JSON.parse(response.choices[0].message.content || "{}");

        // Add IDs to questions for frontend tracking
        const questionsWithIds = content.questions.map((q: any, idx: number) => ({
            id: `dq_${idx}`,
            ...q
        }));

        return Response.json({ questions: questionsWithIds });
    } catch (e) {
        console.error(e);
        return Response.json({ error: "Failed to generate daily quiz" }, { status: 500 });
    }
}
