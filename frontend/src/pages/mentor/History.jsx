import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Search, User, BookOpen, AlertCircle } from 'lucide-react';

export default function History() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState(searchParams.get('student') || '');
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sync state with URL params
  useEffect(() => {
    const studentId = searchParams.get('student');
    if (studentId) {
      setSelectedStudentId(studentId);
    }
  }, [searchParams]);

  useEffect(() => {
    async function fetchStudents() {
      const { data } = await supabase
        .from('students')
        .select('id, name, usn')
        .eq('is_active', true)
        .order('name');
      if (data) setStudents(data);
      setLoading(false);
    }
    fetchStudents();
  }, []);

  useEffect(() => {
    if (selectedStudentId) {
      fetchStudentHistory(selectedStudentId);
    } else {
      setStudentData(null);
    }
  }, [selectedStudentId]);

  async function fetchStudentHistory(id) {
    setLoading(true);
    try {
      const { data: profile } = await supabase.from('students').select('*').eq('id', id).single();
      
      const { data: allSessions } = await supabase.from('sessions').select('*').order('date');
      const { data: attendance } = await supabase.from('attendance').select('*').eq('student_id', id);

      // Build session map
      const sessionAttMap = {};
      attendance?.forEach(a => {
        sessionAttMap[a.session_id] = a;
      });

      // Calculate stats based ONLY on sessions where this student was active
      // For simplicity, we assume they were active for all sessions. In real world, filter by date.
      const attendedCount = attendance?.filter(a => a.present).length || 0;
      const totalSessionsCount = allSessions?.length || 0;
      const percentage = totalSessionsCount > 0 ? Math.round((attendedCount / totalSessionsCount) * 100) : 0;

      // Calculate streaks
      let currentStreak = 0;
      let longestStreak = 0;
      
      const sortedHistory = allSessions?.map(s => {
        const att = sessionAttMap[s.id];
        const isPresent = att ? att.present : null;
        
        if (isPresent) {
          currentStreak++;
          if (currentStreak > longestStreak) longestStreak = currentStreak;
        } else if (isPresent === false) {
          currentStreak = 0;
        }
        
        return {
          ...s,
          attendance: att
        };
      }).reverse() || [];

      setStudentData({
        profile,
        percentage,
        attendedCount,
        totalSessionsCount,
        currentStreak,
        longestStreak,
        history: sortedHistory,
        heatmapData: sortedHistory.slice().reverse() // chronological for heatmap
      });
      
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const getPctColor = (pct) => {
    if (pct >= 75) return 'text-success';
    if (pct >= 60) return 'text-warning';
    return 'text-danger';
  };

  return (
    <div className="max-w-[1440px] space-y-8">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-h1 text-fg-primary">Student History</h1>
          <p className="text-body text-fg-secondary">View detailed attendance profiles.</p>
        </div>
        <div className="w-full md:w-72 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-fg-tertiary" />
          <select 
            className="w-full bg-surface-inset border border-border-default rounded-md pl-9 pr-4 py-2.5 text-fg-primary text-sm appearance-none focus:border-accent-glow focus:shadow-[var(--shadow-focus)] outline-none"
            value={selectedStudentId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedStudentId(id);
              if (id) {
                setSearchParams({ student: id });
              } else {
                setSearchParams({});
              }
            }}
          >
            <option value="">Search student...</option>
            {students.map(s => (
              <option key={s.id} value={s.id}>{s.name} ({s.usn})</option>
            ))}
          </select>
        </div>
      </div>

      {!selectedStudentId && !loading && (
        <div className="flex flex-col items-center justify-center h-[400px] bg-surface rounded-2xl border border-dashed border-border-subtle">
          <User className="w-12 h-12 text-fg-tertiary mb-4" />
          <p className="text-body-lg text-fg-secondary">Select a student to view their history</p>
        </div>
      )}

      {loading && selectedStudentId && (
        <div className="animate-pulse grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="col-span-1 h-64 bg-surface rounded-2xl"></div>
          <div className="col-span-2 h-64 bg-surface rounded-2xl"></div>
          <div className="col-span-3 h-96 bg-surface rounded-2xl"></div>
        </div>
      )}

      {studentData && !loading && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Profile Card */}
            <Card className="col-span-1">
              <CardContent className="p-8 flex flex-col items-center text-center h-full justify-center">
                <div className="w-20 h-20 bg-surface-raised rounded-full border border-border-default flex items-center justify-center mb-6">
                  <span className="text-display-sm text-fg-primary">{studentData.profile.name.charAt(0)}</span>
                </div>
                <h2 className="text-display-sm text-fg-primary leading-tight">{studentData.profile.name}</h2>
                <p className="text-caption font-mono text-fg-tertiary mt-2">{studentData.profile.usn}</p>
                <div className="flex items-center gap-2 mt-4 mb-8">
                  <span className="px-3 py-1 rounded bg-surface-inset border border-border-default text-caption text-fg-secondary">
                    {studentData.profile.branch_code}
                  </span>
                  <span className="px-3 py-1 rounded bg-surface-inset border border-border-default text-caption text-fg-secondary">
                    {studentData.profile.batch}
                  </span>
                </div>
                
                <div className="w-full pt-6 border-t border-border-subtle">
                  <p className="text-label text-fg-tertiary mb-2">OVERALL ATTENDANCE</p>
                  <p className={`text-display-md ${getPctColor(studentData.percentage)} tabular-nums`}>
                    {studentData.percentage}%
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Heatmap & Stats Card */}
            <Card className="col-span-1 lg:col-span-2">
              <CardHeader>
                <CardTitle>Attendance Heatmap</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-[repeat(auto-fill,32px)] gap-2 mb-8">
                  {studentData.heatmapData.map((session, i) => {
                    let cellClass = "w-8 h-8 rounded-md ";
                    let title = `${session.date}: `;
                    
                    if (!session.attendance) {
                      cellClass += "bg-surface-inset";
                      title += "No Record";
                    } else if (session.attendance.present) {
                      cellClass += "bg-success-bg border border-success-border";
                      title += "Present";
                    } else {
                      cellClass += "bg-danger-bg border border-danger-border";
                      title += "Absent";
                    }

                    // highlight today
                    const isToday = session.date === new Date().toISOString().split('T')[0];
                    if (isToday) cellClass += " ring-2 ring-accent-glow ring-inset";

                    return (
                      <div key={i} className={cellClass} title={title}></div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-4 border-t border-border-subtle pt-6">
                  <div>
                    <p className="text-caption text-fg-tertiary uppercase">Attended</p>
                    <p className="text-display-sm mt-1">{studentData.attendedCount} <span className="text-h2 text-fg-secondary">/ {studentData.totalSessionsCount}</span></p>
                  </div>
                  <div>
                    <p className="text-caption text-fg-tertiary uppercase">Current Streak</p>
                    <p className="text-display-sm mt-1">{studentData.currentStreak}</p>
                  </div>
                  <div>
                    <p className="text-caption text-fg-tertiary uppercase">Longest Streak</p>
                    <p className="text-display-sm mt-1">{studentData.longestStreak}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Table */}
          <div className="bg-surface border border-border-subtle rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th className="px-6 py-4 text-caption text-fg-tertiary font-medium uppercase tracking-wider border-b border-border-subtle">Date</th>
                    <th className="px-6 py-4 text-caption text-fg-tertiary font-medium uppercase tracking-wider border-b border-border-subtle">Topic</th>
                    <th className="px-6 py-4 text-caption text-fg-tertiary font-medium uppercase tracking-wider border-b border-border-subtle">Status</th>
                    <th className="px-6 py-4 text-caption text-fg-tertiary font-medium uppercase tracking-wider border-b border-border-subtle text-right">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {studentData.history.map((s, i) => (
                    <tr key={i} className="hover:bg-surface-raised/50 transition-colors">
                      <td className="px-6 py-4 text-body font-mono text-fg-secondary">
                        {new Date(s.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })}
                      </td>
                      <td className="px-6 py-4 text-body-lg text-fg-primary">{s.topic}</td>
                      <td className="px-6 py-4">
                        {s.attendance ? (
                          s.attendance.present ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[12px] font-semibold bg-success-bg text-success border border-success-border">Present</span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[12px] font-semibold bg-danger-bg text-danger border border-danger-border">Absent</span>
                          )
                        ) : (
                          <span className="text-body-sm text-fg-tertiary">No Record</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-body text-fg-secondary text-right tabular-nums">{s.duration_hours}h</td>
                    </tr>
                  ))}
                  {studentData.history.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-6 py-12 text-center text-fg-tertiary">No sessions recorded yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
