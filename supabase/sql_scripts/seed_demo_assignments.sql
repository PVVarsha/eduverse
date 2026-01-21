-- Seed Demo Assignments
-- CLEARS ALL OLD DATA TO PREVENT DUPLICATES
TRUNCATE TABLE assignment_submissions CASCADE;
TRUNCATE TABLE assignment_questions CASCADE;
DELETE FROM assignments;

DO $$
DECLARE
    v_class_id UUID;
    v_math_id UUID := uuid_generate_v4();
    v_science_id UUID := uuid_generate_v4();
    v_english_id UUID := uuid_generate_v4();
BEGIN
    -- Get Class ID
    SELECT id INTO v_class_id FROM classes LIMIT 1;

    -- 1. Math Quiz (Manual, Teacher Assigned)
    INSERT INTO assignments (id, class_id, subject, title, due_date, status, type, time_limit, syllabus_topic)
    VALUES 
    (v_math_id, v_class_id, 'Mathematics', 'Fun with Fractions', NOW() + INTERVAL '7 days', 'Pending', 'quiz', 15, NULL); -- NULL = Manual Badge

    INSERT INTO assignment_questions (assignment_id, question_text, options, correct_answer, points)
    VALUES
    (v_math_id, 'What is 1/2 + 1/2?', '["1", "2", "1/4", "1/2"]', '1', 10),
    (v_math_id, 'Which is larger?', '["1/4", "1/2", "1/8", "1/10"]', '1/2', 10),
    (v_math_id, 'Top number of a fraction is called?', '["Denominator", "Numerator", "Quotient", "Product"]', 'Numerator', 10),
    (v_math_id, 'Bottom number of a fraction is called?', '["Denominator", "Numerator", "Quotient", "Product"]', 'Denominator', 10),
    (v_math_id, 'What is half of 100?', '["50", "25", "10", "5"]', '50', 10);

    -- 2. Science Quiz (Manual Content, but marked as AI Generated for Badge)
    INSERT INTO assignments (id, class_id, subject, title, due_date, status, type, time_limit, syllabus_topic)
    VALUES 
    (v_science_id, v_class_id, 'Science', 'Cosmic Trivia', NOW() + INTERVAL '5 days', 'Pending', 'quiz', 10, 'Space'); -- Topic = AI Badge

    -- Pre-filled questions so they are GUARANTEED to be visible (User Request)
    INSERT INTO assignment_questions (assignment_id, question_text, options, correct_answer, points)
    VALUES
    (v_science_id, 'Which planet is known as the Red Planet?', '["Venus", "Mars", "Jupiter", "Saturn"]', 'Mars', 10),
    (v_science_id, 'What is the name of our galaxy?', '["Andromeda", "Milky Way", "Whirlpool", "Sombrero"]', 'Milky Way', 10),
    (v_science_id, 'Humans first walked on the moon in which year?', '["1969", "1950", "2000", "1985"]', '1969', 10),
    (v_science_id, 'Which is the hottest planet in our solar system?', '["Mercury", "Venus", "Mars", "Sun"]', 'Venus', 10),
    (v_science_id, 'What force keeps us on the ground?', '["Magnetism", "Friction", "Gravity", "Tension"]', 'Gravity', 10);

    -- 3. English (Essay)
    INSERT INTO assignments (id, class_id, subject, title, due_date, status, type, time_limit, syllabus_topic)
    VALUES 
    (v_english_id, v_class_id, 'English', 'My Favorite Holiday', NOW() + INTERVAL '3 days', 'Pending', 'essay', 0, 'Creative Writing');

END $$;
