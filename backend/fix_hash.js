const { Client } = require('pg');

async function fix() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Regenerating mentor password hash...");
    
    await client.query(`
      UPDATE auth.users 
      SET encrypted_password = crypt('password123', gen_salt('bf', 10))
      WHERE email = 'nischay@theboringpeople.in';
    `);

    console.log("Password hash updated!");

  } catch (err) {
     console.error("Fix failed:", err);
  } finally {
    await client.end();
  }
}

fix();
