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
    
    const dates = {};
    sales.forEach(s => {
       dates[s.date] = (dates[s.date] || 0) + 1;
    });
    console.log("Sales count by date:", dates);
  } else {
    console.log('No data found');
  }
}
check().then(() => deleteApp(app)).catch(console.error);
