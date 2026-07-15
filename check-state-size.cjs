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
    console.log("Total size roughly:", JSON.stringify(data).length);
    const keys = Object.keys(data);
    for (const key of keys) {
        console.log(`Key ${key} length:`, JSON.stringify(data[key]).length);
    }
  } else {
    console.log('No data found');
  }
}
check().then(() => deleteApp(app)).catch(console.error);
