-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Schools Table
CREATE TABLE schools (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    school_code TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Teachers Table
CREATE TABLE teachers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    subject_specialty TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Classes Table
CREATE TABLE classes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
    grade TEXT NOT NULL,
    section TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(school_id, grade, section)
);

-- Students Table
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    passcode TEXT NOT NULL,
    profile_avatar TEXT,
    -- Gamification Fields
    streak_count INTEGER DEFAULT 0,
    last_active_date DATE DEFAULT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Student Logs Table (Enhanced)
CREATE TABLE student_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID REFERENCES students(id) ON DELETE CASCADE,
    activity_type TEXT NOT NULL,
    subject TEXT, -- e.g., 'Maths', 'Science'
    voice_transcript TEXT,
    accuracy_score INTEGER CHECK (accuracy_score >= 0 AND accuracy_score <= 100),
    concept_tag TEXT,
    teacher_feedback TEXT, -- The AI's feedback
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Assignments Table
CREATE TABLE assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    title TEXT NOT NULL,
    due_date DATE,
    status TEXT DEFAULT 'Pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Daily Briefings Table (for Teachers)
CREATE TABLE daily_briefings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    summary_text TEXT,
    struggling_student_ids UUID[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_students_class_id ON students(class_id);
CREATE INDEX idx_student_logs_student_id ON student_logs(student_id);
CREATE INDEX idx_assignments_class_id ON assignments(class_id);

-- RLS
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_briefings ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read/write access" ON schools FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public read/write access" ON teachers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public read/write access" ON classes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public read/write access" ON students FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public read/write access" ON student_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public read/write access" ON daily_briefings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public read/write access" ON assignments FOR ALL USING (true) WITH CHECK (true);
