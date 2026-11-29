import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, increment, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA3EUyPGWQXi3yEV50QYYCtCASKV-MEE5I",
  authDomain: "ahmed-elsayed-bf13d.firebaseapp.com",
  projectId: "ahmed-elsayed-bf13d",
  storageBucket: "ahmed-elsayed-bf13d.firebasestorage.app",
  messagingSenderId: "66067955169",
  appId: "1:66067955169:web:28330bd439b6fd4c73e6a0"
};

const app = initializeApp(firebaseConfig, "homepage-visitor-counter");
const db = getFirestore(app);
const counterRef = doc(db, "publicStats", "homepageVisits");
const output = document.getElementById("totalPlatformVisits");

function showCount(value) {
  if (!output || !Number.isFinite(value)) return;
  output.textContent = new Intl.NumberFormat("ar-EG").format(value);
  output.dataset.loaded = "true";
}

async function countVisit() {
  if (!output) return;
  try {
    // Atomic increment: each homepage load adds exactly one visit.
    await setDoc(counterRef, {
      total: increment(1),
      updatedAt: serverTimestamp()
    }, { merge: true });
    const snapshot = await getDoc(counterRef);
    if (snapshot.exists()) showCount(Number(snapshot.data().total));
  } catch (error) {
    console.warn("Visitor counter unavailable:", error);
    output.textContent = "غير متاح مؤقتًا";
    output.setAttribute("aria-label", "عداد الزيارات غير متاح مؤقتًا");
  }
}

countVisit();
