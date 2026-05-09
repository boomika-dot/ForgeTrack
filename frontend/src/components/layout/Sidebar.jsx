import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { 
  Hexagon, 
  ChevronLeft, 
  LayoutDashboard, 
  CheckSquare, 
  Users, 
  BookOpen, 
  Upload, 
  Settings, 
  LogOut,
  UserCheck,
  Calendar
} from 'lucide-react';

export default function Sidebar() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function loadUser() {
      const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const { data } = await supabase
            .from('users')
            .select('*')
            .eq('id', session.user.id)
            .single();
          
          if (data) {
            setUser(data);
          } else {
            // Fallback to metadata if DB record is missing
            setUser({
              role: session.user.user_metadata?.role,
              display_name: session.user.user_metadata?.display_name || session.user.email,
              email: session.user.email
            });
          }
        }
      setLoading(false);
    }
    loadUser();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const role = user?.role || 'student';
  const displayName = user?.display_name || 'User';

  const mentorNav = [
    { label: 'Overview', items: [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard }
    ]},
    { label: 'Activity', items: [
      { name: 'Mark Attendance', path: '/attendance', icon: CheckSquare },
      { name: 'Student History', path: '/history', icon: Users },
      { name: 'Materials', path: '/materials', icon: BookOpen }
    ]},
    { label: 'Data', items: [
      { name: 'Upload CSV', path: '/upload', icon: Upload }
    ]}
  ];

  const studentNav = [
    { label: 'Overview', items: [
      { name: 'My Attendance', path: '/me/attendance', icon: UserCheck },
      { name: 'Upcoming', path: '/me/upcoming', icon: Calendar },
      { name: 'Materials', path: '/me/materials', icon: BookOpen }
    ]}
  ];

  const navSections = role === 'mentor' ? mentorNav : studentNav;

  return (
    <aside className="w-[260px] flex-shrink-0 border-r border-border-subtle bg-canvas flex flex-col h-screen sticky top-0">
      {/* Header */}
      <div className="h-[72px] px-6 flex items-center justify-between border-b border-border-subtle">
        <div className="flex items-center gap-3 text-fg-primary">
          <Hexagon className="w-6 h-6 text-accent-glow" />
          <span className="font-display font-bold text-lg tracking-tight">ForgeTrack</span>
        </div>
        <button className="text-fg-tertiary hover:text-fg-primary transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      {/* Welcome Block */}
      <div className="p-6 border-b border-border-subtle">
        <p className="text-body-sm text-fg-secondary">Welcome Back,</p>
        <p className="text-body font-medium text-fg-primary mt-1 truncate">{displayName}</p>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-8">
        {loading ? (
          <div className="space-y-6">
            <div className="h-4 w-20 bg-surface-raised rounded animate-pulse mb-4 mx-2"></div>
            {[1,2,3].map(i => (
              <div key={i} className="h-11 bg-surface-raised rounded-lg animate-pulse mx-2"></div>
            ))}
          </div>
        ) : (
          navSections.map((section, idx) => (
            <div key={idx}>
            <h3 className="text-label text-fg-tertiary mb-3 px-2">{section.label}</h3>
            <div className="space-y-1">
              {section.items.map((item, itemIdx) => (
                <NavLink
                  key={itemIdx}
                  to={item.path}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-3 h-11 rounded-lg text-body transition-colors relative
                    ${isActive 
                      ? 'bg-surface-raised text-fg-primary' 
                      : 'text-fg-secondary hover:bg-surface hover:text-fg-primary'}
                  `}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-accent-glow rounded-r-full shadow-[0_0_8px_rgba(99,102,241,0.6)]"></div>
                      )}
                      <item.icon className="w-5 h-5 stroke-[1.75px]" />
                      {item.name}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
            </div>
          ))
        )}

        {/* Account Section */}
        <div>
          <h3 className="text-label text-fg-tertiary mb-3 px-2">ACCOUNT</h3>
          <div className="space-y-1">
            <button className="w-full flex items-center gap-3 px-3 h-11 rounded-lg text-body text-fg-secondary hover:bg-surface hover:text-fg-primary transition-colors">
              <Settings className="w-5 h-5 stroke-[1.75px]" />
              Settings
            </button>
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 h-11 rounded-lg text-body text-fg-secondary hover:bg-surface hover:text-danger transition-colors"
            >
              <LogOut className="w-5 h-5 stroke-[1.75px]" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
