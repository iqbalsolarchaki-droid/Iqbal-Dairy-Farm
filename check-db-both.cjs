const { initializeApp, deleteApp } = require('firebase/app');
const { getFirestore, doc, getDoc } = require('firebase/firestore');

const firebaseConfig = {
  apiKey: "AIzaSyAC-Y-dbaql-fdQ30WaTA_dmJruHtlhWz8",
  authDomain: "dairyfarm-app-eb59e.firebaseapp.com",
  projectId: "dairyfarm-app-eb59e",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function check() {
  const docRef = doc(db, 'farm', 'main_state');
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    const data = snap.data();
    const sales = data.milkSales || [];
    const sales4 = sales.filter(s => s.date === "2026-07-04");
    const sales5 = sales.filter(s => s.date === "2026-07-05");
    console.log(`4th: ${sales4.length}, 5th: ${sales5.length}`);
  } else {
    console.log('No data found');
  }
}
check().then(() => deleteApp(app)).catch(console.error);
