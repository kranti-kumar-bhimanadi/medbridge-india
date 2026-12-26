import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { HOSPITALS_SEED, TREATMENTS_SEED } from './src/data/seedCatalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));

let adminDb = null;
try {
  const adminApp = getApps().length
    ? getApps()[0]
    : initializeApp({ projectId: firebaseConfig.projectId });
  adminDb = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
} catch (err) {
  console.warn('Firebase Admin initialization deferred:', err.message);
}

async function ensureCatalogSeeded() {
  if (!adminDb) return { seeded: false, reason: 'admin_unavailable' };
  const hospSnap = await adminDb.collection('hospitals').limit(1).get();
  const treatSnap = await adminDb.collection('treatments').limit(1).get();
  let seededCount = 0;

  if (hospSnap.empty) {
    const batch = adminDb.batch();
    for (const h of HOSPITALS_SEED) {
      batch.set(adminDb.collection('hospitals').doc(h.id), h);
      seededCount++;
    }
    await batch.commit();
  }

  if (treatSnap.empty) {
    const batch = adminDb.batch();
    for (const t of TREATMENTS_SEED) {
      batch.set(adminDb.collection('treatments').doc(t.id), t);
      seededCount++;
    }
    await batch.commit();
  }

  return { seeded: true, count: seededCount };
}

function buildConciergeReply(message) {
  const q = String(message || '').toLowerCase();

  // Match specific treatments or specialties
  const matchedTreatment = TREATMENTS_SEED.find(
    (t) =>
      q.includes(t.category.toLowerCase()) ||
      q.includes(t.name.toLowerCase()) ||
      q.includes(t.doctorName.toLowerCase()) ||
      (q.includes('heart') && t.category === 'Cardiac') ||
      (q.includes('bypass') && t.id.includes('cabg')) ||
      (q.includes('valve') && t.id.includes('tavr')) ||
      (q.includes('knee') && t.category === 'Orthopedics') ||
      (q.includes('spine') && t.category === 'Neurosurgery') ||
      (q.includes('cancer') && t.category === 'Oncology') ||
      (q.includes('tumor') && t.category === 'Oncology') ||
      (q.includes('liver') && t.category === 'Transplant') ||
      (q.includes('ivf') && t.category === 'Fertility & IVF') ||
      (q.includes('dental') && t.category === 'Dental & Cosmetic') ||
      (q.includes('implant') && t.category === 'Dental & Cosmetic')
  );

  if (matchedTreatment) {
    const totalNights =
      matchedTreatment.stayDaysHospital + matchedTreatment.recoveryDaysHotel;
    const estAllIn = matchedTreatment.indiaCostUsd + 1400 + totalNights * 85;
    const savings = matchedTreatment.usCostUsd - estAllIn;
    return {
      reply: `For **${matchedTreatment.name}** at **${matchedTreatment.hospitalName}** (${matchedTreatment.city}), the lead specialist is **${matchedTreatment.doctorName}** (${matchedTreatment.doctorTitle}, ${matchedTreatment.successRate} success rate).\n\n• **Surgery Package:** $${matchedTreatment.indiaCostUsd.toLocaleString()}\n• **Est. All-In Budget (Surgery + Flights + Ola/Uber + ${totalNights}d Stay):** ~$${estAllIn.toLocaleString()}\n• **Estimated Savings vs. US:** ~$${savings.toLocaleString()}`,
      suggestedAction: {
        type: 'plan_treatment',
        treatmentId: matchedTreatment.id,
        label: `Plan ${matchedTreatment.category} Trip`,
      },
    };
  }

  if (q.includes('ola') || q.includes('uber') || q.includes('rapido') || q.includes('road') || q.includes('taxi') || q.includes('airport')) {
    return {
      reply: `We coordinate door-to-door ground transport in India through **Uber Premier**, **Ola Prime / Care SUV**, and **Rapido**:\n\n• **Airport Pickup:** Meet-and-greet at DEL, BOM, MAA, or BLR International Arrivals (~$18–$30).\n• **Daily Hospital & Errand Rides:** Pre-planned Uber, Ola, and Rapido rides between your recovery hotel, hospital, and pharmacies (~$12–$22/day).\n• **Direct Partner Links:** In the Unified Planner, you can launch Uber, Ola, or Rapido directly to book your ride.`,
      suggestedAction: {
        type: 'open_planner',
        label: 'Open Travel & Road Planner',
      },
    };
  }

  if (q.includes('hotel') || q.includes('stay') || q.includes('food') || q.includes('meal') || q.includes('flight') || q.includes('budget')) {
    return {
      reply: `Every end-to-end budget covers your full trip from home and back:\n1. **Surgery & Hospital Stay:** $3,400 – $28,500 (65%–85% less than US/UK).\n2. **Round-Trip Flights:** ~$390 – $1,840 depending on origin & cabin.\n3. **Ola, Uber & Rapido Transfers:** ~$120 – $350 for airport + daily rides.\n4. **Recovery Hotel & Therapeutic Food:** $62–$165/night hotel + $14–$25/day meals.\n\nYou can book directly via **Google Flights, Skyscanner, MakeMyTrip, EaseMyTrip, Booking.com, Agoda, Uber, Ola, Rapido, and Zomato** inside the planner.`,
      suggestedAction: {
        type: 'open_planner',
        label: 'Customize My Budget',
      },
    };
  }

  if (q.includes('doctor') || q.includes('physician') || q.includes('virtual') || q.includes('consult') || q.includes('appointment')) {
    return {
      reply: `You can explore by **Famous Doctor** or **Famous Hospital** on the main page! Before flying to India, you can book a **Pre-Travel Virtual Consultation** (Google Meet, Zoom, or Hospital Tele-Portal) with specialists like **Dr. Naresh Trehan**, **Dr. M. R. Girinath**, **Dr. Vidyadhara S.**, or **Dr. Arvinder Singh Soin** to review your reports and get a medical visa invitation letter.`,
      suggestedAction: {
        type: 'open_explore',
        label: 'Browse Famous Doctors',
      },
    };
  }

  return {
    reply: `Welcome to **MedBridge India**! I can help you with:\n• **Surgery & Total Trip Budgets** (e.g., *"What is the budget for cardiac bypass or knee replacement?"*)\n• **Famous Doctors & Accredited Hospitals** across Delhi NCR, Mumbai, Chennai & Bengaluru\n• **Virtual Consultations** before you travel\n• **Flights, Ola/Uber Road Plans & Recovery Hotels** with direct partner booking links`,
    suggestedAction: {
      type: 'open_planner',
      label: 'Open Unified Planner',
    },
  };
}

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'medbridge-india' });
});

app.post('/api/seed', async (_req, res) => {
  try {
    const result = await ensureCatalogSeeded();
    res.json(result);
  } catch (err) {
    console.error('Seed error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/concierge', (req, res) => {
  const { message } = req.body || {};
  const result = buildConciergeReply(message);
  res.json(result);
});

const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, async () => {
  console.log(`MedBridge India listening on http://localhost:${port}`);
  try {
    await ensureCatalogSeeded();
  } catch (err) {
    console.warn('Startup catalog seed skipped:', err.message);
  }
});
