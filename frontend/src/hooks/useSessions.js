import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export function useSessions() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('sessions')
        .select(`
          id, 
          date, 
          topic, 
          type:session_type, 
          duration:duration_hours,
          attendance(present)
        `)
        .order('date', { ascending: false });

      if (error) throw error;

      // Compute presentCount and totalCount per session client-side
      const processedSessions = data.map(session => {
        const attendance = session.attendance || [];
        const presentCount = attendance.filter(a => a.present).length;
        const totalCount = attendance.length;
        
        return {
          ...session,
          presentCount,
          totalCount
        };
      });

      setSessions(processedSessions);
    } catch (err) {
      console.error('Error fetching sessions:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  return { sessions, loading, error, refetchSessions: fetchSessions };
}
