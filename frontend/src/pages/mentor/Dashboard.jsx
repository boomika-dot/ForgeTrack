import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { dashboardService } from '../../lib/services/dashboardService';
import { 
  Calendar, Users, Percent, Clock, Plus, ArrowRight, 
  UserX, CheckCircle, BarChart3, TrendingUp, AlertCircle 
} from 'lucide-react';

// Reusable StatCard Component
const StatCard = ({ icon: Icon, label, value, subtext, trend, to }) => {
  const CardContent = (
    <>
      <div className="flex items-start justify-between">
        <div className="p-2.5 rounded-lg bg-surface-raised border border-border-subtle text-fg-tertiary group-hover:text-accent-glow transition-colors">
          <Icon className="w-5 h-5" />
        </div>
        {trend && (
          <span className={`text-micro px-2 py-0.5 rounded-full ${trend > 0 ? 'bg-success-bg text-success' : 'bg-danger-bg text-danger'}`}>
            {trend > 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <div className="mt-4">
        <p className="text-label text-fg-tertiary uppercase tracking-wider">{label}</p>
        <div className="flex items-baseline gap-2 mt-1">
          <h3 className="text-display-sm text-fg-primary tabular-nums">{value}</h3>
          {subtext && <span className="text-caption text-fg-tertiary">{subtext}</span>}
        </div>
      </div>
    </>
  );

  const classes = "bg-surface border border-border-default rounded-xl p-6 hover:border-accent-glow/50 transition-all group block";

  if (to) {
    return (
      <Link to={to} className={classes}>
        {CardContent}
      </Link>
    );
  }

  return (
    <div className={classes}>
      {CardContent}
    </div>
  );
};

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [mentorName, setMentorName] = useState('');
  const [stats, setStats] = useState({
    totalSessions: 0,
    overallAttendance: 0,
    activeStudents: 0,
    lastSessionDate: null,
  });
  const [todaySession, setTodaySession] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState({ present: 0, total: 0, absentStudents: [] });
  const [programOverview, setProgramOverview] = useState({ highest: null, lowest: null });
  const [recentSessions, setRecentSessions] = useState([]);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const { data: userData } = await supabase.from('users').select('display_name').eq('id', session.user.id).single();
          if (userData) setMentorName(userData.display_name.split(' ')[0]);
        }

        // Fetch data using the new service
        const [overallStats, performance, recent] = await Promise.all([
          dashboardService.getOverallStats(),
          dashboardService.getProgramPerformance(),
          dashboardService.getRecentSessions()
        ]);

        setStats(overallStats);
        setProgramOverview(performance);
        setRecentSessions(recent);

        // Fetch today's specific session
        await fetchTodaySession();
      } catch (error) {
        console.error("Dashboard fetch error:", error);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  async function fetchTodaySession() {
    const today = new Date().toISOString().split('T')[0];
    const { data: session } = await supabase.from('sessions').select('*').eq('date', today).single();
    
    setTodaySession(session || null);

    if (session) {
      const { data: attendance } = await supabase
        .from('attendance')
        .select('present, students(name)')
        .eq('session_id', session.id);
      
      if (attendance) {
        const present = attendance.filter(a => a.present).length;
        const total = attendance.length;
        const absentStudents = attendance.filter(a => !a.present).map(a => a.students.name);
        setTodayAttendance({ present, total, absentStudents });
      }
    }
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-12">
        <div className="h-12 w-64 bg-surface rounded-xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => <div key={i} className="h-32 bg-surface rounded-xl"></div>)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="h-80 bg-surface rounded-2xl"></div>
          <div className="h-80 bg-surface rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-12">
      {/* Welcome Header */}
      <div className="relative">
        <h1 className="text-display-md text-fg-primary tracking-tight">Welcome Back, <span className="text-accent-glow font-bold">{mentorName}</span></h1>
        <p className="text-body-lg text-fg-secondary mt-2 max-w-2xl">
          Your cohort's performance is currently at <span className="text-fg-primary font-medium">{stats.overallAttendance}%</span> overall attendance.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={Calendar} 
          label="Total Sessions" 
          value={stats.totalSessions} 
          subtext="Completed"
          to="/history"
        />
        <StatCard 
          icon={Percent} 
          label="Overall Attendance" 
          value={`${stats.overallAttendance}%`} 
          trend={+2.5}
          to="/history"
        />
        <StatCard 
          icon={Users} 
          label="Active Students" 
          value={stats.activeStudents} 
          subtext="Enrolled"
          to="/history"
        />
        <StatCard 
          icon={Clock} 
          label="Last Session" 
          value={stats.lastSessionDate ? new Date(stats.lastSessionDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'None'} 
          subtext="Recent"
          to="/attendance"
        />
      </div>

      {/* Hero Row: Today's Focus */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Today's Session & Attendance (Spans 2 columns) */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Today's Session Card */}
          <div className="bg-surface bg-[image:var(--card-gradient)] rounded-2xl border border-border-default p-8 flex flex-col justify-between group relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-accent-glow/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-accent-glow/10 transition-colors"></div>
             
             <div>
              <div className="flex items-center gap-2 mb-6 text-fg-tertiary">
                <div className={`w-2 h-2 rounded-full ${todaySession ? 'bg-success animate-pulse' : 'bg-fg-tertiary'}`}></div>
                <span className="text-label uppercase tracking-widest font-bold">Today's Session</span>
              </div>
              
              {todaySession ? (
                <>
                  <h2 className="text-display-sm text-fg-primary leading-tight mb-4">{todaySession.topic}</h2>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-surface-raised border border-border-default text-micro text-fg-secondary uppercase font-bold">
                      {todaySession.session_type}
                    </span>
                    <span className="text-body-sm text-fg-tertiary flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {todaySession.duration_hours} Hours
                    </span>
                  </div>
                </>
              ) : (
                <div className="py-4">
                  <h2 className="text-h2 text-fg-secondary">No session scheduled</h2>
                  <p className="text-body-sm text-fg-tertiary mt-2">Plan your next interaction with the cohort.</p>
                </div>
              )}
            </div>

            <div className="mt-10">
              {todaySession ? (
                <Link to="/attendance" className="inline-flex items-center justify-center bg-fg-primary text-void rounded-xl px-6 py-3.5 font-bold text-sm tracking-tight hover:scale-[1.02] active:scale-95 transition-all w-full shadow-lg shadow-white/5">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Manage Attendance
                </Link>
              ) : (
                <Link to="/attendance" className="inline-flex items-center justify-center bg-surface-raised text-fg-primary border border-border-strong rounded-xl px-6 py-3.5 font-bold text-sm hover:bg-surface-inset hover:border-accent-glow/50 transition-all w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Create New Session
                </Link>
              )}
            </div>
          </div>

          {/* Today's Attendance Card */}
          <div className="bg-surface bg-[image:var(--card-gradient)] rounded-2xl border border-border-default p-8">
            <div className="flex items-center gap-2 mb-6 text-fg-tertiary">
              <BarChart3 className="w-4 h-4" />
              <span className="text-label uppercase tracking-widest font-bold">Live Status</span>
            </div>
            
            {todaySession ? (
              todayAttendance.total > 0 ? (
                <div className="space-y-8">
                  <div>
                    <div className="flex items-end gap-2 mb-3">
                      <span className="text-display-md text-fg-primary tabular-nums leading-none">{todayAttendance.present}</span>
                      <span className="text-h3 text-fg-tertiary tabular-nums pb-1 font-medium">/ {todayAttendance.total} Present</span>
                    </div>
                    <div className="h-2 w-full bg-surface-inset rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-accent-glow rounded-full shadow-[0_0_12px_rgba(99,102,241,0.5)] transition-all duration-1000 ease-out" 
                        style={{ width: `${(todayAttendance.present / todayAttendance.total) * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-label text-fg-tertiary mb-3 flex items-center gap-2">
                      <AlertCircle className="w-3.5 h-3.5" />
                      ABSENT STUDENTS ({todayAttendance.absentStudents.length})
                    </h3>
                    <div className="flex flex-wrap gap-2 max-h-[100px] overflow-y-auto pr-2 custom-scrollbar">
                      {todayAttendance.absentStudents.length > 0 ? (
                        todayAttendance.absentStudents.map((name, i) => (
                          <span key={i} className="inline-flex items-center px-2.5 py-1 rounded-lg text-micro bg-danger-bg text-danger border border-danger-border font-bold">
                            {name.split(' ')[0]}
                          </span>
                        ))
                      ) : (
                        <p className="text-body-sm text-success font-medium italic">100% attendance achieved! 🎉</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[180px] border-2 border-dashed border-border-subtle rounded-2xl group hover:border-accent-glow/30 transition-colors">
                  <p className="text-body-sm text-fg-tertiary mb-4">No records yet</p>
                  <Link to="/attendance" className="text-accent-glow hover:text-white transition-colors text-sm font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
                    Mark Attendance <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )
            ) : (
              <div className="flex flex-col items-center justify-center h-[180px] text-fg-tertiary">
                 <div className="w-12 h-12 rounded-full bg-surface-raised border border-border-subtle flex items-center justify-center mb-4">
                    <Clock className="w-5 h-5 opacity-20" />
                 </div>
                 <p className="text-body-sm">Requires an active session</p>
              </div>
            )}
          </div>
        </div>

        {/* Program Overview Sidebar */}
        <div className="bg-surface rounded-2xl border border-border-default p-8">
           <div className="flex items-center gap-2 mb-8 text-fg-tertiary border-b border-border-subtle pb-4">
            <TrendingUp className="w-4 h-4" />
            <span className="text-label uppercase tracking-widest font-bold">Program Overview</span>
          </div>
          
          <div className="space-y-6">
            <Link 
              to={programOverview.highest ? `/history?student=${programOverview.highest.id}` : '#'} 
              className="block p-4 rounded-xl bg-success-bg/5 border border-success-border/20 hover:border-success/50 transition-all group"
            >
              <p className="text-micro text-success font-bold uppercase tracking-widest mb-3 flex items-center gap-1.5">
                <CheckCircle className="w-3 h-3" /> Top Performer
              </p>
              {programOverview.highest ? (
                <div>
                  <p className="text-body font-bold text-fg-primary group-hover:text-success transition-colors">{programOverview.highest.name}</p>
                  <p className="text-display-sm text-fg-primary mt-1">{programOverview.highest.pct}% <span className="text-caption font-normal text-fg-tertiary">Avg. Attendance</span></p>
                </div>
              ) : (
                <p className="text-body-sm text-fg-tertiary italic">Insufficient data</p>
              )}
            </Link>

            <Link 
              to={programOverview.lowest ? `/history?student=${programOverview.lowest.id}` : '#'} 
              className="block p-4 rounded-xl bg-danger-bg/5 border border-danger-border/20 hover:border-danger/50 transition-all group"
            >
              <p className="text-micro text-danger font-bold uppercase tracking-widest mb-3 flex items-center gap-1.5">
                <AlertCircle className="w-3 h-3" /> Needs Attention
              </p>
              {programOverview.lowest ? (
                <div>
                  <p className="text-body font-bold text-fg-primary group-hover:text-danger transition-colors">{programOverview.lowest.name}</p>
                  <p className="text-display-sm text-fg-primary mt-1">{programOverview.lowest.pct}% <span className="text-caption font-normal text-fg-tertiary">Avg. Attendance</span></p>
                </div>
              ) : (
                <p className="text-body-sm text-fg-tertiary italic">Insufficient data</p>
              )}
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Sessions Row */}
      <div className="bg-surface rounded-2xl border border-border-default overflow-hidden">
        <div className="px-8 py-5 border-b border-border-default flex items-center justify-between bg-surface-raised/50">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-fg-tertiary" />
            <span className="text-label uppercase tracking-widest font-bold text-fg-secondary">Recent Sessions</span>
          </div>
          <Link to="/history" className="text-micro font-bold text-accent-glow hover:text-white uppercase tracking-wider transition-colors">View All History</Link>
        </div>
        
        <div className="divide-y divide-border-subtle">
          {recentSessions.length > 0 ? (
            recentSessions.map((session) => (
              <div key={session.id} className="px-8 py-4 flex items-center justify-between hover:bg-surface-raised/30 transition-colors group">
                <div className="flex items-center gap-6">
                  <div className="text-center min-w-[60px]">
                    <p className="text-h3 font-bold text-fg-primary leading-none">{new Date(session.date).getDate()}</p>
                    <p className="text-micro text-fg-tertiary uppercase font-bold mt-1">
                      {new Date(session.date).toLocaleDateString('en-US', { month: 'short' })}
                    </p>
                  </div>
                  <div>
                    <p className="text-body font-bold text-fg-primary group-hover:text-accent-glow transition-colors">{session.topic}</p>
                    <p className="text-caption text-fg-tertiary mt-0.5">Session ID: #{session.id}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-12">
                  <div className="text-right">
                    <p className="text-body font-bold text-fg-primary">{session.attendancePct}%</p>
                    <p className="text-micro text-fg-tertiary uppercase font-bold">Attendance</p>
                  </div>
                  <div className="hidden sm:block text-right min-w-[100px]">
                    <p className="text-body font-bold text-fg-primary">{session.totalStudents}</p>
                    <p className="text-micro text-fg-tertiary uppercase font-bold">Records</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-fg-tertiary group-hover:text-white group-hover:translate-x-1 transition-all" />
                </div>
              </div>
            ))
          ) : (
            <div className="px-8 py-12 text-center">
              <p className="text-body-sm text-fg-tertiary">No sessions recorded yet.</p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

