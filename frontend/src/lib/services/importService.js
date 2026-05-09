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
    const openRouterKey = import.meta.env.VITE_OPENROUTER_API_KEY;
    
    const hasGemini = apiKey && apiKey !== 'YOUR_GEMINI_API_KEY';
    const hasOpenRouter = openRouterKey && openRouterKey !== 'YOUR_OPENROUTER_API_KEY';

    if (!hasGemini && !hasOpenRouter) {
      throw new Error('Please configure either Gemini or OpenRouter API Key in .env.local');
    }

    // 1. Try OpenRouter first if key is available (Highly Reliable)
    if (openRouterKey && openRouterKey !== 'YOUR_OPENROUTER_API_KEY') {
      try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${openRouterKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://forgetrack.app", // Optional
            "X-Title": "ForgeTrack"
          },
          body: JSON.stringify({
            model: "google/gemini-2.0-flash-001", // Fast and reliable on OpenRouter
            messages: [{
              role: "user",
              content: `
                Analyze these raw rows from an attendance spreadsheet and identify column mappings.
                CONTEXT: The bootcamp started on 2025-08-04. Sessions usually happen on weekdays.
                
                Output MUST be a strict JSON object with:
                - "identity_mapping": { "name": number, "usn": number, "email": number, "branch_code": number }
                - "attendance_mappings": Array of { "index": number, "header": string, "date": "YYYY-MM-DD", "is_inferred": boolean, "suggestion": "YYYY-MM-DD" }
                - "anomalies": Array of { "column": number, "row": number, "reason": string }
                
                IMPORTANT RULES:
                1. Today's date is 2026-05-09.
                2. If a date is in the FUTURE (after 2026-05-09), leave the "date" field EMPTY ("") and put the detected future date in "suggestion".
                3. Some headers might be Excel serial numbers (e.g. 46359). Convert them but apply the FUTURE rule.
                4. If you are unsure about a date, leave "date" empty and use "suggestion".
                
                Sample Rows: ${JSON.stringify(sampleData.slice(0, 5))}
                
                RESPONSE FORMAT: Return ONLY the JSON object.
              `
            }],
            response_format: { type: "json_object" }
          })
        });

        if (response.ok) {
          const data = await response.json();
          let content = data.choices[0].message.content;
          
          // Cleanup markdown JSON blocks
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) content = jsonMatch[0];
          
          const parsed = JSON.parse(content);
          if (parsed.identity_mapping && parsed.attendance_mappings) return parsed;
        }
      } catch (err) {
        console.error("OpenRouter analysis failed, falling back to Gemini...", err);
      }
    }

    // 2. Fallback to Direct Gemini API (Original Logic)
    const attempts = [
      { model: "models/gemini-1.5-flash", version: "v1beta" },
      { model: "models/gemini-pro", version: "v1beta" }
    ];
    
    for (const attempt of attempts) {
      try {
        const { model, version } = attempt;
        const prompt = `
          Analyze these raw rows from an attendance spreadsheet and identify column mappings.
          CONTEXT: The bootcamp started on 2025-08-04. Sessions usually happen on weekdays.
          
          Output MUST be a strict JSON object with:
          - "identity_mapping": { "name": number, "usn": number, "email": number, "branch_code": number }
          - "attendance_mappings": Array of { "index": number, "header": string, "date": "YYYY-MM-DD", "is_inferred": boolean, "suggestion": "YYYY-MM-DD" }
          - "anomalies": Array of { "column": number, "row": number, "reason": string }
          
          IMPORTANT RULES:
          1. Today's date is 2026-05-09.
          2. If a date is in the FUTURE (after 2026-05-09), leave the "date" field EMPTY ("") and put the detected future date in "suggestion".
          3. Some headers might be Excel serial numbers (e.g. 46359). Convert them but apply the FUTURE rule.
          4. If you are unsure about a date, leave "date" empty and use "suggestion".
          
          Sample Rows: ${JSON.stringify(sampleData.slice(0, 5))}
          
          RESPONSE FORMAT: Return ONLY the JSON object.
        `;

        const isJsonSupported = model.includes('1.5') || model.includes('2.0');
        const generationConfig = {
          temperature: 0.1,
          ...(isJsonSupported && { responseMimeType: "application/json" })
        };

        const response = await fetch(`https://generativelanguage.googleapis.com/${version}/${model}:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig
          })
        });

        if (!response.ok) continue;

        const data = await response.json();
        let resultText = data.candidates[0].content.parts[0].text;
        
        const jsonMatch = resultText.match(/\{[\s\S]*\}/);
        if (jsonMatch) resultText = jsonMatch[0];

        const parsed = JSON.parse(resultText);
        if (parsed.identity_mapping && parsed.attendance_mappings) return parsed;
      } catch (err) {
        if (attempt === attempts[attempts.length - 1]) throw err;
      }
    }
    
    throw new Error('AI failed to identify attendance columns. Please ensure your file has clear headers and sample data.');
  },

  /**
   * Batch processes the data into the database
   */
  async executeImport(sheets, selectedNames, mapping, onProgress) {
    let totalProcessed = 0;
    const totalSteps = selectedNames.length;

    // OPTIMIZATION: Fetch all active students once and create a lookup map
    const { data: allStudents, error: studErr } = await supabase
      .from('students')
      .select('id, usn')
      .eq('is_active', true);
    
    if (studErr) throw new Error('Failed to fetch students for mapping: ' + studErr.message);
    
    const studentMap = new Map();
    allStudents.forEach(s => studentMap.set(s.usn, s.id));

    for (let i = 0; i < selectedNames.length; i++) {
      const sheetName = selectedNames[i];
      const rows = sheets[sheetName];
      const { identity_mapping, attendance_mappings } = mapping;

      // 1. AUTO-REGISTER STUDENTS: Ensure all students from this sheet exist in the DB
      const studentUpserts = [];
      for (let r = 1; r < rows.length; r++) {
        const row = rows[r];
        const name = row[identity_mapping.name];
        const usn = row[identity_mapping.usn];
        const email = row[identity_mapping.email];
        const branchCode = row[identity_mapping.branch_code];
        
        if (!usn || !name) continue;

        studentUpserts.push({
          name,
          usn,
          email: email || `${usn.toLowerCase()}@forge.local`,
          branch_code: branchCode || 'GEN',
          batch: '2024-2028', // Default batch as per spec
          is_active: true
        });
      }

      if (studentUpserts.length > 0) {
        const { error: upsertErr } = await supabase
          .from('students')
          .upsert(studentUpserts, { onConflict: 'usn' });
        
        if (upsertErr) {
          console.error('Failed to auto-register students:', upsertErr);
          throw new Error('Student Registration Failed: ' + upsertErr.message);
        }

        // Refresh our studentMap to include newly added students
        const { data: newStudents } = await supabase
          .from('students')
          .select('id, usn')
          .eq('is_active', true);
        newStudents.forEach(s => studentMap.set(s.usn, s.id));
      }

      // 2. Process Sessions
      for (const attMap of attendance_mappings) {
        // Now using user-verified or AI-inferred date from mapping
        const sessionDate = attMap.date;
        if (!sessionDate) continue;

        // Create/Find Session
        const { data: session, error: sErr } = await supabase
          .from('sessions')
          .select('id')
          .eq('date', sessionDate)
          .maybeSingle();

        let sessionId = session?.id;

        if (!sessionId) {
          const { data: newSession, error: cErr } = await supabase
            .from('sessions')
            .insert([{
              date: sessionDate,
              topic: attMap.header || `Imported Session (${sessionDate})`,
              month_number: new Date(sessionDate).getMonth() + 1,
              duration_hours: 2.0,
              session_type: 'Lab'
            }])
            .select()
            .single();
          
          if (cErr) {
            console.error('Session creation error:', cErr);
            continue;
          }
          sessionId = newSession.id;
        }

        // 2. Process Attendance for this session
        const attendanceRows = [];
        for (let r = 1; r < rows.length; r++) {
          const row = rows[r];
          const usn = row[identity_mapping.usn];
          if (!usn) continue;

          // Find student by USN from our pre-fetched map (O(1) lookup)
          const studentId = studentMap.get(usn);

          if (studentId) {
            attendanceRows.push({
              student_id: studentId,
              session_id: sessionId,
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
