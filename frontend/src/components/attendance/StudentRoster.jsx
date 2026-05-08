import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Check, 
  X, 
  Users, 
  LayoutGrid, 
  List, 
  AlertCircle,
  GraduationCap
} from 'lucide-react';

export default function StudentRoster({ 
  students, 
  attendanceMap, 
  onUpdateStatus, 
  onBulkUpdate,
  onSave
}) {
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'grid'
  const [search, setSearch] = useState('');
  const [activeBranch, setActiveBranch] = useState('All');
  const [exceptionMode, setExceptionMode] = useState(false);

  const branches = useMemo(() => {
    const unique = ['All', ...new Set(students.map(s => s.branch_code))];
    return unique.sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase()) || 
                           s.usn.toLowerCase().includes(search.toLowerCase());
      const matchesBranch = activeBranch === 'All' || s.branch_code === activeBranch;
      return matchesSearch && matchesBranch;
    });
  }, [students, search, activeBranch]);

  // Tally calculations
  const tally = useMemo(() => {
    let present = 0;
    let absent = 0;
    let unmarked = 0;
    students.forEach(s => {
      const status = attendanceMap.get(s.id);
      if (status === 'present') present++;
      else if (status === 'absent') absent++;
      else unmarked++;
    });
    return { present, absent, unmarked, total: students.length };
  }, [students, attendanceMap]);

  // Handle Exception Mode
  const toggleExceptionMode = (val) => {
    if (val) {
      onBulkUpdate('present');
    } else {
      if (window.confirm('Clear all marks?')) {
        onBulkUpdate(null);
      } else {
        return;
      }
    }
    setExceptionMode(val);
  };

  // 3-state toggle: null -> present -> absent -> present...
  const handleToggle = (studentId) => {
    const current = attendanceMap.get(studentId);
    let next;
    if (current === null) next = 'present';
    else if (current === 'present') next = 'absent';
    else next = 'present';
    onUpdateStatus(studentId, next);
  };

  // Keyboard support for search quick-jump
  useEffect(() => {
    if (filteredStudents.length === 1 && search.length > 0) {
      const timer = setTimeout(() => {
        const btn = document.getElementById(`toggle-${filteredStudents[0].id}`);
        if (btn) btn.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [filteredStudents, search]);

  return (
    <div className="flex flex-col h-full max-h-[85vh] bg-surface rounded-2xl border border-border-default overflow-hidden shadow-2xl">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-surface p-6 pb-4 border-b border-border-subtle space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-h3 text-fg-primary">Student Roster</h3>
            <span className={`px-2 py-0.5 rounded-full text-micro font-bold border ${tally.unmarked === 0 ? 'bg-success-bg text-success border-success-border' : 'bg-warning-bg text-warning border-warning-border'}`}>
              {tally.total - tally.unmarked} / {tally.total} MARKED
            </span>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Exception Mode Toggle */}
            <label className="flex items-center gap-3 cursor-pointer group">
              <span className="text-caption text-fg-tertiary group-hover:text-fg-secondary transition-colors">Exception Mode</span>
              <div className="relative">
                <input 
                  type="checkbox" 
                  className="sr-only" 
                  checked={exceptionMode}
                  onChange={(e) => toggleExceptionMode(e.target.checked)}
                />
                <div className={`w-10 h-5 rounded-full transition-colors ${exceptionMode ? 'bg-accent-glow' : 'bg-surface-inset border border-border-subtle'}`}></div>
                <div className={`absolute top-1 left-1 w-3 h-3 bg-void rounded-full transition-transform ${exceptionMode ? 'translate-x-5' : ''}`}></div>
              </div>
            </label>

            <div className="flex items-center bg-surface-inset p-1 rounded-lg border border-border-subtle">
              <button 
                onClick={() => setViewMode('list')}
                className={`p-1 rounded ${viewMode === 'list' ? 'bg-surface-raised text-accent-glow shadow-sm' : 'text-fg-tertiary'}`}
              >
                <List className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setViewMode('grid')}
                className={`p-1 rounded ${viewMode === 'grid' ? 'bg-surface-raised text-accent-glow shadow-sm' : 'text-fg-tertiary'}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {branches.map(branch => (
              <button
                key={branch}
                onClick={() => setActiveBranch(branch)}
                className={`px-4 py-1.5 rounded-full text-caption font-bold transition-all ${activeBranch === branch ? 'bg-accent-glow text-void' : 'bg-surface-inset text-fg-tertiary hover:bg-surface-raised border border-border-subtle'}`}
              >
                {branch} {branch === 'All' ? `(${students.length})` : ''}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-fg-tertiary" />
              <input 
                type="text"
                placeholder="Search name or USN..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-surface-inset border border-border-default rounded-xl pl-10 pr-4 py-2.5 text-sm text-fg-primary focus:border-accent-glow focus:shadow-[var(--shadow-focus)] outline-none"
              />
              {filteredStudents.length === 1 && search.length > 0 && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-micro text-accent-glow font-bold uppercase">1 result</span>
              )}
            </div>
            <button 
              onClick={() => onBulkUpdate('present')}
              className="px-4 py-2.5 text-caption font-bold text-success hover:bg-success-bg rounded-xl transition-colors border border-transparent hover:border-success-border"
            >
              All Present
            </button>
            <button 
              onClick={() => onBulkUpdate('absent')}
              className="px-4 py-2.5 text-caption font-bold text-danger hover:bg-danger-bg rounded-xl transition-colors border border-transparent hover:border-danger-border"
            >
              All Absent
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-0">
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-body text-fg-tertiary">No students found matching your criteria.</p>
          </div>
        ) : viewMode === 'list' ? (
          <div className="divide-y divide-border-subtle">
            {filteredStudents.map(student => {
              const status = attendanceMap.get(student.id);
              return (
                <div 
                  key={student.id}
                  className={`flex items-center px-6 py-2 h-[64px] transition-all relative ${status === 'present' ? 'bg-success/5 border-l-[3px] border-l-success' : status === 'absent' ? 'bg-danger/5 border-l-[3px] border-l-danger' : 'hover:bg-surface-raised/50 border-l-[3px] border-l-transparent'}`}
                >
                  <button
                    id={`toggle-${student.id}`}
                    onClick={() => handleToggle(student.id)}
                    aria-label={`Mark ${student.name} as ${status === 'present' ? 'absent' : 'present'}`}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all active:scale-90 mr-4 ${status === 'present' ? 'bg-success text-void' : status === 'absent' ? 'bg-danger text-void' : 'bg-surface-inset border border-border-default text-fg-tertiary'}`}
                  >
                    {status === 'present' ? <Check className="w-6 h-6 stroke-[3]" /> : status === 'absent' ? <X className="w-6 h-6 stroke-[3]" /> : <div className="w-4 h-4 rounded-sm border-2 border-border-default opacity-50" />}
                  </button>
                  
                  <div className="flex-1 flex flex-col justify-center overflow-hidden">
                    <span className="text-body font-bold text-fg-primary truncate">{student.name}</span>
                    <span className="text-micro font-mono text-fg-tertiary tracking-wider">{student.usn}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-micro font-bold text-fg-tertiary bg-surface-inset px-2 py-0.5 rounded border border-border-subtle uppercase">
                      {student.branch_code}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStudents.map(student => {
              const status = attendanceMap.get(student.id);
              const initials = student.name.split(' ').map(n => n[0]).join('').slice(0, 2);
              
              return (
                <div 
                  key={student.id}
                  className={`bg-surface-raised border rounded-2xl p-4 transition-all flex flex-col gap-4 ${status === 'present' ? 'border-success' : status === 'absent' ? 'border-danger' : 'border-border-default'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${status === 'present' ? 'bg-success text-void' : status === 'absent' ? 'bg-danger text-void' : 'bg-surface-inset text-fg-secondary'}`}>
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-body-sm font-bold text-fg-primary truncate">{student.name}</p>
                      <p className="text-micro font-mono text-fg-tertiary">{student.usn}</p>
                    </div>
                    <span className="text-micro font-bold text-fg-tertiary bg-surface-inset px-1.5 py-0.5 rounded border border-border-subtle">
                      {student.branch_code}
                    </span>
                  </div>

                  <button
                    onClick={() => handleToggle(student.id)}
                    className={`w-full py-2 rounded-xl text-caption font-bold transition-all active:scale-95 flex items-center justify-center gap-2 ${status === 'present' ? 'bg-success text-void' : status === 'absent' ? 'bg-danger text-void' : 'bg-surface-inset border border-border-default text-fg-tertiary'}`}
                  >
                    {status === 'present' ? (
                      <><Check className="w-4 h-4" /> Present</>
                    ) : status === 'absent' ? (
                      <><X className="w-4 h-4" /> Absent</>
                    ) : (
                      'Mark'
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Footer */}
      <div className="sticky bottom-0 bg-surface p-6 pt-4 border-t border-border-subtle flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3 text-caption text-fg-secondary font-medium">
            <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-success"></div> {tally.present} PRESENT</span>
            <span>•</span>
            <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-danger"></div> {tally.absent} ABSENT</span>
            {tally.unmarked > 0 && (
              <>
                <span>•</span>
                <span className="flex items-center gap-1.5 text-warning font-bold"><AlertCircle className="w-3 h-3" /> {tally.unmarked} UNMARKED</span>
              </>
            )}
          </div>
        </div>
        
        <button 
          onClick={onSave}
          disabled={tally.present + tally.absent === 0}
          className="px-8 py-3 bg-accent-glow text-void rounded-xl font-bold shadow-lg shadow-accent-glow/20 hover:opacity-90 disabled:opacity-50 disabled:pointer-events-none transition-all active:scale-95"
        >
          Review & Save
        </button>
      </div>
    </div>
  );
}
