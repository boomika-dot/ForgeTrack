const { Client } = require('pg');

async function debug() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Fetching student row...");
    const res = await client.query(`SELECT * FROM auth.users WHERE email LIKE '%@forge.local' LIMIT 1`);
    const student = res.rows[0];
    
    if (!student) {
        console.log("Student not found!");
        return;
    }

    console.log("Student Row Columns:");
    Object.keys(student).forEach(key => {
        if (student[key] === null) {
            console.log(`[NULL] ${key}`);
        } else {
            console.log(`[DATA] ${key}: ${student[key]}`);
        }
    });

  } catch (err) {
     console.error("Debug failed:", err);
  } finally {
    await client.end();
  }
}

debug();
