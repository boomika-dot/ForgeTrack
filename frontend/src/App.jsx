import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './lib/supabase';

// Layout & Guards
import MainLayout from './components/layout/MainLayout';
import RoleGuard from './components/RoleGuard';

// Public Pages
import Login from './pages/public/Login';
import Forbidden from './pages/public/Forbidden';
import RoleFixer from './pages/public/RoleFixer';

// Mentor Pages
import MentorDashboard from './pages/mentor/Dashboard';
import MentorAttendance from './pages/mentor/Attendance';
import MentorHistory from './pages/mentor/History';
import MentorMaterials from './pages/mentor/Materials';
import MentorUpload from './pages/mentor/Upload';

// Student Pages
import StudentAttendance from './pages/student/StudentAttendance';
import StudentUpcoming from './pages/student/StudentUpcoming';
import StudentMaterials from './pages/student/StudentMaterials';

function RootRedirect() {
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkUser() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase
          .from('users')
          .select('role')
          .eq('id', session.user.id)
          .single();
        
        setRole(data?.role || session.user.user_metadata?.role);
      }
      setLoading(false);
    }
    checkUser();
  }, []);

  if (loading) return null;
  
  if (!role) return <Navigate to="/login" replace />;
  
  if (role === 'mentor') return <Navigate to="/dashboard" replace />;
  if (role === 'student') return <Navigate to="/me/attendance" replace />;
  
  // Final fallback
  return <Navigate to="/login" replace />;
}

// Keeping the DevTokensPage for reference
function DevTokensPage() {
  return (
    <div className="p-8 max-w-2xl mx-auto space-y-12 bg-void min-h-screen text-fg-primary">
      <h1 className="text-display-lg">Design System Tokens</h1>
      <p className="text-body-lg text-fg-secondary">
        Verify that components match the cosmic aesthetic.
      </p>

      {/* Card */}
      <section>
        <h2 className="text-label text-fg-tertiary mb-4">DEFAULT CARD</h2>
        <div className="bg-surface rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.3),0_0_0_1px_rgba(255,255,255,0.06)] p-8 relative overflow-hidden group">
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.02)_0%,rgba(255,255,255,0)_50%)] pointer-events-none rounded-xl"></div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-5 h-5 rounded border border-border-default bg-surface-inset flex items-center justify-center">
              <span className="block w-2.5 h-2.5 bg-accent-glow rounded-sm"></span>
            </div>
            <span className="text-label text-fg-tertiary">TODAY'S SESSION</span>
          </div>
          <h3 className="text-h2 mb-4 text-fg-primary">Cosmic UI Components</h3>
          <p className="text-body text-fg-secondary">
            Testing the glass surface cards floating on a near-black canvas.
          </p>
        </div>
      </section>
    </div>
  );
}

function App() {
  return (
    <div className="bg-void text-fg-primary font-body antialiased selection:bg-accent-glow selection:bg-opacity-30">
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/403" element={<Forbidden />} />
          <Route path="/fix-role" element={<RoleFixer />} />
          <Route path="/dev-tokens" element={<DevTokensPage />} />
          <Route path="/" element={<RootRedirect />} />

          {/* Mentor Routes */}
          <Route element={
            <RoleGuard allowedRoles={['mentor']}>
              <MainLayout />
            </RoleGuard>
          }>
            <Route path="/dashboard" element={<MentorDashboard />} />
            <Route path="/attendance" element={<MentorAttendance />} />
            <Route path="/history" element={<MentorHistory />} />
            <Route path="/materials" element={<MentorMaterials />} />
            <Route path="/upload" element={<MentorUpload />} />
          </Route>

          {/* Student Routes */}
          <Route element={
            <RoleGuard allowedRoles={['student']}>
              <MainLayout />
            </RoleGuard>
          }>
            <Route path="/me/attendance" element={<StudentAttendance />} />
            <Route path="/me/upcoming" element={<StudentUpcoming />} />
            <Route path="/me/materials" element={<StudentMaterials />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
