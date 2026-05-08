-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Students Table
CREATE TABLE public.students (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    usn TEXT UNIQUE NOT NULL,
    admission_number TEXT,
    email TEXT,
    branch_code TEXT NOT NULL,
    batch TEXT DEFAULT '2024-2028',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Sessions Table
CREATE TABLE public.sessions (
    id SERIAL PRIMARY KEY,
    date DATE NOT NULL UNIQUE CHECK (date >= '2025-08-04'),
    topic TEXT NOT NULL,
    month_number INTEGER NOT NULL,
    duration_hours DECIMAL(3,1) DEFAULT 2.0,
    session_type TEXT DEFAULT 'offline',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. ImportLog Table (needs to exist before Attendance)
CREATE TABLE public.import_log (
    id SERIAL PRIMARY KEY,
    filename TEXT NOT NULL,
    uploaded_by TEXT NOT NULL,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    total_rows INTEGER NOT NULL,
    imported_rows INTEGER NOT NULL,
    skipped_rows INTEGER NOT NULL,
    warnings TEXT,
    column_mapping TEXT,
    status TEXT NOT NULL
);

-- 4. Attendance Table
CREATE TABLE public.attendance (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    session_id INTEGER NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
    present BOOLEAN NOT NULL,
    marked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    marked_by TEXT DEFAULT 'system',
    import_id INTEGER REFERENCES public.import_log(id) ON DELETE SET NULL,
    UNIQUE(student_id, session_id)
);

-- 5. Materials Table
CREATE TABLE public.materials (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    type TEXT NOT NULL,
    url TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Users Table (Public mirror for role mapping)
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('mentor', 'student')),
    student_id INTEGER REFERENCES public.students(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Trigger to auto-create user on student insert
CREATE OR REPLACE FUNCTION public.handle_new_student()
RETURNS TRIGGER AS $$
DECLARE
    new_user_id UUID;
BEGIN
    new_user_id := gen_random_uuid();
    
    -- Insert into auth.users
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password, 
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data, 
        created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
    )
    VALUES (
        '00000000-0000-0000-0000-000000000000', new_user_id, 'authenticated', 'authenticated', 
        NEW.usn || '@forge.local', 
        crypt(NEW.usn, gen_salt('bf')), 
        NOW(), 
        '{"provider": "email", "providers": ["email"]}', 
        jsonb_build_object('role', 'student', 'display_name', NEW.name),
        NOW(), NOW(), '', '', '', ''
    );

    -- Insert into auth.identities
    INSERT INTO auth.identities (
        id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    )
    VALUES (
        new_user_id, new_user_id, new_user_id, 
        jsonb_build_object('sub', new_user_id, 'email', NEW.usn || '@forge.local'), 
        'email', NOW(), NOW(), NOW()
    );

    -- Insert into public.users
    INSERT INTO public.users (id, email, role, student_id, display_name)
    VALUES (new_user_id, NEW.usn || '@forge.local', 'student', NEW.id, NEW.name);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_student_created
    AFTER INSERT ON public.students
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_student();

-- 8. Row Level Security (RLS)

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Students: Mentors can do anything. Students can only select their own record.
CREATE POLICY "mentors_all_students" ON public.students
    FOR ALL USING (EXISTS (SELECT 1 FROM public.users WHERE users.id = auth.uid() AND role = 'mentor'));

CREATE POLICY "students_read_own_profile" ON public.students
    FOR SELECT USING (id = (SELECT student_id FROM public.users WHERE users.id = auth.uid()));

-- Sessions: Mentors can do anything. Students can read all sessions.
CREATE POLICY "mentors_all_sessions" ON public.sessions
    FOR ALL USING (EXISTS (SELECT 1 FROM public.users WHERE users.id = auth.uid() AND role = 'mentor'));

CREATE POLICY "students_read_all_sessions" ON public.sessions
    FOR SELECT USING (true);

-- Attendance: Mentors can do anything. Students can only select their own attendance.
CREATE POLICY "mentors_all_attendance" ON public.attendance
    FOR ALL USING (EXISTS (SELECT 1 FROM public.users WHERE users.id = auth.uid() AND role = 'mentor'));

CREATE POLICY "students_read_own_attendance" ON public.attendance
    FOR SELECT USING (student_id = (SELECT student_id FROM public.users WHERE users.id = auth.uid()));

-- Materials: Mentors can do anything. Students can read all materials.
CREATE POLICY "mentors_all_materials" ON public.materials
    FOR ALL USING (EXISTS (SELECT 1 FROM public.users WHERE users.id = auth.uid() AND role = 'mentor'));

CREATE POLICY "students_read_all_materials" ON public.materials
    FOR SELECT USING (true);

-- ImportLog: Mentors can insert/select. Students cannot access.
CREATE POLICY "mentors_all_import_log" ON public.import_log
    FOR ALL USING (EXISTS (SELECT 1 FROM public.users WHERE users.id = auth.uid() AND role = 'mentor'));

-- Users: Mentors can do anything. Students can read own record.
CREATE POLICY "mentors_all_users" ON public.users
    FOR ALL USING (EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'mentor'));

CREATE POLICY "users_read_own" ON public.users
    FOR SELECT USING (id = auth.uid());
