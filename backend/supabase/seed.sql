DO $$
DECLARE
    mentor_id UUID := gen_random_uuid();
    co_mentor_id UUID := gen_random_uuid();
    i INTEGER;
    j INTEGER;
    sess_id INTEGER;
    stud_id INTEGER;
    names TEXT[] := ARRAY[
        'Abhishek Sharma', 'Divya Kulkarni', 'Ravi Kumar', 'Sneha Patil', 'Karthik N', 
        'Pooja Desai', 'Rahul K', 'Meghana Bhat', 'Aditya Rao', 'Nidhi Singh',
        'Siddharth M', 'Ananya Shetty', 'Varun Reddy', 'Kavya S', 'Arjun Patel',
        'Neha Gupta', 'Rohit Verma', 'Shruti Iyer', 'Vishal T', 'Aisha Khan',
        'Manoj Prabhakar', 'Sanjana R', 'Tejas V', 'Preeti G', 'Naveen Kumar'
    ];
    topics TEXT[] := ARRAY[
        '8-Layer AI Stack', 'ReAct Agent Pattern', 'pgvector RAG', 'Tiered Autonomy Multi-Agent',
        'Prompt Engineering Masterclass', 'Fine-tuning LLMs', 'Building with LangChain',
        'Deploying on Supabase', 'Vector Databases Deep Dive', 'AI Security & Guardrails',
        'Agentic Workflows', 'Evaluating LLM Outputs', 'RAG Optimization Techniques',
        'Stateful Agents with Graph', 'Vibe Engineering Demo Day'
    ];
    curr_date DATE := '2026-04-01';
BEGIN
    -- 1. Create Mentors
    INSERT INTO auth.users (instance_id, id, email, encrypted_password, email_confirmed_at, phone_confirmed_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data, aud, role, is_sso_user, is_anonymous)
    VALUES 
    ('00000000-0000-0000-0000-000000000000', mentor_id, 'nischay@theboringpeople.in', '$2b$10$8MGeBEg1MJA3FqWtpz93p.2XVsYfB9J/H3h/K9q1J8s9PZ8x2X/zO', NOW(), NOW(), NOW(), '{"provider": "email", "providers": ["email"]}', '{"role": "mentor", "display_name": "Nischay BK"}', 'authenticated', 'authenticated', false, false),
    ('00000000-0000-0000-0000-000000000000', co_mentor_id, 'varun@theboringpeople.in', '$2b$10$8MGeBEg1MJA3FqWtpz93p.2XVsYfB9J/H3h/K9q1J8s9PZ8x2X/zO', NOW(), NOW(), NOW(), '{"provider": "email", "providers": ["email"]}', '{"role": "mentor", "display_name": "Varun Reddy"}', 'authenticated', 'authenticated', false, false);

    INSERT INTO auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at)
    VALUES 
    (mentor_id, mentor_id, mentor_id, jsonb_build_object('sub', mentor_id, 'email', 'nischay@theboringpeople.in', 'email_verified', true), 'email', NOW()),
    (co_mentor_id, co_mentor_id, co_mentor_id, jsonb_build_object('sub', co_mentor_id, 'email', 'varun@theboringpeople.in', 'email_verified', true), 'email', NOW());

    INSERT INTO public.users (id, email, role, display_name)
    VALUES 
    (mentor_id, 'nischay@theboringpeople.in', 'mentor', 'Nischay BK'),
    (co_mentor_id, 'varun@theboringpeople.in', 'mentor', 'Varun Reddy');

    -- 2. Create Students (Trigger will auto-create auth.users)
    FOR i IN 1..25 LOOP
        INSERT INTO public.students (name, usn, branch_code, batch)
        VALUES (names[i], '4SH24CS' || LPAD(i::text, 3, '0'), CASE WHEN i % 3 = 0 THEN 'AI' WHEN i % 3 = 1 THEN 'CS' ELSE 'IS' END, '2024-2028');
    END LOOP;

    -- 3. Create Sessions
    FOR i IN 1..15 LOOP
        INSERT INTO public.sessions (date, topic, month_number, duration_hours, session_type)
        VALUES (curr_date + (i * 2), topics[i], CASE WHEN i <= 5 THEN 4 WHEN i <= 10 THEN 5 ELSE 6 END, 2.0, 'offline');
    END LOOP;

    -- 4. Create Attendance & Materials
    FOR sess_id IN 1..15 LOOP
        -- Materials
        INSERT INTO public.materials (session_id, title, type, url)
        VALUES 
        (sess_id, topics[sess_id] || ' Slides', 'slides', 'https://docs.google.com/presentation/...'),
        (sess_id, topics[sess_id] || ' Recording', 'recording', 'https://youtube.com/...');

        -- Attendance
        FOR stud_id IN 1..25 LOOP
            -- 80% chance of being present, some have lower probability to simulate realistic distribution
            IF random() < CASE WHEN stud_id % 5 = 0 THEN 0.5 ELSE 0.85 END THEN
                INSERT INTO public.attendance (student_id, session_id, present, marked_by)
                VALUES (stud_id, sess_id, true, 'Nischay BK');
            ELSE
                INSERT INTO public.attendance (student_id, session_id, present, marked_by)
                VALUES (stud_id, sess_id, false, 'Nischay BK');
            END IF;
        END LOOP;
    END LOOP;

    -- 5. Import Log History
    INSERT INTO public.import_log (filename, uploaded_by, total_rows, imported_rows, skipped_rows, status)
    VALUES 
    ('month4_attendance.csv', 'Nischay BK', 125, 120, 5, 'completed'),
    ('month5_mid_attendance.csv', 'Varun Reddy', 60, 60, 0, 'completed');

END $$;
