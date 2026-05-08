-- 1. DROP EXISTING RECURSIVE POLICIES
DROP POLICY IF EXISTS "mentors_all_users" ON public.users;
DROP POLICY IF EXISTS "users_read_own" ON public.users;

DROP POLICY IF EXISTS "mentors_all_students" ON public.students;
DROP POLICY IF EXISTS "students_read_own_profile" ON public.students;

DROP POLICY IF EXISTS "mentors_all_sessions" ON public.sessions;
DROP POLICY IF EXISTS "students_read_all_sessions" ON public.sessions;

DROP POLICY IF EXISTS "mentors_all_attendance" ON public.attendance;
DROP POLICY IF EXISTS "students_read_own_attendance" ON public.attendance;

DROP POLICY IF EXISTS "mentors_all_materials" ON public.materials;
DROP POLICY IF EXISTS "students_read_all_materials" ON public.materials;

DROP POLICY IF EXISTS "mentors_all_import_log" ON public.import_log;

-- 2. CREATE NEW NON-RECURSIVE POLICIES

-- USERS
CREATE POLICY "users_read_own" ON public.users
    FOR SELECT USING (id = auth.uid());

CREATE POLICY "mentors_read_all_users" ON public.users
    FOR SELECT USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'mentor');

-- STUDENTS
CREATE POLICY "mentors_all_students" ON public.students
    FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'mentor');

CREATE POLICY "students_read_own_profile" ON public.students
    FOR SELECT USING (id = (SELECT student_id FROM public.users WHERE users.id = auth.uid()));
    -- Note: This subquery is safe because public.users policies are now non-recursive.

-- SESSIONS
CREATE POLICY "mentors_all_sessions" ON public.sessions
    FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'mentor');

CREATE POLICY "students_read_all_sessions" ON public.sessions
    FOR SELECT USING (true);

-- ATTENDANCE
CREATE POLICY "mentors_all_attendance" ON public.attendance
    FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'mentor');

CREATE POLICY "students_read_own_attendance" ON public.attendance
    FOR SELECT USING (student_id = (SELECT student_id FROM public.users WHERE users.id = auth.uid()));

-- MATERIALS
CREATE POLICY "mentors_all_materials" ON public.materials
    FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'mentor');

CREATE POLICY "students_read_all_materials" ON public.materials
    FOR SELECT USING (true);

-- IMPORT LOG
CREATE POLICY "mentors_all_import_log" ON public.import_log
    FOR ALL USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'mentor');
