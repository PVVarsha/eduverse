-- Migration: Add AI Profile Summary
-- Run this in Supabase SQL Editor

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='students' AND column_name='ai_profile_summary') THEN
        ALTER TABLE students ADD COLUMN ai_profile_summary TEXT DEFAULT 'New student. No analysis yet.';
    END IF;
END $$;
