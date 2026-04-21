import express from 'express';
import cors from 'cors';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Resolve the directory of this file so DB_PATH works regardless of where
// the process is started from.
const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH   = join(__dirname, 'data.json');
const PORT      = process.env.PORT || 3001; // allow overriding via environment variable

// ---------------------------------------------------------------------------
// Tiny JSON "database" helpers
// Every write replaces the whole file — fine for demos, but a real app
// would use SQLite / Postgres to avoid data loss under concurrent requests.
// ---------------------------------------------------------------------------

/** Reads the JSON file and returns the parsed object. Returns a fresh store
 *  if the file doesn't exist yet (first run). */
function readDB() {
  if (!existsSync(DB_PATH)) return { registrations: [], nextId: 1 };
  return JSON.parse(readFileSync(DB_PATH, 'utf8'));
}

/** Serialises `data` back to disk as formatted JSON. */
function saveDB(data) {
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// ---------------------------------------------------------------------------
// Express setup
// ---------------------------------------------------------------------------
const app = express();

// Allow requests from the Vite dev server only.
app.use(cors({ origin: `http://localhost:5173` }));

// Parse incoming JSON request bodies.
app.use(express.json());

// ---------------------------------------------------------------------------
// GET /api/registrations
// Returns all registrations sorted newest-first.
// ---------------------------------------------------------------------------
app.get('/api/registrations', (_req, res) => {
  try {
    const db     = readDB();
    const sorted = [...db.registrations].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
    res.json({ data: sorted, total: sorted.length });
  } catch {
    res.status(500).json({ error: 'Failed to fetch registrations' });
  }
});

// ---------------------------------------------------------------------------
// POST /api/registrations
// Validates the payload, checks for duplicate email, then saves the new user.
// ---------------------------------------------------------------------------
app.post('/api/registrations', (req, res) => {
  const { first_name, last_name, email, phone, country, source } = req.body ?? {};

  // Validate required fields before touching the database.
  if (!first_name?.trim() || !last_name?.trim() || !email?.trim())
    return res.status(400).json({ error: 'First name, last name, and email are required' });

  // Regex breakdown:
  //  ^[^\s@.]   — local part must not start with whitespace, @, or a dot
  //  [^\s@]*    — rest of local part: anything except whitespace / @
  //  @[^\s@]+\. — domain + dot separator
  //  [^\s@]+$   — TLD (at least one char, no whitespace/@)
  if (!/^[^\s@.][^\s@]*@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ error: 'Invalid email address' });

  try {
    const db    = readDB();
    const clean = email.trim().toLowerCase(); // normalise email for consistent dedup

    // Reject if this email already exists in the store.
    if (db.registrations.some(r => r.email === clean))
      return res.status(409).json({ error: 'This email is already registered' });

    // Build the new user record.
    const user = {
      id:         db.nextId,          // auto-incrementing integer ID
      first_name: first_name.trim(),
      last_name:  last_name.trim(),
      email:      clean,
      phone:      phone?.trim()  || null, // optional fields stored as null when empty
      country:    country?.trim() || null,
      source:     source?.trim()  || null,
      created_at: new Date().toISOString(),
    };

    db.registrations.push(user);
    db.nextId += 1;
    saveDB(db);

    res.status(201).json({ id: user.id, message: 'Registration successful!' });
  } catch {
    res.status(500).json({ error: 'Registration failed, please try again' });
  }
});

// ---------------------------------------------------------------------------
// DELETE /api/registrations/:id
// Removes a registration by its numeric ID.
// ---------------------------------------------------------------------------
app.delete('/api/registrations/:id', (req, res) => {
  try {
    const db = readDB();
    const id = Number(req.params.id);

    // Number("not-a-number") produces NaN — reject it explicitly before the lookup.
    if (!Number.isInteger(id) || id < 1)
      return res.status(400).json({ error: 'Invalid ID format' });

    const exists = db.registrations.some(r => r.id === id);
    if (!exists) return res.status(404).json({ error: 'Registration not found' });

    db.registrations = db.registrations.filter(r => r.id !== id);
    saveDB(db);

    res.json({ message: 'Deleted successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to delete' });
  }
});

// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`\n🚀  API ready → http://localhost:${PORT}`);
  console.log('    GET    /api/registrations');
  console.log('    POST   /api/registrations');
  console.log(`    DELETE /api/registrations/:id`);
  console.log('    Data stored in data.json\n');
});
