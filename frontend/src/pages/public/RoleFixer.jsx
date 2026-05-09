import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { ShieldCheck, Loader2, AlertCircle } from 'lucide-react';

export default function RoleFixer() {
  const [status, setStatus] = useState('loading'); // loading, success, error
  const [message, setMessage] = useState('Promoting your account to Mentor...');

  useEffect(() => {
    async function fixRole() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          setStatus('error');
          setMessage('You must be logged in to fix your role.');
          return;
        }

        const { error } = await supabase
          .from('users')
          .update({ role: 'mentor' })
          .eq('id', session.user.id);

        if (error) throw error;

        setStatus('success');
        setMessage(`Success! ${session.user.email} is now a Mentor. Please refresh the page.`);
      } catch (err) {
        console.error(err);
        setStatus('error');
        setMessage(err.message || 'Failed to update role.');
      }
    }
    fixRole();
  }, []);

  return (
    <div className="min-h-screen bg-void flex items-center justify-center p-6 text-fg-primary">
      <div className="max-w-md w-full bg-surface border border-border-default rounded-3xl p-8 text-center shadow-2xl">
        {status === 'loading' && <Loader2 className="w-12 h-12 text-accent-glow animate-spin mx-auto mb-4" />}
        {status === 'success' && <ShieldCheck className="w-12 h-12 text-success mx-auto mb-4" />}
        {status === 'error' && <AlertCircle className="w-12 h-12 text-danger mx-auto mb-4" />}
        
        <h1 className="text-h2 mb-2">Role Fixer</h1>
        <p className="text-body text-fg-secondary">{message}</p>
        
        {status === 'success' && (
          <button 
            onClick={() => window.location.href = '/dashboard'}
            className="mt-6 px-8 py-3 bg-accent-glow text-void rounded-xl font-bold hover:opacity-90 transition-all"
          >
            Go to Mentor Dashboard
          </button>
        )}
      </div>
    </div>
  );
}
