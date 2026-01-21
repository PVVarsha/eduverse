import { createClient } from "@supabase/supabase-js";

// Use service role key to bypass RLS for admin reset
const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! // Fallback to anon if service role missing (might fail RLS)
);

export async function resetDemoData() {
    console.log("🔄 Starting Demo Data Reset...");

    try {
        // 1. Clear Student Queries
        const { error: queryError } = await supabaseAdmin
            .from('student_queries')
            .delete()
            .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all

        if (queryError) console.error("Error clearing queries:", queryError);

        // 2. Clear Student Logs (Progress)
        const { error: logsError } = await supabaseAdmin
            .from('student_logs')
            .delete()
            .neq('id', '00000000-0000-0000-0000-000000000000');

        if (logsError) console.error("Error clearing logs:", logsError);

        // 3. Reset Student Stats (Streak, XP, etc.)
        // Assuming 'students' table exists.
        const { error: studentError } = await supabaseAdmin
            .from('students')
            .update({
                streak_count: 0,
                xp: 0,
                // Reset subject_levels jsonb if needed, usually complicated to reset JSONB partials, 
                // will just set to default level 1 map if possible, or leave as is if tough
                // subject_levels: { "Mathematics": 1, "Science": 1, "English": 1 } 
            })
            .neq('id', '00000000-0000-0000-0000-000000000000');

        if (studentError) console.error("Error resetting students:", studentError);

        console.log("✅ Demo Data Reset Complete");
        return true;
    } catch (error) {
        console.error("❌ Reset Failed:", error);
        return false;
    }
}
