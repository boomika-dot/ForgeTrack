import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export default function RoleGuard({ children, allowedRoles }) {
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const location = useLocation();

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session && mounted) {
          setIsAuthenticated(true);
          
          // Strategy: Use metadata as primary fast-path, then verify with DB
          const metaRole = session.user.user_metadata?.role;
          if (metaRole) setUserRole(metaRole);

          const { data: userData, error } = await supabase
            .from('users')
            .select('role')
            .eq('id', session.user.id)
            .single();

          if (!error && userData && mounted) {
            setUserRole(userData.role);
          }
        } else if (mounted) {
          setIsAuthenticated(false);
        }
      } catch (err) {
        console.error("RoleGuard session check error:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    checkSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (session) {
        setIsAuthenticated(true);
        const metaRole = session.user.user_metadata?.role;
        setUserRole(metaRole); // Instant update from metadata

        // Background verification
        const { data: userData } = await supabase
          .from('users')
          .select('role')
          .eq('id', session.user.id)
          .single();
        if (userData) setUserRole(userData.role);
      } else {
        setIsAuthenticated(false);
        setUserRole(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-fg-secondary text-sm">Loading session...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to="/403" replace />;
  }

  return children;
}
