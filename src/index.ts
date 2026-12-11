// Entry point — minimal bootstrap for typecheck pass
import 'dotenv/config';

const PORT = process.env.PORT || 3000;

console.log(`[bootstrap] Server would start on port ${PORT}`);
console.log('[bootstrap] Environment loaded:', Object.keys(process.env).filter(k => k.startsWith('MONGODB') || k.startsWith('JWT') || k.startsWith('BCRYPT')));