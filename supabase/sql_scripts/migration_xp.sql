-- Migration: Add XP and Level to Students for Gamification
-- Run this in Supabase SQL Editor

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='students' AND column_name='xp') THEN
        ALTER TABLE students ADD COLUMN xp INTEGER DEFAULT 0;
        ALTER TABLE students ADD COLUMN level INTEGER DEFAULT 1;
    END IF;
END $$;
