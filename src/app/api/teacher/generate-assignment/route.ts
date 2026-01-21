
import { createClient } from "@/lib/supabase/server";
import { format } from "date-fns";
import { OpenAI } from "openai";


export async function POST(req: Request) {
    const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
    });
    const supabase = createClient();
    const { subject, topic, classId, type } = await req.json(); // Added type

    try {
        // 1. Fetch Syllabus
        const { data: syllabus } = await supabase
            .from('syllabus')
            .select('content')
            .eq('class_id', classId)
            .eq('subject', subject)
            .single();

        const syllabusContent = syllabus?.content || "No specific syllabus uploaded.";

        // 2. Call AI
        let systemPrompt = `
        You are a helpful teacher's assistant.
        You have access to the following syllabus for ${subject}:
        ---
        ${syllabusContent}
        ---
        The teacher wants to create an assignment on the topic: "${topic}".
        `;

        if (type === 'quiz') {
            systemPrompt += `
            Generate a JSON object with:
            1. "title": A creative title.
            2. "questions": An array of 5 questions.
               Each question must have:
               - "question_text": String
               - "options": Array of 4 strings
               - "correct_answer": String (must match one option exactly)
               - "points": Integer (default 10)
            
            Return ONLY valid JSON.
            `;
        } else {
            systemPrompt += `
            Generate a creative Assignment Title.
            Return a JSON object: { "title": "The Title" }
            `;
        }

        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: "Generate assignment content." }
            ],
            temperature: 0.7,
            response_format: { type: "json_object" }
        });

        const content = JSON.parse(response.choices[0].message.content || "{}");

        return Response.json({
            title: content.title || `${topic} Assignment`,
            questions: content.questions || [],
            success: true
        });

    } catch (error) {
        console.error("AI Generation Error:", error);
        return Response.json({ error: "Failed to generate assignment." }, { status: 500 });
    }
}
