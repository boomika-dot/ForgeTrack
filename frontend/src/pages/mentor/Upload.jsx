import React, { useState, useCallback } from 'react';
import { 
  FileUp, 
  Table, 
  Brain, 
  AlertCircle, 
  CheckCircle2, 
  ChevronRight, 
  Calendar,
  Layers,
  ArrowLeft,
  Search
} from 'lucide-react';
import { importService } from '../../lib/services/importService';
import { supabase } from '../../lib/supabase';

const STEPS = [
  { id: 1, title: 'Pick File', icon: FileUp },
  { id: 2, title: 'Select Sheets', icon: Layers },
  { id: 3, title: 'AI Mapping', icon: Brain },
  { id: 4, title: 'Confirm & Save', icon: CheckCircle2 }
];

export default function Upload() {
  const [currentStep, setCurrentStep] = useState(1);
  const [file, setFile] = useState(null);
  const [sheets, setSheets] = useState({}); // { sheetName: data }
  const [selectedSheets, setSelectedSheets] = useState([]);
  const [mapping, setMapping] = useState(null);
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  const handleFileUpload = async (e) => {
    const uploadedFile = e.target.files[0];
    if (!uploadedFile) return;

    setLoading(true);
    setError(null);
    try {
      const data = await importService.parseFile(uploadedFile);
      setFile(uploadedFile);
      setSheets(data);
      setCurrentStep(2);
    } catch (err) {
      setError('Failed to parse file: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (selectedSheets.length === 0) return;

    setLoading(true);
    setError(null);
    try {
      // Analyze the first selected sheet as a sample
      const sheetName = selectedSheets[0];
      const sampleData = sheets[sheetName].slice(0, 10);
      const aiMapping = await importService.analyzeMapping(sampleData);
      
      if (!aiMapping || !aiMapping.attendance_mappings) {
        throw new Error('AI could not determine attendance columns from this sheet.');
      }
      
      const processedMappings = aiMapping.attendance_mappings.map(m => ({
        ...m,
        date: m.date || m.suggestion || ''
      }));

      setMapping({ ...aiMapping, attendance_mappings: processedMappings });
      setAnomalies(aiMapping.anomalies || []);
      setCurrentStep(3);
    } catch (err) {
      setError('AI Analysis failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMappingChange = (index, field, value) => {
    setMapping(prev => {
      const newAtt = [...prev.attendance_mappings];
      newAtt[index] = { ...newAtt[index], [field]: value };
      return { ...prev, attendance_mappings: newAtt };
    });
  };

  const executeImport = async () => {
    setLoading(true);
    setProgress(0);
    setError(null);
    try {
      await importService.executeImport(
        sheets, 
        selectedSheets, 
        mapping, 
        (p) => setProgress(p)
      );
      setCurrentStep(4);
    } catch (err) {
      setError('Import failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div>
        <h1 className="text-display-md text-fg-primary tracking-tight">Bulk Import</h1>
        <p className="text-body-lg text-fg-secondary mt-2">
          Use AI to migrate legacy attendance data from Excel or CSV files.
        </p>
      </div>

      {/* Stepper */}
      <div className="flex items-center justify-between bg-surface border border-border-default rounded-2xl p-6">
        {STEPS.map((step, index) => (
          <React.Fragment key={step.id}>
            <div className={`flex flex-col items-center gap-2 ${currentStep >= step.id ? 'text-accent-glow' : 'text-fg-tertiary'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${currentStep > step.id ? 'bg-accent-glow text-void border-accent-glow' : currentStep === step.id ? 'border-accent-glow' : 'border-border-subtle'}`}>
                {currentStep > step.id ? <CheckCircle2 className="w-6 h-6" /> : <step.icon className="w-5 h-5" />}
              </div>
              <span className="text-micro font-bold uppercase tracking-widest">{step.title}</span>
            </div>
            {index < STEPS.length - 1 && (
              <div className={`flex-1 h-px mx-4 ${currentStep > step.id ? 'bg-accent-glow' : 'bg-border-subtle'}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="bg-surface border border-border-default rounded-3xl p-8 min-h-[400px] flex flex-col items-center justify-center relative overflow-hidden">
        {loading && (
          <div className="absolute inset-0 bg-void/50 backdrop-blur-sm z-50 flex flex-col items-center justify-center gap-4">
            <div className="w-12 h-12 border-4 border-accent-glow border-t-transparent rounded-full animate-spin"></div>
            <p className="text-body font-bold text-fg-primary">Processing...</p>
            {progress > 0 && (
              <div className="w-64 h-2 bg-surface-inset rounded-full overflow-hidden mt-4">
                <div className="h-full bg-accent-glow transition-all duration-300" style={{ width: `${progress}%` }}></div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="w-full mb-8 flex items-center gap-3 p-4 bg-danger-bg border border-danger-border rounded-xl text-danger animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5" />
            <p className="text-caption font-medium">{error}</p>
          </div>
        )}

        {/* Step 1: Upload */}
        {currentStep === 1 && (
          <div className="w-full flex flex-col items-center py-12">
            <div className="w-20 h-20 rounded-3xl bg-surface-raised border border-border-strong flex items-center justify-center mb-6 shadow-xl">
              <FileUp className="w-10 h-10 text-accent-glow" />
            </div>
            <h3 className="text-h3 text-fg-primary mb-2">Upload Spreadsheet</h3>
            <p className="text-body text-fg-tertiary mb-8">Excel or CSV files supported (max 10MB)</p>
            
            <label className="group relative cursor-pointer">
              <input type="file" className="sr-only" onChange={handleFileUpload} accept=".xlsx, .xls, .csv" />
              <div className="px-8 py-4 bg-accent-glow text-void rounded-2xl font-bold text-lg hover:scale-105 transition-all active:scale-95 shadow-lg shadow-accent-glow/20">
                Browse Files
              </div>
            </label>
          </div>
        )}

        {/* Step 2: Sheet Selection */}
        {currentStep === 2 && (
          <div className="w-full space-y-6">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-h3 text-fg-primary">Select Sheets</h3>
                <p className="text-body-sm text-fg-tertiary">Found {Object.keys(sheets).length} sheets in {file.name}</p>
              </div>
              <button 
                onClick={() => {
                  const all = Object.keys(sheets);
                  setSelectedSheets(selectedSheets.length === all.length ? [] : all);
                }}
                className="text-caption font-bold text-accent-glow hover:underline"
              >
                {selectedSheets.length === Object.keys(sheets).length ? 'Deselect All' : 'Select All'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.keys(sheets).map(sheetName => (
                <button
                  key={sheetName}
                  onClick={() => {
                    setSelectedSheets(prev => 
                      prev.includes(sheetName) ? prev.filter(s => s !== sheetName) : [...prev, sheetName]
                    );
                  }}
                  className={`flex items-center gap-4 p-4 rounded-2xl border text-left transition-all ${selectedSheets.includes(sheetName) ? 'bg-accent-glow/5 border-accent-glow ring-1 ring-accent-glow' : 'bg-surface-raised border-border-default hover:border-fg-tertiary'}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${selectedSheets.includes(sheetName) ? 'bg-accent-glow text-void' : 'bg-surface-inset text-fg-tertiary'}`}>
                    <Table className="w-5 h-5" />
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-body font-bold text-fg-primary truncate">{sheetName}</p>
                    <p className="text-micro text-fg-tertiary uppercase">{sheets[sheetName].length} Rows</p>
                  </div>
                  {selectedSheets.includes(sheetName) && <CheckCircle2 className="w-5 h-5 text-accent-glow" />}
                </button>
              ))}
            </div>

            <div className="pt-8 flex justify-between">
              <button onClick={() => setCurrentStep(1)} className="flex items-center gap-2 text-fg-secondary hover:text-fg-primary font-bold">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button 
                onClick={handleAnalyze}
                disabled={selectedSheets.length === 0}
                className="flex items-center gap-2 px-8 py-3 bg-accent-glow text-void rounded-xl font-bold hover:opacity-90 disabled:opacity-50 transition-all active:scale-95"
              >
                Analyze with AI <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: AI Review & Edit */}
        {currentStep === 3 && (
          <div className="w-full space-y-8 animate-in fade-in duration-500">
            <div className="bg-accent-glow/10 border border-accent-glow/20 rounded-2xl p-6 flex gap-4">
              <Brain className="w-8 h-8 text-accent-glow flex-shrink-0" />
              <div>
                <h4 className="text-body font-bold text-fg-primary">AI Mapping Review</h4>
                <p className="text-body-sm text-fg-secondary mt-1">
                  We've identified the following columns. <span className="text-accent-glow font-bold">Please verify or edit the dates</span> before proceeding.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Identity Mapping */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h5 className="text-micro font-bold text-fg-tertiary uppercase tracking-widest">Identity Columns</h5>
                  {anomalies.length > 0 && (
                    <span className="px-2 py-0.5 rounded bg-danger-bg text-danger text-micro font-bold animate-pulse">
                      {anomalies.length} Issues Found
                    </span>
                  )}
                </div>
                <div className="space-y-3">
                  {['name', 'usn', 'email', 'branch_code'].map(field => (
                    <div key={field} className="flex items-center justify-between p-4 bg-surface-raised border border-border-default rounded-xl">
                      <span className="text-caption font-bold text-fg-secondary uppercase tracking-tighter">{field}</span>
                      <div className="flex items-center gap-3">
                        {anomalies.some(a => a.column === mapping.identity_mapping[field]) && (
                          <div className="group relative">
                            <AlertCircle className="w-4 h-4 text-danger cursor-help" />
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-void border border-border-strong rounded shadow-2xl text-micro text-fg-primary hidden group-hover:block z-50">
                              {anomalies.find(a => a.column === mapping.identity_mapping[field])?.reason}
                            </div>
                          </div>
                        )}
                        <span className="text-body-sm font-mono text-accent-glow font-bold">Col {mapping.identity_mapping[field] + 1}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Attendance Mapping */}
              <div className="space-y-4">
                <h5 className="text-micro font-bold text-fg-tertiary uppercase tracking-widest">Attendance Columns ({mapping.attendance_mappings.length})</h5>
                <div className="max-h-[300px] overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                  {mapping.attendance_mappings.map((m, i) => (
                    <div key={i} className={`p-4 bg-surface-inset border rounded-xl transition-all ${!m.date ? 'border-danger-border ring-1 ring-danger/20' : m.is_inferred ? 'border-warning-border bg-warning-bg/5' : 'border-border-subtle'}`}>
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="text-micro text-fg-tertiary font-bold truncate uppercase">{m.header || `Column ${m.index + 1}`}</p>
                          {m.is_inferred && (
                            <p className="text-[10px] text-warning font-bold uppercase mt-0.5">AI Inferred Date</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className={`w-4 h-4 ${!m.date ? 'text-danger' : m.is_inferred ? 'text-warning' : 'text-accent-glow'}`} />
                          <input 
                            type="date"
                            value={m.date}
                            onChange={(e) => handleMappingChange(i, 'date', e.target.value)}
                            className={`bg-surface-raised border border-border-default rounded-md px-2 py-1 text-xs font-mono text-fg-primary focus:border-accent-glow outline-none ${!m.date ? 'border-danger' : ''}`}
                          />
                        </div>
                      </div>
                      {!m.date && m.suggestion && (
                        <div className="mt-2 text-micro text-fg-tertiary flex items-center gap-1">
                          <Brain className="w-3 h-3 text-accent-glow" />
                          <span>AI Suggests: </span>
                          <button 
                            onClick={() => handleMappingChange(i, 'date', m.suggestion)}
                            className="text-accent-glow hover:underline font-bold"
                          >
                            {m.suggestion}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-8 flex justify-between">
              <button onClick={() => setCurrentStep(2)} className="flex items-center gap-2 text-fg-secondary hover:text-fg-primary font-bold">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button 
                onClick={executeImport}
                disabled={mapping.attendance_mappings.some(m => !m.date)}
                className="flex items-center gap-2 px-8 py-3 bg-fg-primary text-void rounded-xl font-bold hover:bg-fg-secondary transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm & Start Import <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Success */}
        {currentStep === 4 && (
          <div className="w-full flex flex-col items-center py-12 animate-in zoom-in-95 duration-500">
            <div className="w-20 h-20 rounded-full bg-success/10 border border-success/20 flex items-center justify-center mb-6 shadow-2xl">
              <CheckCircle2 className="w-10 h-10 text-success" />
            </div>
            <h3 className="text-h3 text-fg-primary mb-2">Import Successful!</h3>
            <p className="text-body text-fg-tertiary mb-8 text-center max-w-sm">
              We've successfully processed the sessions and mapped the attendance data to your cohort.
            </p>
            
            <button 
              onClick={() => window.location.href = '/attendance'}
              className="px-8 py-4 bg-surface-raised border border-border-default text-fg-primary rounded-2xl font-bold hover:bg-surface-inset transition-all active:scale-95 shadow-lg"
            >
              Go to Attendance History
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
