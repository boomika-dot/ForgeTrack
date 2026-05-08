import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { Search, Plus, FileText, Video, Link as LinkIcon, FileArchive, ExternalLink } from 'lucide-react';

export default function Materials() {
  const [sessions, setSessions] = useState([]);
  const [filteredSessions, setFilteredSessions] = useState([]);
  const [materialsBySession, setMaterialsBySession] = useState({});
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newMaterial, setNewMaterial] = useState({
    session_id: '',
    title: '',
    type: 'slides',
    url: '',
    description: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, selectedMonth, sessions, materialsBySession]);

  async function fetchData() {
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.from('sessions').select('*').order('date', { ascending: false });
      const { data: materialData } = await supabase.from('materials').select('*').order('created_at', { ascending: false });

      if (sessionData) setSessions(sessionData);

      const matMap = {};
      materialData?.forEach(m => {
        if (!matMap[m.session_id]) matMap[m.session_id] = [];
        matMap[m.session_id].push(m);
      });
      setMaterialsBySession(matMap);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function applyFilters() {
    let result = [...sessions];
    
    if (selectedMonth !== 'all') {
      result = result.filter(s => s.month_number.toString() === selectedMonth);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(s => {
        const topicMatch = s.topic.toLowerCase().includes(query);
        const mats = materialsBySession[s.id] || [];
        const matMatch = mats.some(m => m.title.toLowerCase().includes(query));
        return topicMatch || matMatch;
      });
    }

    setFilteredSessions(result);
  }

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data, error } = await supabase.from('materials').insert([newMaterial]).select().single();
      if (error) throw error;

      // Optimistic update
      setMaterialsBySession(prev => {
        const updated = { ...prev };
        if (!updated[data.session_id]) updated[data.session_id] = [];
        updated[data.session_id] = [data, ...updated[data.session_id]];
        return updated;
      });

      setIsModalOpen(false);
      setNewMaterial({ session_id: '', title: '', type: 'slides', url: '', description: '' });
    } catch (err) {
      console.error(err);
      alert("Failed to add material: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const getTypeIcon = (type) => {
    switch(type) {
      case 'slides': return <FileText className="w-4 h-4 text-info-fg" />;
      case 'recording': return <Video className="w-4 h-4 text-danger" />;
      case 'document': return <FileArchive className="w-4 h-4 text-warning" />;
      default: return <LinkIcon className="w-4 h-4 text-success" />;
    }
  };

  const uniqueMonths = [...new Set(sessions.map(s => s.month_number))].sort((a,b)=>a-b);

  return (
    <div className="max-w-[1440px] space-y-8">
      {/* Header & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-h1 text-fg-primary">Materials Library</h1>
          <p className="text-body text-fg-secondary">Manage and share session resources.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <select 
            className="w-full sm:w-auto bg-surface-inset border border-border-default rounded-md px-4 py-2.5 text-fg-primary text-sm focus:border-accent-glow outline-none"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            <option value="all">All Months</option>
            {uniqueMonths.map(m => (
              <option key={m} value={m}>Month {m}</option>
            ))}
          </select>

          <div className="w-full sm:w-64 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-fg-tertiary" />
            <input 
              type="text"
              placeholder="Search topic or title..."
              className="w-full bg-surface-inset border border-border-default rounded-md pl-9 pr-4 py-2.5 text-fg-primary text-sm focus:border-accent-glow outline-none placeholder:text-fg-tertiary"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button 
            onClick={() => setIsModalOpen(true)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-fg-primary text-void rounded-md px-5 py-2.5 font-medium text-sm hover:bg-[#E5E5E7] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Material
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[1,2,3,4].map(i => <div key={i} className="h-48 bg-surface rounded-2xl"></div>)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSessions.map(session => {
            const mats = materialsBySession[session.id] || [];
            if (mats.length === 0 && searchQuery !== '') return null; // hide empty ones if searching

            return (
              <div key={session.id} className="bg-surface bg-[image:var(--card-gradient)] rounded-2xl shadow-[var(--shadow-card)] p-6 border border-border-subtle flex flex-col">
                <div className="mb-4">
                  <p className="text-caption text-fg-tertiary font-mono mb-1">
                    {new Date(session.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                  <h3 className="text-h3 text-fg-primary line-clamp-2">{session.topic}</h3>
                </div>
                
                <div className="flex-1 space-y-3">
                  {mats.length > 0 ? mats.map(m => (
                    <a 
                      key={m.id} 
                      href={m.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="group flex items-start gap-3 p-3 rounded-lg bg-surface-inset border border-border-default hover:border-accent-glow transition-colors"
                    >
                      <div className="mt-0.5 p-1.5 rounded-md bg-surface-raised border border-border-subtle">
                        {getTypeIcon(m.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-body-sm font-medium text-fg-primary truncate group-hover:text-accent-glow transition-colors">{m.title}</p>
                        {m.description && <p className="text-caption text-fg-tertiary truncate">{m.description}</p>}
                      </div>
                      <ExternalLink className="w-4 h-4 text-fg-tertiary opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                  )) : (
                    <div className="h-full flex items-center justify-center border-2 border-dashed border-border-subtle rounded-lg p-4">
                      <p className="text-caption text-fg-tertiary">No materials uploaded yet.</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {filteredSessions.length === 0 && (
            <div className="col-span-full py-20 text-center">
              <p className="text-body-lg text-fg-tertiary">No sessions found matching your filters.</p>
            </div>
          )}
        </div>
      )}

      {/* Add Material Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Material</DialogTitle>
            <DialogDescription>Upload a resource link and attach it to a specific session.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddMaterial} className="space-y-4 mt-4">
            <div className="space-y-2">
              <label className="text-label text-fg-secondary">SESSION</label>
              <select 
                required
                value={newMaterial.session_id}
                onChange={e => setNewMaterial({...newMaterial, session_id: e.target.value})}
                className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-2.5 text-fg-primary text-sm focus:border-accent-glow outline-none"
              >
                <option value="">Select a session...</option>
                {sessions.map(s => (
                  <option key={s.id} value={s.id}>{s.date} - {s.topic}</option>
                ))}
              </select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-label text-fg-secondary">TITLE</label>
                <input 
                  type="text" required placeholder="e.g. Slide Deck"
                  value={newMaterial.title} onChange={e => setNewMaterial({...newMaterial, title: e.target.value})}
                  className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-2.5 text-fg-primary text-sm focus:border-accent-glow outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-label text-fg-secondary">TYPE</label>
                <select 
                  value={newMaterial.type} onChange={e => setNewMaterial({...newMaterial, type: e.target.value})}
                  className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-2.5 text-fg-primary text-sm focus:border-accent-glow outline-none"
                >
                  <option value="slides">Slides</option>
                  <option value="recording">Recording</option>
                  <option value="document">Document</option>
                  <option value="link">External Link</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-label text-fg-secondary">URL</label>
              <input 
                type="url" required placeholder="https://..."
                value={newMaterial.url} onChange={e => setNewMaterial({...newMaterial, url: e.target.value})}
                className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-2.5 text-fg-primary text-sm focus:border-accent-glow outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-label text-fg-secondary">DESCRIPTION (OPTIONAL)</label>
              <input 
                type="text" placeholder="Brief note about this resource"
                value={newMaterial.description} onChange={e => setNewMaterial({...newMaterial, description: e.target.value})}
                className="w-full bg-surface-inset border border-border-default rounded-md px-4 py-2.5 text-fg-primary text-sm focus:border-accent-glow outline-none"
              />
            </div>

            <DialogFooter className="pt-4">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-md bg-surface-raised border border-border-default text-sm hover:bg-surface-inset text-fg-primary transition-colors">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-md bg-fg-primary text-void font-medium text-sm hover:bg-[#E5E5E7] transition-colors disabled:opacity-50">
                {saving ? 'Saving...' : 'Add Material'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
