const { Client } = require('pg');

async function debug() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Fetching full row for mentor...");
    const res = await client.query(`SELECT * FROM auth.users WHERE email = 'nischay@theboringpeople.in'`);
    const mentor = res.rows[0];
    
    if (!mentor) {
        console.log("Mentor not found!");
        return;
    }

    console.log("Mentor Row Columns:");
    Object.keys(mentor).forEach(key => {
        if (mentor[key] === null) {
            console.log(`[NULL] ${key}`);
        } else {
            console.log(`[DATA] ${key}: ${mentor[key]}`);
        }
    });

    console.log("\nChecking auth.identities...");
    const identRes = await client.query(`SELECT * FROM auth.identities WHERE user_id = '${mentor.id}'`);
    console.log(identRes.rows[0]);

  } catch (err) {
     console.error("Debug failed:", err);
  } finally {
    await client.end();
  }
}

debug();
