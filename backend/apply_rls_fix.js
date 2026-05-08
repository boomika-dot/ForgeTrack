const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function runFix() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Reading fix_rls.sql...");
    const sql = fs.readFileSync(path.join(__dirname, 'supabase', 'fix_rls.sql'), 'utf8');
    
    console.log("Executing SQL...");
    await client.query(sql);
    console.log("RLS Fix applied successfully!");

  } catch (err) {
     console.error("Fix failed:", err);
  } finally {
    await client.end();
  }
}

runFix();
