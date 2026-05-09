import React, { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import SessionsPanel from '../../components/attendance/SessionsPanel';
import QuickMarkPanel from '../../components/attendance/QuickMarkPanel';
import CreateSessionDialog from '../../components/attendance/CreateSessionDialog';
import SaveConfirmDialog from '../../components/attendance/SaveConfirmDialog';
import { useSessions } from '../../hooks/useSessions';
import { useAttendance } from '../../hooks/useAttendance';
import { CheckCircle2, Info } from 'lucide-react';

export default function Attendance() {
  const [searchParams] = useSearchParams();
  const { sessions, loading, refetchSessions } = useSessions();
  const [selectedSession, setSelectedSession] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const [toast, setToast] = useState(null);

  // Auto-select session if date param exists
  useEffect(() => {
    const dateParam = searchParams.get('date');
    if (dateParam && sessions.length > 0) {
      const session = sessions.find(s => s.date === dateParam);
      if (session) {
        setSelectedSession(session);
      }
    }
  }, [searchParams, sessions]);

  const handleMark = (session) => {
    setSelectedSession(session);
  };

  // Use attendance hook for the confirmation dialog summary
  const { 
    attendanceMap, 
    saveAttendance, 
    saving, 
    students,
    loading: attendanceLoading,
    updateStatus,
    bulkUpdate,
    fetchAttendanceData
  } = useAttendance(selectedSession?.id);

  const handleClosePanel = () => {
    setSelectedSession(null);
  };

  const showSuccessToast = (message) => {
    setToast({ title: "Success", desc: message, type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveConfirm = async () => {
    const result = await saveAttendance();
    if (result.success) {
      setShowSaveConfirm(false);
      setSelectedSession(null);
      refetchSessions();
      showSuccessToast(`Attendance saved — ${result.count} records updated.`);
    } else {
      alert('Error saving attendance: ' + result.error);
    }
  };

  // Tally for confirmation dialog
  const getTally = () => {
    let present = 0;
    let absent = 0;
    let unmarked = 0;
    students.forEach(s => {
      const status = attendanceMap.get(s.id);
      if (status === 'present') present++;
      else if (status === 'absent') absent++;
      else unmarked++;
    });
    return { present, absent, unmarked };
  };

  return (
    <div className="space-y-8 relative pb-12">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-8 right-8 w-[400px] bg-surface-raised border border-border-default rounded-2xl p-5 shadow-2xl z-[100] animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex gap-4">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${toast.type === 'success' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
              {toast.type === 'success' ? <CheckCircle2 className="w-6 h-6" /> : <Info className="w-6 h-6" />}
            </div>
            <div>
              <p className="text-body font-bold text-fg-primary">{toast.title}</p>
              <p className="text-body-sm text-fg-secondary mt-0.5">{toast.desc}</p>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-display-md text-fg-primary tracking-tight">Manage Attendance</h1>
        <p className="text-body-lg text-fg-secondary mt-2">
          Create sessions and record attendance for your cohort.
        </p>
      </div>

      {/* Zone A: Sessions Panel */}
      <SessionsPanel 
        sessions={sessions}
        loading={loading}
        onMark={handleMark}
        onNewSession={() => setShowCreate(true)}
      />

      {/* Zone B: Quick-Mark Panel */}
      <QuickMarkPanel 
        session={selectedSession}
        isOpen={!!selectedSession}
        onClose={handleClosePanel}
        onSaved={() => setShowSaveConfirm(true)}
        students={students}
        attendanceMap={attendanceMap}
        loading={attendanceLoading}
        updateStatus={updateStatus}
        bulkUpdate={bulkUpdate}
        fetchAttendanceData={fetchAttendanceData}
      />

      {/* Dialogs */}
      {showCreate && (
        <CreateSessionDialog 
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            refetchSessions();
            showSuccessToast("Session created successfully.");
          }}
        />
      )}

      {showSaveConfirm && (
        <SaveConfirmDialog 
          session={selectedSession}
          tally={getTally()}
          isUpdate={selectedSession.attendance?.[0]?.count > 0}
          saving={saving}
          onClose={() => setShowSaveConfirm(false)}
          onConfirm={handleSaveConfirm}
        />
      )}
    </div>
  );
}
