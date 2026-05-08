import React from 'react';
import { X, Calendar, Clock } from 'lucide-react';
import StudentRoster from './StudentRoster';

export default function QuickMarkPanel({ 
  session, 
  isOpen, 
  onClose, 
  onSaved,
  students,
  attendanceMap,
  loading,
  updateStatus,
  bulkUpdate,
  fetchAttendanceData
}) {
  // Fetch data when session opens
  React.useEffect(() => {
    if (isOpen && session?.id) {
      fetchAttendanceData();
    }
  }, [isOpen, session?.id, fetchAttendanceData]);

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 z-50 flex justify-end transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-void/60 backdrop-blur-sm" 
        onClick={onClose}
      />
      
      {/* Panel */}
      <div 
        className={`relative w-full md:w-[600px] lg:w-[800px] bg-canvas h-full shadow-2xl flex flex-col transition-transform duration-220 ease-out transform ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Panel Header */}
        <div className="p-6 bg-surface-raised border-b border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={onClose}
              className="p-2 rounded-full hover:bg-surface text-fg-tertiary transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-h2 text-fg-primary line-clamp-1">{session?.topic}</h2>
              <div className="flex items-center gap-3 mt-1 text-caption text-fg-tertiary uppercase font-bold tracking-tighter">
                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(session?.date).toLocaleDateString()}</span>
                <span>•</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {session?.duration}h</span>
              </div>
            </div>
          </div>
        </div>

        {/* Panel Content */}
        <div className="flex-1 overflow-hidden p-6">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-40 bg-surface rounded-2xl"></div>
              <div className="h-96 bg-surface rounded-2xl"></div>
            </div>
          ) : (
            <StudentRoster 
              students={students}
              attendanceMap={attendanceMap}
              onUpdateStatus={updateStatus}
              onBulkUpdate={bulkUpdate}
              onSave={onSaved}
            />
          )}
        </div>
      </div>
    </div>
  );
}
