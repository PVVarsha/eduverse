-- Migration: Add Question Text to Logs for History Tracking
-- Run this in Supabase SQL Editor

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='student_logs' AND column_name='question_text') THEN
        ALTER TABLE student_logs ADD COLUMN question_text TEXT;
    END IF;
END $$;
