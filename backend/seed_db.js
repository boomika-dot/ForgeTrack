const { Client } = require('pg');

async function seed() {
  const client = new Client({
    connectionString: 'postgresql://postgres:bh00mik@.sr1r@j@db.iwwoczigzwhmmzjxmcct.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    console.log("Cleaning up existing data...");
    await client.query(`
      DELETE FROM public.students;
      DELETE FROM public.sessions;
      DELETE FROM auth.users WHERE email IN ('nischay@theboringpeople.in', 'varun@theboringpeople.in');
    `);

    console.log("Inserting Mentors...");
    const mentorId = '8e22f5f7-25ac-45d4-a44b-2462ab545fac';
    const coMentorId = '7d9b3e1a-5c2f-4b6d-a1e8-9d8c7b6a5f4e';

    await client.query(`
      INSERT INTO auth.users (instance_id, id, email, encrypted_password, email_confirmed_at, phone_confirmed_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data, aud, role, is_sso_user, is_anonymous)
      VALUES 
      ('00000000-0000-0000-0000-000000000000', '${mentorId}', 'nischay@theboringpeople.in', '$2b$10$8MGeBEg1MJA3FqWtpz93p.2XVsYfB9J/H3h/K9q1J8s9PZ8x2X/zO', NOW(), NOW(), NOW(), '{"provider": "email", "providers": ["email"]}', '{"role": "mentor", "display_name": "Nischay BK"}', 'authenticated', 'authenticated', false, false),
      ('00000000-0000-0000-0000-000000000000', '${coMentorId}', 'varun@theboringpeople.in', '$2b$10$8MGeBEg1MJA3FqWtpz93p.2XVsYfB9J/H3h/K9q1J8s9PZ8x2X/zO', NOW(), NOW(), NOW(), '{"provider": "email", "providers": ["email"]}', '{"role": "mentor", "display_name": "Varun Reddy"}', 'authenticated', 'authenticated', false, false);
    `);

    await client.query(`
      INSERT INTO auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at)
      VALUES 
      ('${mentorId}', '${mentorId}', '${mentorId}', jsonb_build_object('sub', '${mentorId}', 'email', 'nischay@theboringpeople.in', 'email_verified', true), 'email', NOW()),
      ('${coMentorId}', '${coMentorId}', '${coMentorId}', jsonb_build_object('sub', '${coMentorId}', 'email', 'varun@theboringpeople.in', 'email_verified', true), 'email', NOW());
    `);

    await client.query(`
      INSERT INTO public.users (id, email, role, display_name)
      VALUES 
      ('${mentorId}', 'nischay@theboringpeople.in', 'mentor', 'Nischay BK'),
      ('${coMentorId}', 'varun@theboringpeople.in', 'mentor', 'Varun Reddy');
    `);

    console.log("Inserting Students...");
    // Just 2 students for demo
    await client.query(`
      INSERT INTO public.students (name, usn, branch_code, batch)
      VALUES 
      ('Abhishek Sharma', '4SH24CS001', 'CS', '2024-2028'),
      ('Divya Kulkarni', '4SH24CS002', 'AI', '2024-2028');
    `);

    console.log("Database seeded successfully!");
  } catch (err) {
     console.error("Connection failed:", err);
  } finally {
    await client.end();
  }
}

seed();
