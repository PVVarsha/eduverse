-- Seed Random Syllabus for Distinct Subjects
-- Fixed: Uses correct columns (grade, section) to find class

-- Math Syllabus (Class 4B)
INSERT INTO syllabus (class_id, subject, content)
VALUES (
    (SELECT id FROM classes WHERE grade = '4' AND section = 'B' LIMIT 1),
    'Mathematics',
    E'Unit 1: Large Numbers\n- Place value up to 6 digits\n- Comparing and ordering\n\nUnit 2: Operations\n- Addition and Subtraction of 4-digit numbers\n- Multiplication tables (2-12)\n\nUnit 3: Fractions\n- Introduction to numerator/denominator\n- Equivalent fractions'
) ON CONFLICT (class_id, subject) DO UPDATE SET content = EXCLUDED.content;

-- Science Syllabus (Class 4B)
INSERT INTO syllabus (class_id, subject, content)
VALUES (
    (SELECT id FROM classes WHERE grade = '4' AND section = 'B' LIMIT 1),
    'Science',
    E'Unit 1: Living World\n- Plants and Photosynthesis\n- Animal Habitats\n\nUnit 2: Materials\n- States of Matter (Solid, Liquid, Gas)\n- Water Cycle\n\nUnit 3: Space\n- The Solar System\n- Earth\'s Rotation'
) ON CONFLICT (class_id, subject) DO UPDATE SET content = EXCLUDED.content;

-- English Syllabus (Class 4B)
INSERT INTO syllabus (class_id, subject, content)
VALUES (
    (SELECT id FROM classes WHERE grade = '4' AND section = 'B' LIMIT 1),
    'English',
    E'Unit 1: Grammar\n- Nouns and Verbs\n- Punctuation basics\n\nUnit 2: Creative Writing\n- Story structure (Beginning, Middle, End)\n- Descriptive writing\n\nUnit 3: Reading\n- Comprehension strategies\n- Vocabulary building'
) ON CONFLICT (class_id, subject) DO UPDATE SET content = EXCLUDED.content;
