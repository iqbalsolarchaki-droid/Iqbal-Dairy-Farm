const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc, setDoc } = require('firebase/firestore');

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
    const today = "2026-07-04";
    const todaySales = sales.filter(s => s.date === today);
    console.log(`Found ${todaySales.length} milk sales for today (${today}).`);
  } else {
    console.log('No data found');
  }
}
check().catch(console.error);
