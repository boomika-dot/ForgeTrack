import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle, Info } from 'lucide-react';

export default function SaveConfirmDialog({ 
  session, 
  tally, 
  onClose, 
  onConfirm,
  isUpdate,
  saving
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-void/90 backdrop-blur-md transition-opacity animate-in fade-in duration-300" 
        onClick={onClose}
      />
      
      {/* Dialog Box */}
      <div className="relative bg-surface-raised border border-border-default rounded-3xl w-full max-w-md p-8 shadow-[var(--shadow-raised)] animate-in zoom-in-95 duration-200">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-accent-glow/10 flex items-center justify-center border border-accent-glow/20 mb-4 shadow-inner">
            <CheckCircle2 className="w-8 h-8 text-accent-glow" />
          </div>
          <h2 className="text-h2 text-fg-primary">Confirm Attendance</h2>
          <p className="text-body-sm text-fg-tertiary mt-1 font-mono uppercase tracking-widest">
            {session.topic} • {new Date(session.date).toLocaleDateString()}
          </p>
        </div>

        <div className="space-y-6">
          {/* Tally Chips */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-success/10 border border-success/20 p-3 rounded-2xl text-center">
              <p className="text-display-xs text-success leading-none mb-1">{tally.present}</p>
              <p className="text-micro font-bold text-success uppercase">Present</p>
            </div>
            <div className="bg-danger/10 border border-danger/20 p-3 rounded-2xl text-center">
              <p className="text-display-xs text-danger leading-none mb-1">{tally.absent}</p>
              <p className="text-micro font-bold text-danger uppercase">Absent</p>
            </div>
            <div className={`p-3 rounded-2xl text-center border transition-colors ${tally.unmarked > 0 ? 'bg-warning/10 border-warning/20' : 'bg-surface-inset border-border-subtle'}`}>
              <p className={`text-display-xs leading-none mb-1 ${tally.unmarked > 0 ? 'text-warning' : 'text-fg-tertiary'}`}>{tally.unmarked}</p>
              <p className={`text-micro font-bold uppercase ${tally.unmarked > 0 ? 'text-warning' : 'text-fg-tertiary'}`}>Unmarked</p>
            </div>
          </div>

          {/* Warnings */}
          <div className="space-y-3">
            {tally.unmarked > 0 && (
              <div className="flex items-start gap-3 p-4 bg-warning-bg border border-warning-border rounded-xl text-warning">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <p className="text-caption font-medium">
                  {tally.unmarked} students are not marked. They will be saved as <strong>unmarked</strong> and will not count towards attendance statistics.
                </p>
              </div>
            )}

            {isUpdate && (
              <div className="flex items-start gap-3 p-4 bg-surface-inset border border-border-strong rounded-xl text-fg-secondary">
                <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <p className="text-caption font-medium">
                  This session already has attendance data. Saving will <strong>overwrite</strong> the previous records.
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3 pt-4">
            <button 
              onClick={onConfirm}
              disabled={saving}
              className="w-full py-4 bg-accent-glow text-void rounded-2xl font-bold text-sm tracking-tight shadow-xl shadow-accent-glow/20 hover:opacity-90 active:scale-[0.98] transition-all"
            >
              {saving ? 'Saving Records...' : 'Save Attendance'}
            </button>
            <button 
              onClick={onClose}
              disabled={saving}
              className="w-full py-4 bg-surface-inset text-fg-secondary rounded-2xl font-bold text-sm hover:text-fg-primary transition-all"
            >
              Back to Roster
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
