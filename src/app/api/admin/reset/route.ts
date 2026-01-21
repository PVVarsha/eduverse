import { NextResponse } from "next/server";
import { resetDemoData } from "@/lib/reset-service";

export const dynamic = 'force-dynamic';

export async function GET() {
    const success = await resetDemoData();
    if (success) {
        return NextResponse.json({ message: "Demo data reset successfully." });
    } else {
        return NextResponse.json({ message: "Failed to reset data." }, { status: 500 });
    }
}
