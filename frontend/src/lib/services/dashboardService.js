import { supabase } from '../supabase';

export const dashboardService = {
  /**
   * Fetches core stats for the dashboard
   */
  async getOverallStats() {
    const [
      { count: sessionCount },
      { count: studentCount },
      { data: attendanceData },
      { data: lastSession }
    ] = await Promise.all([
      supabase.from('sessions').select('*', { count: 'exact', head: true }),
      supabase.from('students').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('attendance').select('present'),
      supabase.from('sessions').select('date').order('date', { ascending: false }).limit(1)
    ]);

    let overallAtt = 0;
    if (attendanceData && attendanceData.length > 0) {
      const presentCount = attendanceData.filter(a => a.present).length;
      overallAtt = Math.round((presentCount / attendanceData.length) * 100);
    }

    return {
      totalSessions: sessionCount || 0,
      overallAttendance: overallAtt,
      activeStudents: studentCount || 0,
      lastSessionDate: lastSession?.[0]?.date || null
    };
  },

  /**
   * Identifies top and bottom performing students
   */
  async getProgramPerformance() {
    const { data: allAttendance } = await supabase
      .from('attendance')
      .select('student_id, present, students(name)');
    
    if (!allAttendance || allAttendance.length === 0) {
      return { highest: null, lowest: null };
    }

    const studentStats = {};
    allAttendance.forEach(record => {
      if (!studentStats[record.student_id]) {
        studentStats[record.student_id] = { name: record.students.name, present: 0, total: 0 };
      }
      studentStats[record.student_id].total++;
      if (record.present) studentStats[record.student_id].present++;
    });

    let highest = { id: '', name: '', pct: 0 };
    let lowest = { id: '', name: '', pct: 101 }; // Higher than 100 to initialize

    Object.entries(studentStats).forEach(([id, stat]) => {
      const pct = (stat.present / stat.total) * 100;
      if (pct > highest.pct) highest = { id, name: stat.name, pct };
      if (pct < lowest.pct) lowest = { id, name: stat.name, pct };
    });

    return {
      highest: highest.name ? { id: highest.id, name: highest.name, pct: Math.round(highest.pct) } : null,
      lowest: lowest.pct <= 100 ? { id: lowest.id, name: lowest.name, pct: Math.round(lowest.pct) } : null
    };
  },

  /**
   * Fetches recent sessions with attendance highlights
   */
  async getRecentSessions() {
    const { data: sessions } = await supabase
      .from('sessions')
      .select(`
        id, 
        date, 
        topic, 
        attendance(present)
      `)
      .order('date', { ascending: false })
      .limit(5);
    
    if (!sessions) return [];

    return sessions.map(s => {
      const total = s.attendance?.length || 0;
      const present = s.attendance?.filter(a => a.present).length || 0;
      const pct = total > 0 ? Math.round((present / total) * 100) : 0;
      
      return {
        id: s.id,
        topic: s.topic,
        date: s.date,
        attendancePct: pct,
        totalStudents: total
      };
    });
  },

  /**
   * Performs a global search for students and sessions
   */
  async globalSearch(query) {
    if (!query || query.length < 2) return { students: [], sessions: [] };

    const [students, sessions] = await Promise.all([
      supabase.from('students').select('id, name, usn').ilike('name', `%${query}%`).limit(5),
      supabase.from('sessions').select('id, topic, date').ilike('topic', `%${query}%`).limit(5)
    ]);

    return {
      students: students.data || [],
      sessions: sessions.data || []
    };
  }
};
