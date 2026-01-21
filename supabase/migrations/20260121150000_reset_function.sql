-- Function to Reset Demo Data
-- Wipes all user-generated content to restore "Fresh" state

CREATE OR REPLACE FUNCTION reset_demo_data()
RETURNS VOID AS $$
BEGIN
    -- 1. Delete Student Activity
    DELETE FROM student_logs; 
    -- (Note: In a real app, maybe keep some seed logs? For now, wipe all new activity)
    
    -- 2. Delete Assignments (Cascades to questions and submissions)
    DELETE FROM assignments;
    
    -- 3. Delete Queries
    DELETE FROM student_queries;

    -- 4. Reset Syllabus (Optional: If users messed it up, we can re-insert default)
    -- Ideally, we'd run the seed script again here, but simple deletes are safer for a basic reset.
    
    -- 5. Restore Default Syllabus (Hardcoded reset for Demo safety)
    UPDATE syllabus SET content = 'Unit 1: Large Numbers\n- Place value up to 6 digits\n- Comparing and ordering' 
    WHERE subject = 'Mathematics';
    
    UPDATE syllabus SET content = 'Unit 1: Living World\n- Plants and Photosynthesis' 
    WHERE subject = 'Science';

END;
$$ LANGUAGE plpgsql;
