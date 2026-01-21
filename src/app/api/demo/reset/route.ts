import { createClient } from "@/lib/supabase/client";
import { NextResponse } from "next/server";

export async function POST() {
    const supabase = createClient();

    try {
        const { error } = await supabase.rpc('reset_demo_data');
        if (error) throw error;

        return NextResponse.json({ success: true, message: "Demo data reset successfully" });
    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
