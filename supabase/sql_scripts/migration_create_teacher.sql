-- SCRIPT: CREATE TEACHER MANUALLY (FIXED)
-- Run this in Supabase SQL Editor to force-create a working teacher account.

-- 1. Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Variables for our new user
DO $$
DECLARE
  new_uid UUID := gen_random_uuid();
  user_email TEXT := 'admin@sahayak.com';
  user_password TEXT := 'password123';
BEGIN
  -- 2.1. Check if user already exists
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = user_email) THEN
    
    -- 2.2. Insert into auth.users (Confirmed, Active)
    INSERT INTO auth.users (
      id,
      instance_id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) VALUES (
      new_uid,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      user_email,
      crypt(user_password, gen_salt('bf')), -- BCrypt Hash
      now(), -- CONFIRMED EMAIL (Crucial!)
      '{"provider":"email","providers":["email"]}',
      '{"name": "Principal Admin"}',
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    -- 2.3. Insert into public.teachers (Corrected Column Name)
    INSERT INTO public.teachers (id, name, school_id, email, subject_specialty)
    VALUES (
        new_uid, 
        'Principal Admin', 
        (SELECT id FROM schools LIMIT 1), -- Assign to first school found
        user_email,
        'General'
    );

    RAISE NOTICE 'User created: % / %', user_email, user_password;
  
  ELSE
    RAISE NOTICE 'User % already exists. If login fails, try deleting this row from auth.users first.', user_email;
  END IF;
END $$;
