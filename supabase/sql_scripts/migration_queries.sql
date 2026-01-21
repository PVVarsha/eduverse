-- Migration: Add Student Queries Table
-- Run this in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS student_queries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID REFERENCES students(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
    subject TEXT NOT NULL,
    query_text TEXT NOT NULL,
    status TEXT DEFAULT 'Pending', -- Pending, Answered
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS
ALTER TABLE student_queries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read/write access" ON student_queries FOR ALL USING (true) WITH CHECK (true);
