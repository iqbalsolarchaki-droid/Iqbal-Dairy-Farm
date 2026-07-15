const { initializeApp, deleteApp } = require('firebase/app');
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
    let milkSales = data.milkSales || [];
    let milkLogs = data.milkLogs || [];

    // Let's check if they exist in the new docs
    const salesSnap = await getDoc(doc(db, 'farm', 'milk_sales'));
    if (salesSnap.exists()) {
       const salesData = salesSnap.data().data;
       if (salesData && salesData.length > 0) milkSales = salesData;
    }

    const logsSnap = await getDoc(doc(db, 'farm', 'milk_logs'));
    if (logsSnap.exists()) {
       const logsData = logsSnap.data().data;
       if (logsData && logsData.length > 0) milkLogs = logsData;
    }

    if (milkSales.length > 0 || milkLogs.length > 0) {
        await setDoc(doc(db, 'farm', 'milk_sales'), { data: milkSales });
        await setDoc(doc(db, 'farm', 'milk_logs'), { data: milkLogs });
        console.log("Saved milk_sales and milk_logs to separate docs");
        
        delete data.milkSales;
        delete data.milkLogs;
        await setDoc(docRef, data);
        console.log("Removed from main_state");
    }
  } else {
    console.log('No data found');
  }
}
check().then(() => deleteApp(app)).catch(console.error);
