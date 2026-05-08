import React, { useState } from 'react';
import { 
  LayoutGrid, 
  List, 
  CalendarX, 
  Plus, 
  ChevronRight, 
  Clock, 
  Users 
} from 'lucide-react';

export default function SessionsPanel({ 
  sessions, 
  loading, 
  onMark, 
  onNewSession 
}) {
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'grid'

  if (loading) {
    return (
      <div className="bg-surface border border-border-subtle rounded-xl overflow-hidden animate-pulse">
        <div className="p-6 border-b border-border-subtle h-16 bg-surface-raised"></div>
        <div className="p-6 space-y-4">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-12 bg-surface-inset rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface border border-border-subtle rounded-xl overflow-hidden shadow-sm">
      {/* Panel Header */}
      <div className="px-6 py-4 border-b border-border-subtle bg-surface-raised flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-h2 text-fg-primary">Attendance History</h2>
          <span className="text-caption text-fg-tertiary bg-surface-inset px-2 py-0.5 rounded-md border border-border-subtle">
            {sessions.length} SESSIONS
          </span>
        </div>
        
        <div className="flex items-center gap-3">
          {/* View Toggle */}
          <div className="flex items-center bg-surface-inset p-1 rounded-lg border border-border-subtle mr-2">
            <button 
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-surface-raised text-accent-glow shadow-sm' : 'text-fg-tertiary hover:text-fg-secondary'}`}
            >
              <List className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-surface-raised text-accent-glow shadow-sm' : 'text-fg-tertiary hover:text-fg-secondary'}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          <button 
            onClick={onNewSession}
            className="flex items-center gap-2 px-4 py-2 bg-accent-glow text-void rounded-lg font-semibold text-sm hover:opacity-90 transition-all shadow-lg shadow-accent-glow/10 active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            New Session
          </button>
        </div>
      </div>

      {/* Panel Body */}
      <div className="p-0">
        {sessions.length === 0 ? (
          <div className="p-20 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-surface-inset flex items-center justify-center mb-4 border border-border-subtle">
              <CalendarX className="w-8 h-8 text-fg-tertiary" />
            </div>
            <h3 className="text-h3 text-fg-primary mb-1">No sessions yet</h3>
            <p className="text-body text-fg-tertiary max-w-xs">
              Plan your first interaction with the cohort by clicking "New Session".
            </p>
          </div>
        ) : viewMode === 'list' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-inset/50">
                  <th className="px-6 py-3 text-micro font-bold text-fg-tertiary uppercase tracking-widest">Date</th>
                  <th className="px-6 py-3 text-micro font-bold text-fg-tertiary uppercase tracking-widest">Topic</th>
                  <th className="px-6 py-3 text-micro font-bold text-fg-tertiary uppercase tracking-widest">Type</th>
                  <th className="px-6 py-3 text-micro font-bold text-fg-tertiary uppercase tracking-widest text-center">Duration</th>
                  <th className="px-6 py-3 text-micro font-bold text-fg-tertiary uppercase tracking-widest text-center">Attendance</th>
                  <th className="px-6 py-3 text-micro font-bold text-fg-tertiary uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {sessions.map((session) => (
                  <tr 
                    key={session.id} 
                    className="hover:bg-surface-raised/50 cursor-pointer transition-colors group"
                    onClick={() => onMark(session)}
                  >
                    <td className="px-6 py-4 text-sm font-mono text-fg-secondary">
                      {new Date(session.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-body font-medium text-fg-primary block truncate max-w-[200px]">
                        {session.topic}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-micro px-2 py-0.5 rounded-full bg-surface-inset border border-border-subtle text-fg-tertiary uppercase font-bold tracking-tighter">
                        {session.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-caption text-fg-secondary flex items-center justify-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 opacity-50" />
                        {session.duration}h
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-caption font-mono text-fg-primary tabular-nums bg-surface-inset px-2 py-1 rounded-md border border-border-subtle inline-flex items-center gap-2">
                        <Users className="w-3 h-3 text-fg-tertiary" />
                        {session.presentCount}/{session.totalCount || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-caption font-bold text-accent-glow hover:underline underline-offset-4">
                        View / Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {sessions.map((session) => (
              <div 
                key={session.id}
                className="bg-surface-raised border border-border-default rounded-xl p-5 hover:border-accent-glow/50 transition-all cursor-pointer group"
                onClick={() => onMark(session)}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-caption font-mono text-fg-tertiary uppercase">
                    {new Date(session.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                  <span className="text-micro px-2 py-0.5 rounded-full bg-surface-inset border border-border-subtle text-fg-tertiary uppercase font-bold">
                    {session.type}
                  </span>
                </div>
                <h3 className="text-h3 text-fg-primary mb-4 line-clamp-2 group-hover:text-accent-glow transition-colors h-12">
                  {session.topic}
                </h3>
                
                {/* Progress bar */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-micro text-fg-tertiary uppercase tracking-widest font-bold">
                    <span>Attendance</span>
                    <span className="text-fg-secondary">{Math.round((session.presentCount / session.totalCount) * 100) || 0}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-surface-inset rounded-full overflow-hidden border border-border-subtle">
                    <div 
                      className="h-full bg-success transition-all duration-500" 
                      style={{ width: `${(session.presentCount / session.totalCount) * 100 || 0}%` }}
                    />
                  </div>
                </div>

                <button className="w-full py-2 rounded-lg bg-surface-inset border border-border-default text-caption font-bold text-fg-secondary group-hover:bg-accent-glow group-hover:text-void group-hover:border-accent-glow transition-all flex items-center justify-center gap-2">
                  Mark / View
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
