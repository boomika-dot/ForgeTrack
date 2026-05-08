import * as XLSX from 'xlsx';
import { supabase } from '../supabase';

/**
 * Service to handle bulk attendance imports from Excel/CSV
 */
export const importService = {
  /**
   * Reads an Excel/CSV file and returns raw data from all sheets
   */
  async parseFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const result = {};
          
          workbook.SheetNames.forEach(sheetName => {
            const sheet = workbook.Sheets[sheetName];
            result[sheetName] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
          });
          
          resolve(result);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  },

  /**
   * Uses Gemini AI to analyze the sample data and suggest a mapping
   */
  async analyzeMapping(sampleData) {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    const model = "gemini-3-flash-preview"; // Using the latest model as per docs
    
    if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
      throw new Error('Gemini API Key is not configured in .env.local');
    }

    const prompt = `
      You are a data engineering agent for ForgeTrack. 
      Analyze these raw rows from an attendance spreadsheet and identify column mappings.
      
      Output MUST be a strict JSON object with:
      - "identity_mapping": indices (0-based) for name, usn, and email.
      - "attendance_mappings": an array of objects for each attendance column.
      - For each attendance column, provide the "index", "header" text, and "date" in YYYY-MM-DD format.
      - If the date is missing or generic (e.g. "Day 1"), set date to "needs_inference".
      - If the header is an Excel serial date (e.g. 46238), convert it to YYYY-MM-DD.
      
      Sample Rows: ${JSON.stringify(sampleData)}
    `;

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { 
            response_mime_type: "application/json"
          }
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error?.message || 'AI request failed');
      }

      const data = await response.json();
      const resultText = data.candidates[0].content.parts[0].text;
      return JSON.parse(resultText);
    } catch (err) {
      console.error('AI Analysis failed:', err);
      // Fallback to 1.5-flash if 3-flash is not available
      if (model !== "gemini-1.5-flash") {
        console.log("Retrying with gemini-1.5-flash...");
        return this.analyzeMappingWithFallback(sampleData, "gemini-1.5-flash");
      }
      throw err;
    }
  },

  async analyzeMappingWithFallback(sampleData, fallbackModel) {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    const prompt = `Analyze these attendance rows and return JSON mapping for name, usn, email and attendance columns with dates: ${JSON.stringify(sampleData)}`;
    
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${fallbackModel}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { response_mime_type: "application/json" }
      })
    });
    const data = await response.json();
    return JSON.parse(data.candidates[0].content.parts[0].text);
  },

  /**
   * Batch processes the data into the database
   */
  async executeImport(sheets, selectedNames, mapping, onProgress) {
    let totalProcessed = 0;
    const totalSteps = selectedNames.length;

    for (let i = 0; i < selectedNames.length; i++) {
      const sheetName = selectedNames[i];
      const rows = sheets[sheetName];
      const { identity_mapping, attendance_mappings } = mapping;

      // 1. Process Sessions first
      for (const attMap of attendance_mappings) {
        if (attMap.date === 'needs_inference') continue; // Skip for now, logic needed later

        // Create/Find Session
        const { data: session, error: sErr } = await supabase
          .from('sessions')
          .upsert([{
            date: attMap.date,
            topic: attMap.header,
            month_number: new Date(attMap.date).getMonth() + 1
          }], { onConflict: 'date' })
          .select()
          .single();

        if (sErr) console.error('Session error:', sErr);

        // 2. Process Attendance for this session
        const attendanceRows = [];
        for (let r = 1; r < rows.length; r++) {
          const row = rows[r];
          const usn = row[identity_mapping.usn];
          if (!usn) continue;

          // Find student by USN
          const { data: student } = await supabase
            .from('students')
            .select('id')
            .eq('usn', usn)
            .single();

          if (student) {
            attendanceRows.push({
              student_id: student.id,
              session_id: session.id,
              present: row[attMap.index] === true || row[attMap.index] === 'true' || row[attMap.index] === 'P',
              marked_by: 'ai_import'
            });
          }
        }

        if (attendanceRows.length > 0) {
          await supabase.from('attendance').upsert(attendanceRows, { onConflict: 'student_id,session_id' });
        }
      }

      totalProcessed++;
      onProgress(Math.round((totalProcessed / totalSteps) * 100));
    }

    return { success: true };
  }
};
