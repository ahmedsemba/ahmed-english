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
const installOutput = document.getElementById("totalInstallClicks");

function showCount(element, value) {
  if (!element || !Number.isFinite(value)) return;
  element.textContent = new Intl.NumberFormat("ar-EG").format(value);
  element.dataset.loaded = "true";
}

async function loadCount(ref, element, label) {
  if (!element) return;
  try {
    const snapshot = await getDoc(ref);
    showCount(element, snapshot.exists() ? Number(snapshot.data().total || 0) : 0);
  } catch (error) {
    console.warn(label + " unavailable:", error);
    element.textContent = "غير متاح مؤقتًا";
  }
}

async function countVisit() {
  if (!output) return;
  try {
    // Atomic increment: each homepage load adds exactly one visit.
    await setDoc(counterRef, {
      total: increment(1),
      updatedAt: serverTimestamp()
    }, { merge: true });
    await loadCount(counterRef, output, "Visitor counter");
  } catch (error) {
    console.warn("Visitor counter unavailable:", error);
    output.textContent = "غير متاح مؤقتًا";
    output.setAttribute("aria-label", "عداد الزيارات غير متاح مؤقتًا");
  }
}

async function countInstallButtonClick() {
  if (!installOutput) return;
  try {
    await setDoc(counterRef, {
      installClicks: increment(1),
      updatedAt: serverTimestamp()
    }, { merge: true });
    const snapshot = await getDoc(counterRef);
    if (snapshot.exists()) showCount(installOutput, Number(snapshot.data().installClicks || 0));
  } catch (error) {
    console.warn("Install click counter unavailable:", error);
    installOutput.textContent = "غير متاح مؤقتًا";
  }
}

const installButton = document.getElementById("installBtn");
if (installButton) {
  installButton.addEventListener("click", countInstallButtonClick);
}

countVisit();
loadCount(counterRef, installOutput, "Install click counter").then(async () => {
  try {
    const snapshot = await getDoc(counterRef);
    if (snapshot.exists()) showCount(installOutput, Number(snapshot.data().installClicks || 0));
  } catch (error) {
    console.warn("Install click counter unavailable:", error);
  }
});
