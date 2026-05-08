import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function CreateSessionDialog({ onClose, onCreated }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    topic: '',
    type: 'Core',
    duration: 120,
    notes: ''
  });

  const today = new Date().toISOString().split('T')[0];

  // Handle Escape key to close
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleSubmit = async () => {
    if (!formData.topic || !formData.date) return;
    
    setLoading(true);
    try {
      const { error } = await supabase
        .from('sessions')
        .insert([{
          date: formData.date,
          topic: formData.topic,
          session_type: formData.type,
          duration_hours: formData.duration / 60,
          notes: formData.notes,
          month_number: new Date(formData.date).getMonth() + 1
        }]);

      if (error) throw error;

      onCreated();
      onClose();
    } catch (err) {
      console.error('Error creating session:', err);
      alert('Failed to create session: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-void/80 backdrop-blur-sm transition-opacity animate-in fade-in duration-300" 
        onClick={onClose}
      />
      
      {/* Dialog Box */}
      <div className="relative bg-surface-raised border border-border-default rounded-2xl w-full max-w-md p-8 shadow-[var(--shadow-raised)] animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-h2 text-fg-primary">New Session</h2>
          <button 
            onClick={onClose}
            className="p-2 -mr-2 rounded-full hover:bg-surface-inset text-fg-tertiary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Date */}
          <div className="space-y-2">
            <label className="text-micro font-bold text-fg-tertiary uppercase tracking-widest">Date</label>
            <input 
              type="date" 
              max={today}
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
              className="w-full bg-surface-inset border border-border-default rounded-lg px-4 py-3 text-fg-primary focus:border-accent-glow focus:shadow-[var(--shadow-focus)] outline-none font-mono"
            />
          </div>

          {/* Topic */}
          <div className="space-y-2">
            <label className="text-micro font-bold text-fg-tertiary uppercase tracking-widest">Topic</label>
            <input 
              type="text" 
              placeholder="e.g. ReAct Agent Pattern"
              value={formData.topic}
              onChange={e => setFormData({ ...formData, topic: e.target.value })}
              className="w-full bg-surface-inset border border-border-default rounded-lg px-4 py-3 text-fg-primary focus:border-accent-glow focus:shadow-[var(--shadow-focus)] outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Session Type */}
            <div className="space-y-2">
              <label className="text-micro font-bold text-fg-tertiary uppercase tracking-widest">Type</label>
              <select 
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value })}
                className="w-full bg-surface-inset border border-border-default rounded-lg px-4 py-3 text-fg-primary focus:border-accent-glow outline-none appearance-none"
              >
                <option value="Core">Core</option>
                <option value="Advanced">Advanced</option>
                <option value="Workshop">Workshop</option>
                <option value="Security">Security</option>
              </select>
            </div>

            {/* Duration */}
            <div className="space-y-2">
              <label className="text-micro font-bold text-fg-tertiary uppercase tracking-widest">Duration (min)</label>
              <input 
                type="number" 
                min="30" 
                max="300" 
                step="30"
                value={formData.duration}
                onChange={e => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                className="w-full bg-surface-inset border border-border-default rounded-lg px-4 py-3 text-fg-primary focus:border-accent-glow outline-none"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <label className="text-micro font-bold text-fg-tertiary uppercase tracking-widest">Notes (Optional)</label>
            <textarea 
              rows="3"
              placeholder="Key concepts, prerequisites..."
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full bg-surface-inset border border-border-default rounded-lg px-4 py-3 text-fg-primary focus:border-accent-glow outline-none resize-none"
            />
          </div>

          {/* Action Buttons (Fix 2 Pattern) */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-border-subtle mt-4">
            <button 
              type="button" 
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl border border-border-default text-fg-secondary font-semibold hover:bg-surface-inset transition-all active:scale-95"
            >
              Cancel
            </button>
            <button 
              type="button" 
              onClick={handleSubmit}
              disabled={loading || !formData.topic || formData.date > today}
              className="px-6 py-2.5 bg-accent-glow text-void rounded-xl font-bold shadow-lg shadow-accent-glow/20 hover:opacity-90 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? 'Creating...' : 'Create Session'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
