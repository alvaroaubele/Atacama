'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const admin = require('firebase-admin');
const { getFirestore } = require('firebase-admin/firestore');

const ROOT = __dirname;
const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'firebase-applet-config.json'), 'utf8')
);

const ADMIN_EMAIL = 'alvaroaubelech@gmail.com';
const EMAIL_RE = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;

// Initialize Firebase Admin SDK using Cloud Run / ADC credentials
const adminApp = admin.initializeApp({
  projectId: firebaseConfig.projectId,
});
const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
const familyCol = db.collection('familyMembers');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

// Health endpoint for Cloud Run
app.get('/healthz', (_req, res) => res.status(200).json({ ok: true }));

// Public static portal shell ONLY (contains zero private estate imagery or terrain data)
app.use(
  express.static(path.join(ROOT, 'public'), {
    maxAge: '5m',
    etag: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  })
);

function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

async function verifyBearerToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing authentication token.' });
    }
    const idToken = authHeader.slice(7).trim();
    const decoded = await admin.auth().verifyIdToken(idToken);
    if (!decoded.email || decoded.email_verified !== true) {
      return res.status(403).json({ error: 'Verified Google email required.' });
    }
    req.user = {
      uid: decoded.uid,
      email: normalizeEmail(decoded.email),
      name: decoded.name || decoded.email,
      picture: decoded.picture || '',
    };
    return next();
  } catch (err) {
    console.error('Token verification error:', err.message);
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

async function ensureAdminSeeded() {
  const ref = familyCol.doc(ADMIN_EMAIL);
  const snap = await ref.get();
  if (!snap.exists) {
    await ref.set({
      email: ADMIN_EMAIL,
      displayName: 'Alvaro Aubele (Admin)',
      role: 'admin',
      addedBy: ADMIN_EMAIL,
      createdAt: new Date().toISOString(),
    });
  }
}

async function requireFamilyMember(req, res, next) {
  try {
    const email = req.user.email;
    if (email === ADMIN_EMAIL) {
      await ensureAdminSeeded();
      req.familyRole = 'admin';
      return next();
    }
    const doc = await familyCol.doc(email).get();
    if (!doc.exists) {
      return res.status(403).json({
        error: 'Access restricted to invited family members.',
        authorized: false,
        email,
      });
    }
    req.familyRole = doc.data().role === 'admin' ? 'admin' : 'member';
    return next();
  } catch (err) {
    console.error('Allowlist check failed:', err.message);
    return res.status(500).json({ error: 'Unable to verify family access right now.' });
  }
}

function requireAdmin(req, res, next) {
  if (req.user.email !== ADMIN_EMAIL) {
    return res.status(403).json({ error: 'Only the family administrator can manage access.' });
  }
  return next();
}

// 1. Check current user authorization status
app.get('/api/me', verifyBearerToken, async (req, res) => {
  try {
    const email = req.user.email;
    if (email === ADMIN_EMAIL) {
      await ensureAdminSeeded();
      return res.json({
        ...req.user,
        authorized: true,
        role: 'admin',
      });
    }
    const snap = await familyCol.doc(email).get();
    if (!snap.exists) {
      return res.json({
        ...req.user,
        authorized: false,
        role: null,
      });
    }
    const data = snap.data();
    return res.json({
      ...req.user,
      authorized: true,
      role: data.role === 'admin' ? 'admin' : 'member',
      displayName: data.displayName || req.user.name,
    });
  } catch (err) {
    console.error('/api/me error:', err.message);
    return res.status(500).json({ error: 'Unable to check account authorization.' });
  }
});

// 2. Family-Only Protected HD 3D Assets (served ONLY after ID token + Firestore allowlist check)
const PRIVATE_DIR = path.join(ROOT, 'private_assets');
const ALLOWED_ASSETS = {
  'site_data.json': { mime: 'application/json; charset=utf-8', cache: 'private, no-store' },
  'research_library.json': { mime: 'application/json; charset=utf-8', cache: 'private, no-store' },
  'sat_hd.jpg': { mime: 'image/jpeg', cache: 'private, max-age=3600' },
  'dem_ao.png': { mime: 'image/png', cache: 'private, max-age=3600' },
  'rodales_official.png': { mime: 'image/png', cache: 'private, max-age=3600' },
};

app.get('/api/assets/:file', verifyBearerToken, requireFamilyMember, (req, res) => {
  const meta = ALLOWED_ASSETS[req.params.file];
  if (!meta) return res.status(404).json({ error: 'Asset not found.' });
  const fullPath = path.join(PRIVATE_DIR, req.params.file);
  res.setHeader('Content-Type', meta.mime);
  res.setHeader('Cache-Control', meta.cache);
  return res.sendFile(fullPath);
});

// 3. Family Access Management API (Admin-Only)
app.get('/api/family', verifyBearerToken, requireAdmin, async (_req, res) => {
  try {
    await ensureAdminSeeded();
    const snap = await familyCol.orderBy('createdAt', 'asc').limit(100).get();
    const members = snap.docs.map((d) => d.data());
    return res.json({ members });
  } catch (err) {
    console.error('GET /api/family error:', err.message);
    return res.status(500).json({ error: 'Unable to list family members.' });
  }
});

app.post('/api/family', verifyBearerToken, requireAdmin, async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const displayName = String(req.body.displayName || '').trim().slice(0, 80);
    if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid Google email address.' });
    }
    const role = email === ADMIN_EMAIL ? 'admin' : 'member';
    const record = {
      email,
      displayName: displayName || email.split('@')[0],
      role,
      addedBy: req.user.email,
      createdAt: new Date().toISOString(),
    };
    await familyCol.doc(email).set(record);
    return res.status(201).json({ member: record });
  } catch (err) {
    console.error('POST /api/family error:', err.message);
    return res.status(500).json({ error: 'Unable to add family member.' });
  }
});

app.delete('/api/family/:email', verifyBearerToken, requireAdmin, async (req, res) => {
  try {
    const email = normalizeEmail(decodeURIComponent(req.params.email || ''));
    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Invalid email address.' });
    }
    if (email === ADMIN_EMAIL) {
      return res.status(400).json({ error: 'Cannot remove the primary family administrator.' });
    }
    await familyCol.doc(email).delete();
    return res.json({ deleted: email });
  } catch (err) {
    console.error('DELETE /api/family error:', err.message);
    return res.status(500).json({ error: 'Unable to remove family member.' });
  }
});

// SPA fallback to portal shell
app.get('*', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(ROOT, 'public', 'index.html'));
});

const PORT = parseInt(process.env.PORT || '8080', 10);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`Fundo Pantanillos 3D Family Portal running at http://localhost:${PORT}`);
});
