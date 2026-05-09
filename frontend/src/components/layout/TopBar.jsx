import React, { useEffect, useState } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { Search, Bell, ChevronDown, User, Settings, LogOut, Calendar, GraduationCap, CheckSquare, Upload } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { dashboardService } from '../../lib/services/dashboardService';

export default function TopBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState({ students: [], sessions: [] });
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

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
          // Fallback to metadata
          setUser({
            role: session.user.user_metadata?.role,
            display_name: session.user.user_metadata?.display_name || session.user.email,
            email: session.user.email
          });
        }
      }
    }
    loadUser();
  }, []);

  // Debounced search logic
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        setIsSearching(true);
        const results = await dashboardService.globalSearch(searchQuery);
        setSearchResults(results);
        setShowSearchResults(true);
        setIsSearching(false);
      } else {
        setShowSearchResults(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const getBreadcrumbs = () => {
    const path = location.pathname;
    if (path.includes('/dashboard')) return 'Overview / Dashboard';
    if (path.includes('/attendance')) return 'Activity / Mark Attendance';
    if (path.includes('/history')) return 'Activity / Student History';
    if (path.includes('/materials')) return 'Activity / Materials';
    if (path.includes('/upload')) return 'Data / Upload CSV';
    if (path.includes('/me/attendance')) return 'Overview / My Attendance';
    if (path.includes('/me/upcoming')) return 'Overview / Upcoming';
    if (path.includes('/me/materials')) return 'Overview / Materials';
    return 'Overview';
  };

  const displayName = user?.display_name || 'User';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <header className="h-[72px] px-8 flex items-center justify-between z-[100] relative border-b border-border-subtle bg-canvas/80 backdrop-blur-md">
      {/* Breadcrumbs */}
      <div className="flex-1">
        <h2 className="text-body-sm text-fg-tertiary font-medium tracking-wide uppercase">
          {getBreadcrumbs()}
        </h2>
      </div>

      {/* Right side controls */}
      <div className="flex items-center gap-6">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-fg-tertiary" />
          <input 
            type="text" 
            placeholder="Search students, sessions..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => searchQuery.length >= 2 && setShowSearchResults(true)}
            className="bg-surface-inset border border-border-default rounded-md pl-9 pr-4 py-2 text-sm text-fg-primary focus:border-accent-glow focus:shadow-[var(--shadow-focus)] outline-none w-64 placeholder:text-fg-tertiary transition-all focus:w-80"
          />

          {/* Search Results Dropdown */}
          {showSearchResults && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowSearchResults(false)}></div>
              <div className="absolute top-full right-0 md:left-0 mt-2 w-80 bg-surface-raised border border-border-strong rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-[110] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 border-accent-glow/20">
                <div className="p-2 space-y-1">
                  {/* Quick Actions (Show when query is empty but focused) */}
                  {!searchQuery && (
                    <div className="mb-2">
                      <p className="px-3 py-1 text-micro font-bold text-fg-tertiary uppercase tracking-widest">Quick Actions</p>
                      <button 
                        onClick={() => { navigate('/attendance'); setShowSearchResults(false); }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-surface text-left transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-full bg-accent-glow/10 border border-accent-glow/20 flex items-center justify-center text-accent-glow group-hover:scale-110 transition-transform">
                          <CheckSquare className="w-4 h-4" />
                        </div>
                        <p className="text-sm font-medium text-fg-primary">Mark Attendance</p>
                      </button>
                      <button 
                        onClick={() => { navigate('/upload'); setShowSearchResults(false); }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-surface text-left transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-full bg-success/10 border border-success/20 flex items-center justify-center text-success group-hover:scale-110 transition-transform">
                          <Upload className="w-4 h-4" />
                        </div>
                        <p className="text-sm font-medium text-fg-primary">Import CSV Data</p>
                      </button>
                    </div>
                  )}

                  {searchQuery && searchResults.students.length > 0 && (
                    <div className="mb-2">
                      <p className="px-3 py-1 text-micro font-bold text-fg-tertiary uppercase tracking-widest">Students</p>
                      {searchResults.students.map(student => (
                        <button 
                          key={student.id}
                          onClick={() => {
                            navigate(`/history?student=${student.id}`);
                            setShowSearchResults(false);
                            setSearchQuery('');
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-surface text-left transition-colors group"
                        >
                          <div className="w-8 h-8 rounded-full bg-accent-glow/10 border border-accent-glow/20 flex items-center justify-center text-accent-glow group-hover:bg-accent-glow group-hover:text-void transition-colors">
                            <GraduationCap className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-fg-primary">{student.name}</p>
                            <p className="text-micro text-fg-tertiary">{student.usn}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchQuery && searchResults.sessions.length > 0 && (
                    <div>
                      <p className="px-3 py-1 text-micro font-bold text-fg-tertiary uppercase tracking-widest">Sessions</p>
                      {searchResults.sessions.map(session => (
                        <button 
                          key={session.id}
                          onClick={() => {
                            // Sessions could link to a detailed session view if we had one, 
                            // but for now history filter by date or just dashboard is fine.
                            // Let's assume we want to view attendance for that session.
                            navigate(`/attendance?date=${session.date}`);
                            setShowSearchResults(false);
                            setSearchQuery('');
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-surface text-left transition-colors group"
                        >
                          <div className="w-8 h-8 rounded-full bg-success/10 border border-success/20 flex items-center justify-center text-success group-hover:bg-success group-hover:text-void transition-colors">
                            <Calendar className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-fg-primary">{session.topic}</p>
                            <p className="text-micro text-fg-tertiary">{new Date(session.date).toLocaleDateString('en-GB')}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchQuery && searchResults.students.length === 0 && searchResults.sessions.length === 0 && !isSearching && (
                    <div className="px-4 py-8 text-center">
                      <div className="w-12 h-12 bg-surface-inset rounded-full flex items-center justify-center mx-auto mb-3">
                         <Search className="w-6 h-6 text-fg-tertiary" />
                      </div>
                      <p className="text-sm text-fg-tertiary">No results found for <span className="text-fg-primary font-bold">"{searchQuery}"</span></p>
                    </div>
                  )}

                  {isSearching && (
                    <div className="px-4 py-8 text-center">
                       <div className="w-6 h-6 border-2 border-accent-glow border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                       <p className="text-sm text-fg-tertiary">Searching...</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Notifications */}
        <button className="relative text-fg-secondary hover:text-fg-primary transition-colors p-2 rounded-lg hover:bg-surface-raised">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-accent-glow rounded-full border-[1.5px] border-canvas"></span>
        </button>

        {/* User Profile Dropdown */}
        <div className="relative border-l border-border-default pl-6">
          <button 
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-3 group focus:outline-none"
          >
            <div className="text-right hidden sm:block">
              <p className="text-body-sm font-medium text-fg-primary group-hover:text-accent-glow transition-colors">{displayName}</p>
              <p className="text-caption text-fg-secondary capitalize">{user?.role || 'Student'}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-surface-raised border border-border-strong flex items-center justify-center text-sm font-medium text-fg-primary group-hover:border-accent-glow transition-all">
              {initial}
            </div>
            <ChevronDown className={`w-4 h-4 text-fg-tertiary transition-transform duration-200 ${showProfileMenu ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown Menu */}
          {showProfileMenu && (
            <>
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowProfileMenu(false)}
              ></div>
              <div className="absolute right-0 mt-3 w-56 bg-surface-raised border border-border-strong rounded-xl shadow-2xl z-[110] py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-4 py-3 border-b border-border-default mb-2">
                  <p className="text-sm font-medium text-fg-primary">{displayName}</p>
                  <p className="text-xs text-fg-tertiary truncate">{user?.email}</p>
                </div>
                
                <Link 
                  to="/history" 
                  onClick={() => setShowProfileMenu(false)}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-fg-secondary hover:text-fg-primary hover:bg-surface transition-colors"
                >
                  <User className="w-4 h-4" />
                  View History
                </Link>
                <Link 
                  to="/upload" 
                  onClick={() => setShowProfileMenu(false)}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-fg-secondary hover:text-fg-primary hover:bg-surface transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  Data Management
                </Link>
                
                <div className="h-px bg-border-default my-2"></div>
                
                <button 
                  onClick={async () => {
                    await supabase.auth.signOut();
                    navigate('/login');
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-danger hover:bg-danger-bg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
