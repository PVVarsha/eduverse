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
        const { subject, studentId } = await req.json();
        const topic = subject || "General Knowledge";

        // 1. Fetch History (Recent Concepts)
        let priorConcepts = "";
        if (studentId) {
            const { data: logs } = await supabase
                .from('student_logs')
                .select('concept_tag') // concepts are better than raw text for variety
                .eq('student_id', studentId)
                .eq('subject', topic)
                .order('timestamp', { ascending: false })
                .limit(15);

            if (logs && logs.length > 0) {
                // simple dedupe
                const concepts = Array.from(new Set(logs.map(l => l.concept_tag).filter(Boolean)));
                priorConcepts = concepts.join(", ");
            }
        }

        const systemPrompt = `
      You are a playful AI tutor for a Grade 4 student.
      Subject: ${topic}
      
      Task: Generate a UNIQUE, fun, and educational question.
      
      Constraints:
      1. Keep it under 20 words.
      2. **CRITICAL**: Do NOT ask about these concepts again: [${priorConcepts}].
      3. Use a totally different concept/number/topic if possible.
      
      Output Format (JSON):
      {
        "question": "The actual question text",
        "concept_tag": "A short tag describing the core concept (e.g. '7x8 Multi', 'Mars', 'Verb Tense')"
      }
    `;

        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: "Ask me a new question!" },
            ],
            response_format: { type: "json_object" }
        });

        const data = JSON.parse(completion.choices[0].message.content || "{}");

        // Fallback
        const question = data.question || `Tell me something about ${topic}.`;
        const concept_tag = data.concept_tag || "General";

        return NextResponse.json({ question, concept_tag });

    } catch (error) {
        console.error('Question API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error', question: "What is 2 + 2?", concept_tag: "Addition" }, { status: 500 });
    }
}
