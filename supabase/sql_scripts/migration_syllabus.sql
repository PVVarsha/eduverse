-- Migration: Add Syllabus Table
-- Run this in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS syllabus (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    content TEXT NOT NULL, -- The raw syllabus text/chapters
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(class_id, subject) -- One syllabus per subject per class
);

-- RLS
ALTER TABLE syllabus ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read/write access" ON syllabus FOR ALL USING (true) WITH CHECK (true);
