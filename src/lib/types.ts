export type School = {
    id: string;
    name: string;
    school_code: string;
    created_at: string;
};

export type Teacher = {
    id: string;
    school_id: string;
    email: string;
    name: string;
    subject_specialty: string | null;
    created_at: string;
};

export type Class = {
    id: string;
    school_id: string;
    teacher_id: string | null;
    grade: string;
    section: string;
    created_at: string;
};

export type Student = {
    id: string;
    class_id: string;
    name: string;
    passcode: string;
    profile_avatar: string | null;
    created_at: string;
};

export type StudentLog = {
    id: string;
    student_id: string;
    activity_type: string;
    voice_transcript: string | null;
    accuracy_score: number | null;
    concept_tag: string | null;
    timestamp: string;
};

export type DailyBriefing = {
    id: string;
    class_id: string;
    date: string;
    summary_text: string | null;
    struggling_student_ids: string[];
    created_at: string;
};

export type Assignment = {
    id: string;
    class_id: string;
    subject: string;
    title: string;
    due_date: string;
    status: "Pending" | "Completed";
    created_at: string;
};
