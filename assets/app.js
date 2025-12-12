// assets/app.js
// Unified Firebase + app helper for WealthMate

// ----- Step 1: Firebase SDKs -----
// Note: the HTML pages include the firebase SDK <script> tags BEFORE this file.
// This file assumes firebase (compat) is available via those scripts.

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBUj4f5iT83vjG_LW24klFCO8CFlOIqnuc",
  authDomain: "wealthmate-3ba2a.firebaseapp.com",
  databaseURL: "https://wealthmate-3ba2a-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "wealthmate-3ba2a",
  storageBucket: "wealthmate-3ba2a.firebasestorage.app",
  messagingSenderId: "16536694127",
  appId: "1:16536694127:web:068f9b121df173ecd6cc9a",
  measurementId: "G-LCN0HGRV56"
};

// initialize app only once
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();

// --- Auth helpers ---
async function signUp(email, password) {
  return auth.createUserWithEmailAndPassword(email, password);
}

async function signIn(email, password) {
  return auth.signInWithEmailAndPassword(email, password);
}

function signOutUser() {
  auth.signOut().then(() => {
    window.location.href = 'login.html';
  });
}

// show/hide logout button
auth.onAuthStateChanged(user => {
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.style.display = user ? 'inline-block' : 'none';

  const userEmailSpan = document.getElementById('userEmail');
  if (userEmailSpan) userEmailSpan.textContent = user ? user.email : '';
});

// protect a page: redirect to login if not authenticated
function protectPage(redirectTo = 'login.html') {
  auth.onAuthStateChanged(user => {
    if (!user) {
      window.location.href = redirectTo;
    }
  });
}

// ----- Income & Expenses write helpers -----
async function saveIncome({ total=0, tax=0, policy=0, loan=0 }) {
  const user = auth.currentUser;
  if (!user) throw new Error('User not logged in');

  const remaining = Number(total) - (Number(tax) + Number(policy) + Number(loan));
  const doc = {
    total: Number(total),
    tax: Number(tax),
    policy: Number(policy),
    loan: Number(loan),
    remaining: remaining,
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  };
  await db.collection('users').doc(user.uid).collection('income').add(doc);
  return doc;
}

async function saveExpenses({ electricity=0, milk=0, grocery=0, other=0 }) {
  const user = auth.currentUser;
  if (!user) throw new Error('User not logged in');

  const doc = {
    electricity: Number(electricity),
    milk: Number(milk),
    grocery: Number(grocery),
    other: Number(other),
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  };
  await db.collection('users').doc(user.uid).collection('expenses').add(doc);
  return doc;
}


// ----- Real-time listeners (for reports/dashboard) -----
// Call these functions from pages that want live updates.

function listenIncomeRealtime(onUpdate) {
  auth.onAuthStateChanged(user => {
    if (!user) return;
    return db.collection('users').doc(user.uid).collection('income')
      .orderBy('timestamp', 'desc')
      .onSnapshot(snapshot => {
        const arr = [];
        snapshot.forEach(d => arr.push({ id: d.id, ...d.data() }));
        onUpdate(arr);
      });
  });
}

function listenExpensesRealtime(onUpdate) {
  auth.onAuthStateChanged(user => {
    if (!user) return;
    return db.collection('users').doc(user.uid).collection('expenses')
      .orderBy('timestamp', 'desc')
      .onSnapshot(snapshot => {
        const arr = [];
        snapshot.forEach(d => arr.push({ id: d.id, ...d.data() }));
        onUpdate(arr);
      });
  });
}

// ----- Reports helper: compute totals from arrays -----
function computeTotals(incomes, expenses) {
  const totalIncome = incomes.reduce((s, x) => s + (Number(x.total) || 0), 0);
  const totalExpenses = expenses.reduce((s, x) => s + (Number(x.electricity)||0) + (Number(x.milk)||0) + (Number(x.grocery)||0) + (Number(x.other)||0), 0);
  const savings = totalIncome - totalExpenses;
  return { totalIncome, totalExpenses, savings };
}

// ----- Utility: export table to CSV -----
function exportTableToCSV(filename = 'wealthmate_export.csv') {
  const rows = [];
  // gather rows from reports table if present
  const table = document.getElementById('reportTable');
  if (!table) {
    alert('No report table to export');
    return;
  }
  for (let r of table.rows) {
    const cols = Array.from(r.cells).map(c => `"${c.innerText.replace(/"/g,'""')}"`);
    rows.push(cols.join(','));
  }
  const csv = rows.join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ----- Simple PDF export using window.print() approach -----
function exportReportToPDF() {
  // You can use print CSS to format; simplest: open print dialog
  window.print();
}

// ----- Helper: format timestamp to human date -----
function formatTimestamp(ts) {
  if (!ts) return '';
  if (ts.toDate) ts = ts.toDate();
  const d = new Date(ts);
  return d.toLocaleString();
}
// ✅ Show user info on navbar
auth.onAuthStateChanged(user => {
  const userEmail = document.getElementById("userEmail");
  const logoutBtn = document.getElementById("logoutBtn");

  if (user) {
    if (userEmail) userEmail.textContent = user.email;
    if (logoutBtn) logoutBtn.style.display = "inline-block";
  } else {
    if (userEmail) userEmail.textContent = "";
    if (logoutBtn) logoutBtn.style.display = "none";
  }
});

// ✅ Logout function
function signOutUser() {
  auth.signOut().then(() => {
    window.location.href = "login.html";
  });
}
