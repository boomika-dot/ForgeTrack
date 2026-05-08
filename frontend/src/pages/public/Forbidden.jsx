import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function Forbidden() {
  const [role, setRole] = useState(null);

  useEffect(() => {
    async function getRole() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase
          .from('users')
          .select('role')
          .eq('id', session.user.id)
          .single();
        setRole(data?.role);
      }
    }
    getRole();
  }, []);

  const returnPath = role === 'mentor' ? '/dashboard' : '/me/attendance';

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-void text-fg-primary p-4 app-main">
      <div className="bg-surface border border-border-default rounded-2xl p-8 max-w-md w-full text-center shadow-[var(--shadow-raised)]">
        <div className="w-16 h-16 bg-danger-bg rounded-full flex items-center justify-center mx-auto mb-6 border border-danger-border">
          <ShieldAlert className="w-8 h-8 text-danger" />
        </div>
        <h1 className="text-h2 mb-3">Access Denied</h1>
        <p className="text-body text-fg-secondary mb-8">
          You don't have permission to view this page. If you believe this is an error, please contact an administrator.
        </p>
        <Link 
          to={returnPath}
          className="inline-flex items-center justify-center w-full bg-fg-primary text-void font-medium h-11 rounded-md hover:bg-[#E5E5E7] transition-colors"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
