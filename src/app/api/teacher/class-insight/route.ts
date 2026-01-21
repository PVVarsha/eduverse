
import { createClient } from "@/lib/supabase/server";
import { OpenAI } from "openai";


export async function POST(req: Request) {
    const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
    });

    const { submissionData } = await req.json();

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                { role: "system", content: "You are an expert educational data analyst. You will receive a list of student submissions (scores, names, subjects). Identify: 1. Overall Class Average. 2. Subjects students are struggling with. 3. Specific students who need help. 4. Recommendations for the teacher. Format in clean, professional Markdown." },
                { role: "user", content: `Data:\n${submissionData}` }
            ],
            temperature: 0.5,
        });

        const report = response.choices[0].message.content;

        return Response.json({ report });
    } catch (error) {
        return Response.json({ error: "Analysis failed" }, { status: 500 });
    }
}
