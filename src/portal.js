import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { startPbrViewer } from './pbr_engine.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u ? u.uid : null,
      email: u ? u.email : null,
      emailVerified: u ? u.emailVerified : null,
      isAnonymous: u ? u.isAnonymous : null,
      tenantId: u ? u.tenantId : null,
      providerInfo: u && u.providerData
        ? u.providerData.map((p) => ({ providerId: p.providerId, email: p.email }))
        : [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

const authGate = document.getElementById('authGate');
const pendingGate = document.getElementById('pendingGate');
const appShell = document.getElementById('appShell');
const authError = document.getElementById('authError');
const openBrowserWrap = document.getElementById('openBrowserWrap');
const openBrowserLink = document.getElementById('openBrowserLink');
const pendingEmail = document.getElementById('pendingEmail');
const familyModalBtn = document.getElementById('familyModalBtn');
const familyModal = document.getElementById('familyModal');
const familyList = document.getElementById('familyList');
const familyModalErr = document.getElementById('familyModalErr');

let viewerStarted = false;
let adminUnsub = null;
let currentIdToken = null;

// Normalize 127.0.0.1 -> localhost so Firebase Auth redirect domain matches
const standaloneUrl = new URL(window.location.href);
if (standaloneUrl.hostname === '127.0.0.1') {
  standaloneUrl.hostname = 'localhost';
  window.location.replace(standaloneUrl.toString());
}
openBrowserLink.href = standaloneUrl.toString();
if (window.self !== window.top) {
  openBrowserWrap.classList.remove('hidden');
}

function showError(msg) {
  authError.textContent = msg;
  authError.classList.remove('hidden');
}

function clearError() {
  authError.textContent = '';
  authError.classList.add('hidden');
}

document.getElementById('googleSignInBtn').addEventListener('click', async () => {
  clearError();
  const btn = document.getElementById('googleSignInBtn');
  btn.disabled = true;
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  } catch (err) {
    const code = err && err.code ? err.code : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      openBrowserWrap.classList.remove('hidden');
      showError(
        code === 'auth/unauthorized-domain'
          ? 'El acceso del dominio aún se está propagando (espera ~60 s y recarga) o abre en una pestaña del navegador.'
          : 'La ventana de inicio de sesión fue bloqueada o cerrada. Permite ventanas emergentes o abre el enlace en tu navegador.'
      );
    } else {
      showError(err.message || 'No se pudo iniciar sesión. Intenta nuevamente.');
    }
  } finally {
    btn.disabled = false;
  }
});

async function handleSignOut() {
  if (adminUnsub) {
    adminUnsub();
    adminUnsub = null;
  }
  await signOut(auth);
  window.location.reload();
}

document.getElementById('signOutBtn').addEventListener('click', handleSignOut);
document.getElementById('pendingSignOutBtn').addEventListener('click', handleSignOut);

async function apiFetch(path, options = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sesión no iniciada');
  currentIdToken = await user.getIdToken();
  const headers = { ...(options.headers || {}), Authorization: `Bearer ${currentIdToken}` };
  return fetch(path, { ...options, headers });
}

async function fetchProtectedBlobUrl(path) {
  const res = await apiFetch(path);
  if (!res.ok) throw new Error(`Error al cargar ${path} (${res.status})`);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

function renderFamilyMembers(members) {
  familyList.innerHTML = '';
  if (!members.length) {
    familyList.innerHTML = '<div style="font-size:12.5px; color:var(--muted);">Aún no hay familiares agregados.</div>';
    return;
  }
  for (const m of members) {
    const row = document.createElement('div');
    row.className = 'member-row';
    const info = document.createElement('div');
    info.className = 'member-info';
    const strong = document.createElement('strong');
    strong.textContent = m.displayName || m.email;
    const span = document.createElement('span');
    span.textContent = m.email;
    info.appendChild(strong);
    info.appendChild(span);
    row.appendChild(info);

    if (m.role === 'admin') {
      const badge = document.createElement('span');
      badge.className = 'role-pill';
      badge.textContent = 'Admin';
      row.appendChild(badge);
    } else {
      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'btn btn-danger btn-sm';
      rmBtn.textContent = 'Quitar';
      rmBtn.addEventListener('click', async () => {
        rmBtn.disabled = true;
        familyModalErr.classList.add('hidden');
        try {
          const r = await apiFetch(`/api/family/${encodeURIComponent(m.email)}`, { method: 'DELETE' });
          if (!r.ok) {
            const j = await r.json().catch(() => ({}));
            throw new Error(j.error || 'No se pudo quitar al familiar.');
          }
        } catch (err) {
          familyModalErr.textContent = err.message;
          familyModalErr.classList.remove('hidden');
          rmBtn.disabled = false;
        }
      });
      row.appendChild(rmBtn);
    }
    familyList.appendChild(row);
  }
}

// Admin Family Access Modal Controls
familyModalBtn.addEventListener('click', () => {
  familyModal.classList.remove('hidden');
});
document.getElementById('closeFamilyModal').addEventListener('click', () => {
  familyModal.classList.add('hidden');
});
familyModal.addEventListener('click', (e) => {
  if (e.target === familyModal) familyModal.classList.add('hidden');
});

document.getElementById('addFamilyForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  familyModalErr.classList.add('hidden');
  const emailInput = document.getElementById('newMemberEmail');
  const nameInput = document.getElementById('newMemberName');
  const submitBtn = document.getElementById('addMemberBtn');
  submitBtn.disabled = true;
  try {
    const res = await apiFetch('/api/family', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: emailInput.value.trim().toLowerCase(),
        displayName: nameInput.value.trim(),
      }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || 'No se pudo agregar al familiar.');
    emailInput.value = '';
    nameInput.value = '';
  } catch (err) {
    familyModalErr.textContent = err.message;
    familyModalErr.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
  }
});

onAuthStateChanged(auth, async (user) => {
  if (adminUnsub) {
    adminUnsub();
    adminUnsub = null;
  }
  if (!user) {
    authGate.classList.remove('hidden');
    pendingGate.classList.add('hidden');
    appShell.classList.add('hidden');
    return;
  }

  try {
    // Verify authorization via backend Admin SDK + Firestore allowlist
    const meRes = await apiFetch('/api/me');
    const me = await meRes.json();
    if (!meRes.ok) {
      showError(me.error || 'Unable to verify session.');
      return;
    }

    if (!me.authorized) {
      authGate.classList.add('hidden');
      appShell.classList.add('hidden');
      pendingEmail.textContent = me.email || user.email || '';
      pendingGate.classList.remove('hidden');
      return;
    }

    // Authorized family member! Also verify own Firestore record via Web SDK
    const myEmail = (me.email || user.email || '').toLowerCase();
    try {
      await getDoc(doc(db, 'familyMembers', myEmail));
    } catch (fsErr) {
      handleFirestoreError(fsErr, OperationType.GET, `familyMembers/${myEmail}`);
    }

    authGate.classList.add('hidden');
    pendingGate.classList.add('hidden');
    appShell.classList.remove('hidden');

    if (me.role === 'admin') {
      familyModalBtn.classList.remove('hidden');
      // Realtime Firestore listener for Family Access allowlist (admin only)
      const q = query(collection(db, 'familyMembers'), orderBy('createdAt', 'asc'));
      adminUnsub = onSnapshot(
        q,
        (snap) => {
          renderFamilyMembers(snap.docs.map((d) => d.data()));
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'familyMembers');
        }
      );
    }

    if (!viewerStarted) {
      viewerStarted = true;
      const dataRes = await apiFetch(`/api/assets/site_data.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!dataRes.ok) throw new Error('Could not load estate terrain metadata.');
      const siteData = await dataRes.json();
      const ver = encodeURIComponent(siteData.asset_version || 'rol443-v6');
      const fetchProtectedJson = async (path) => {
        try {
          const r = await apiFetch(path, { cache: 'no-store' });
          return r.ok ? await r.json() : null;
        } catch (_e) {
          return null;
        }
      };
      const [satUrl, demAoUrl, rodalesUrl, researchData] = await Promise.all([
        fetchProtectedBlobUrl(`/api/assets/sat_hd.jpg?v=${ver}`),
        fetchProtectedBlobUrl(`/api/assets/dem_ao.png?v=${ver}`),
        fetchProtectedBlobUrl(`/api/assets/rodales_official.png?v=${ver}`),
        fetchProtectedJson(`/api/assets/research_library.json?v=${ver}`),
      ]);
      startPbrViewer(siteData, satUrl, demAoUrl, rodalesUrl, researchData);
    }
  } catch (err) {
    console.error('Portal boot error:', err);
    showError(err.message || 'Could not load the estate viewer.');
    authGate.classList.remove('hidden');
  }
});
