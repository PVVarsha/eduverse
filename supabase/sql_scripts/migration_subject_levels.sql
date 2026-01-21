-- Migration: Add Subject Levels for Granular Gamification
-- Run this in Supabase SQL Editor

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='students' AND column_name='subject_levels') THEN
        ALTER TABLE students ADD COLUMN subject_levels JSONB DEFAULT '{"Mathematics": 1, "Science": 1, "English": 1, "Environment": 1}'::jsonb;
    END IF;
END $$;
