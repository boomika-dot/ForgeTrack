// We can't easily install bcrypt here, but we can check the prefix.
const hash = '$2b$10$8MGeBEg1MJA3FqWtpz93p.2XVsYfB9J/H3h/K9q1J8s9PZ8x2X/zO';
console.log("Hash prefix:", hash.substring(0, 4));

// $2b$ is valid for bcrypt 2.x+, but let's try a $2a$ hash just in case GoTrue's parser is picky.
// I'll generate a new hash using pgcrypto in the DB since it's the source of truth.
