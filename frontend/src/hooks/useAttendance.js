import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export function useAttendance(sessionId) {
  const [students, setStudents] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState(new Map());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const fetchAttendanceData = useCallback(async () => {
    if (!sessionId) return;
    
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch all active students
      const { data: studentsData, error: studentError } = await supabase
        .from('students')
        .select('id, name, usn, branch_code')
        .eq('is_active', true)
        .order('name');
      
      if (studentError) throw studentError;

      // 2. Fetch existing attendance for selected session
      const { data: existingData, error: attendanceError } = await supabase
        .from('attendance')
        .select('student_id, present')
        .eq('session_id', sessionId);
      
      if (attendanceError) throw attendanceError;

      // Build attendance map: Map<studentId, 'present' | 'absent' | null>
      const newMap = new Map();
      
      // Initialize all as null (unmarked)
      studentsData.forEach(s => newMap.set(s.id, null));
      
      // Pre-populate from existing records
      if (existingData) {
        existingData.forEach(record => {
          newMap.set(record.student_id, record.present ? 'present' : 'absent');
        });
      }

      setStudents(studentsData);
      setAttendanceMap(newMap);
    } catch (err) {
      console.error('Error fetching attendance data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  const saveAttendance = async () => {
    if (!sessionId) return { error: 'No session selected' };
    
    setSaving(true);
    setError(null);
    try {
      // Get current user for marked_by
      const { data: { user } } = await supabase.auth.getUser();
      const { data: profile } = await supabase.from('users').select('display_name').eq('id', user.id).single();
      const markedBy = profile?.display_name || 'mentor';

      const rows = students
        .filter(s => attendanceMap.get(s.id) !== null)
        .map(s => ({
          student_id: s.id,
          session_id: sessionId,
          present: attendanceMap.get(s.id) === 'present',
          marked_by: markedBy,
          marked_at: new Date().toISOString()
        }));

      if (rows.length === 0) {
        return { success: true, count: 0 };
      }

      const { error: upsertError } = await supabase
        .from('attendance')
        .upsert(rows, { onConflict: 'student_id,session_id' });
      
      if (upsertError) throw upsertError;

      return { success: true, count: rows.length };
    } catch (err) {
      console.error('Error saving attendance:', err);
      setError(err.message);
      return { error: err.message };
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = (studentId, status) => {
    setAttendanceMap(prev => {
      const next = new Map(prev);
      next.set(studentId, status);
      return next;
    });
  };

  const bulkUpdate = (status) => {
    setAttendanceMap(prev => {
      const next = new Map(prev);
      students.forEach(s => next.set(s.id, status));
      return next;
    });
  };

  return {
    students,
    attendanceMap,
    loading,
    saving,
    error,
    fetchAttendanceData,
    saveAttendance,
    updateStatus,
    bulkUpdate
  };
}
