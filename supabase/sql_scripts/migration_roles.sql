-- Migration: Role-Based Access & New Data
-- Run this in Supabase SQL Editor

-- 1. Add is_admin column to Teachers
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE;

-- 2. Create New Class (Grade 5, Section B)
-- Function to safely insert class if not exists
DO $$
DECLARE
    target_school_id UUID;
    new_class_id UUID;
BEGIN
    SELECT id INTO target_school_id FROM schools WHERE school_code = 'SCH-88';
    
    -- Insert 5B if not exists
    IF NOT EXISTS (SELECT 1 FROM classes WHERE school_id = target_school_id AND grade = '5' AND section = 'B') THEN
        INSERT INTO classes (school_id, teacher_id, grade, section)
        VALUES (target_school_id, NULL, '5', 'B'); -- Teacher ID will be updated linked later or kept NULL
    END IF;
END $$;

-- 3. Create Teacher Accounts (English Admin, Math, Science)
-- NOTE: This attempts to insert into auth.users. 
-- In a real production env, use the Supabase Dashboard invitation flow.
-- For local dev/demo, we assume we can insert if we have permissions or just insert into public.teachers and let user sign up manually.
-- BETTER APPROACH for Demo Script: Insert into public.teachers, and use the 'Demo Login' button logic or just assume accounts exist.
-- User asked to "create accounts", so I will generate the SQL to insert them into auth.users if possible, similar to previous migration.

-- Function to create teacher user
CREATE OR REPLACE FUNCTION create_teacher_user(
    email_input TEXT,
    password_input TEXT,
    name_input TEXT,
    subject_input TEXT,
    admin_input BOOLEAN
) RETURNS VOID AS $$
DECLARE
    new_user_id UUID;
    target_school_id UUID;
BEGIN
    -- Get School
    SELECT id INTO target_school_id FROM schools WHERE school_code = 'SCH-88';

    -- 1. Create in auth.users (if not exists)
    SELECT id INTO new_user_id FROM auth.users WHERE email = email_input;
    
    IF new_user_id IS NULL THEN
        INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, recovery_sent_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
        VALUES (
            '00000000-0000-0000-0000-000000000000',
            gen_random_uuid(),
            'authenticated',
            'authenticated',
            email_input,
            crypt(password_input, gen_salt('bf')),
            NOW(),
            NULL,
            NULL,
            '{"provider":"email","providers":["email"]}',
            json_build_object('name', name_input, 'role', 'teacher'),
            NOW(),
            NOW(),
            '',
            '',
            '',
            ''
        ) RETURNING id INTO new_user_id;
        
        -- Insert Identity
        INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
        VALUES (
            gen_random_uuid(),
            new_user_id,
            json_build_object('sub', new_user_id, 'email', email_input),
            'email',
            new_user_id::text, -- Use user_id as provider_id for internal email auth
            NOW(),
            NOW(),
            NOW()
        );
    END IF;

    -- 2. Create in public.teachers (Link to Auth User)
    IF NOT EXISTS (SELECT 1 FROM public.teachers WHERE email = email_input) THEN
        INSERT INTO public.teachers (id, school_id, name, email, subject_specialty, is_admin)
        VALUES (new_user_id, target_school_id, name_input, email_input, subject_input, admin_input);
    ELSE
        -- Update existing if needed (e.g. set admin)
        UPDATE public.teachers SET is_admin = admin_input, subject_specialty = subject_input WHERE email = email_input;
    END IF;

END;
$$ LANGUAGE plpgsql;

-- Execute Creation
SELECT create_teacher_user('english@eduassist.com', 'password123', 'John English', 'English', TRUE);
SELECT create_teacher_user('math@eduassist.com', 'password123', 'Mary Math', 'Mathematics', FALSE);
SELECT create_teacher_user('science@eduassist.com', 'password123', 'Steve Science', 'Science', FALSE);

-- Clean up
DROP FUNCTION create_teacher_user;
