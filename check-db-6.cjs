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
  const docRef = doc(db, 'farm', 'milk_sales');
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    const data = snap.data();
    const sales = data.data || [];
    const todaySales = sales.filter(s => s.date === "2026-07-04" || s.date === "2026-07-05");
    console.log(`Found ${todaySales.length} records for July 4/5`);
    console.log(todaySales.map(t => `${t.date}: ${t.customerId}, ${t.totalMilk}, ${t.amount}`));
  } else {
    console.log('No data found');
  }
}
check().then(() => deleteApp(app)).catch(console.error);
