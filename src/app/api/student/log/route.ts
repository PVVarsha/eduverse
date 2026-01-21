import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
    try {
        const { transcript, studentId, accuracy, concept } = await req.json();
        const supabase = await createClient(); // Await the async createClient

        // In a real app, validate session here too

        const { error } = await supabase.from('student_logs').insert({
            student_id: studentId,
            activity_type: 'voice_practice',
            voice_transcript: transcript,
            accuracy_score: accuracy, // 0-100
            concept_tag: concept,
            timestamp: new Date().toISOString()
        });

        if (error) {
            console.error("Supabase Log Error:", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error('Log API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
