-- Seed Data for Sahayak (Safe Version)
-- Run this in Supabase SQL Editor

DO $$
DECLARE
    target_school_id UUID;
    target_teacher_id UUID;
    target_class_id UUID;
    target_student_id UUID;
BEGIN
    -- 1. Get or Create School
    SELECT id INTO target_school_id FROM schools WHERE school_code = 'SCH-88';
    IF target_school_id IS NULL THEN
        INSERT INTO schools (name, school_code) VALUES ('Greenwood High', 'SCH-88') RETURNING id INTO target_school_id;
    END IF;

    -- 2. Get or Create Teacher
    SELECT id INTO target_teacher_id FROM teachers WHERE email = 'demo@sahayak.com';
    IF target_teacher_id IS NULL THEN
        INSERT INTO teachers (school_id, email, name, subject_specialty) 
        VALUES (target_school_id, 'demo@sahayak.com', 'Sunita Sharma', 'Mathematics') 
        RETURNING id INTO target_teacher_id;
    END IF;

    -- 3. Get or Create Class
    SELECT id INTO target_class_id FROM classes WHERE school_id = target_school_id AND grade = '4' AND section = 'A';
    IF target_class_id IS NULL THEN
        INSERT INTO classes (school_id, teacher_id, grade, section) 
        VALUES (target_school_id, target_teacher_id, '4', 'A') 
        RETURNING id INTO target_class_id;
    END IF;

    -- 4. Get or Create Student (Rohan)
    SELECT id INTO target_student_id FROM students WHERE name = 'Rohan Gupta' AND class_id = target_class_id;
    IF target_student_id IS NULL THEN
        INSERT INTO students (class_id, name, passcode, profile_avatar, streak_count, last_active_date)
        VALUES (target_class_id, 'Rohan Gupta', '1234', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rohan', 3, NOW() - INTERVAL '1 day')
        RETURNING id INTO target_student_id;
    ELSE
        -- Update existing student logic if needed
        UPDATE students SET streak_count = 3, last_active_date = NOW() - INTERVAL '1 day' WHERE id = target_student_id;
    END IF;

    -- 5. Insert Assignments (Ignore if duplicates, simple check by title)
    IF NOT EXISTS (SELECT 1 FROM assignments WHERE title = 'Multiplication Tables (7-8)') THEN
        INSERT INTO assignments (class_id, subject, title, due_date, status) VALUES 
        (target_class_id, 'Mathematics', 'Multiplication Tables (7-8)', NOW() + INTERVAL '2 days', 'Pending'),
        (target_class_id, 'Science', 'Draw the Solar System', NOW() + INTERVAL '5 days', 'Pending'),
        (target_class_id, 'English', 'The Jungle Book: Chapter 3', NOW() + INTERVAL '1 day', 'Pending');
    END IF;

    -- 6. Insert Logs (Just insert, logs are historical)
    INSERT INTO student_logs (student_id, activity_type, subject, accuracy_score, teacher_feedback, concept_tag, timestamp) VALUES
    (target_student_id, 'voice_practice', 'Mathematics', 45, 'Review 7x8.', 'Multiplication', NOW() - INTERVAL '1 day'),
    (target_student_id, 'voice_practice', 'Science', 80, 'Good understanding of Mars.', 'Planets', NOW() - INTERVAL '2 hours');

END $$;
