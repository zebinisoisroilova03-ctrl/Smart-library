import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-app.js";
import { getDatabase, ref, onValue, set } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBuYxlZl7SeOhzDrsr49mgLEuXl4ptI2YQ",
  authDomain: "smart-library-system-19d93.firebaseapp.com",
  databaseURL: "https://smart-library-system-19d93-default-rtdb.firebaseio.com",
  projectId: "smart-library-system-19d93",
  storageBucket: "smart-library-system-19d93.firebasestorage.app",
  messagingSenderId: "29853881844",
  appId: "1:29853881844:web:8567025e9a2cf94641d5a1",
  measurementId: "G-4D2S1F2EEH"
};

// Firebase init
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM elements ---
  const tempEl = document.getElementById('temp');
  const ldrEl = document.getElementById('ldr');
  const fanEl = document.getElementById('fan');
  const ledEl = document.getElementById('led');
  const dbStatus = document.getElementById('db-status');
  const dbInfo = document.getElementById('db-info');

  const ledOnBtn = document.getElementById('ledOn');
  const ledOffBtn = document.getElementById('ledOff');
  const ledAutoBtn = document.getElementById('ledAuto');

  const recordsBody = document.getElementById('records-body');

  // --- Paths ---
  const ROOM_PATH = '/rooms/room1';
  const RECORDS_PATH = '/library/records';
  const LED_CONTROL_PATH = '/controls/led';
  const LED_MANUAL_PATH = '/controls/led_manual';

  // --- Room snapshot listener ---
  onValue(ref(db, ROOM_PATH), (snap) => {
    if (!snap.exists()) {
      dbStatus.textContent = 'No data';
      return;
    }
    const d = snap.val();
    tempEl.textContent = (d.temperature && d.temperature !== "N/A") ? Number(d.temperature).toFixed(2) : 'N/A';
    ldrEl.textContent = d.ldr ?? '—';
    fanEl.textContent = d.fan ? 'On' : 'Off';
    ledEl.textContent = d.led ? 'On' : 'Off';
    dbStatus.textContent = 'OK';
    dbInfo.textContent = 'Last update: ' + (d.ts ? new Date(Number(d.ts)).toLocaleString() : 'unknown');
  });

  // --- LED buttons ---
  ledOnBtn.onclick = async () => {
    await set(ref(db, LED_CONTROL_PATH), true);
    await set(ref(db, LED_MANUAL_PATH), true); // manual lock
    ledEl.textContent = 'On';
  };
  ledOffBtn.onclick = async () => {
    await set(ref(db, LED_CONTROL_PATH), false);
    await set(ref(db, LED_MANUAL_PATH), true); // manual lock
    ledEl.textContent = 'Off';
  };
  ledAutoBtn.onclick = async () => {
    await set(ref(db, LED_MANUAL_PATH), false); // allow LDR control
  };

  // --- Records listener ---
  onValue(ref(db, RECORDS_PATH), (snap) => {
    recordsBody.innerHTML = '';
    if (!snap.exists()) return;

    const items = snap.val();
    const arr = Object.keys(items).map(k => ({k, v: items[k]}));
    arr.sort((a,b) => (Number(a.v.ts) || Number(a.k)) - (Number(b.v.ts) || Number(b.k)));

    const rows = [];
    for (let i=0; i < arr.length; i++) {
      const cur = arr[i].v;
      const curTs = Number(cur.ts) || Number(arr[i].k);
      if (cur.type === 'USER') {
        let pairedBook = '';
        let pairedTs = curTs;
        if (i+1 < arr.length) {
          const next = arr[i+1].v;
          const nextTs = Number(next.ts) || Number(arr[i+1].k);
          if (next.type === 'BOOK' && Math.abs(nextTs - curTs) <= 10000) {
            pairedBook = next.label || '';
            pairedTs = nextTs;
            i++; // skip next
          }
        }
        rows.push({user: cur.label || '', book: pairedBook, ts: pairedTs});
      } else if (cur.type === 'BOOK') {
        rows.push({user: '', book: cur.label || '', ts: curTs});
      } else {
        rows.push({user:'', book: cur.label || '', ts: curTs});
      }
    }

    rows.reverse();
    rows.slice(0,20).forEach(r => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${r.user}</td><td>${r.book}</td><td>${r.ts ? new Date(Number(r.ts)).toLocaleString() : ''}</td>`;
      recordsBody.appendChild(tr);
    });
  });

});
