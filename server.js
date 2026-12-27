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
  const batch = adminDb.batch();
  let count = 0;

  for (const h of HOSPITALS_SEED) {
    batch.set(adminDb.collection('hospitals').doc(h.id), h, { merge: true });
    count++;
  }
  for (const t of TREATMENTS_SEED) {
    batch.set(adminDb.collection('treatments').doc(t.id), t, { merge: true });
    count++;
  }

  await batch.commit();
  return { seeded: true, count };
}

function findMatchingTreatments(q) {
  const normalized = q.replace(/\s+/g, ' ').trim();
  const compact = q.replace(/\s+/g, '');

  const keywordMap = [
    {
      match: () =>
        compact.includes('neuro') ||
        normalized.includes('brain') ||
        normalized.includes('spine') ||
        normalized.includes('skull'),
      filter: (t) => t.category === 'Neurosurgery',
    },
    {
      match: () =>
        normalized.includes('aig') || normalized.includes('hyderabad'),
      filter: (t) => t.hospitalId === 'aig-hyderabad',
    },
    {
      match: () =>
        normalized.includes('transplant') || normalized.includes('liver'),
      filter: (t) => t.category === 'Transplant',
    },
    {
      match: () => normalized.includes('robotic'),
      filter: (t) =>
        t.name.toLowerCase().includes('robotic') ||
        t.description.toLowerCase().includes('robotic'),
    },
    {
      match: () =>
        normalized.includes('cardiac') ||
        normalized.includes('heart') ||
        normalized.includes('bypass') ||
        normalized.includes('valve'),
      filter: (t) => t.category === 'Cardiac',
    },
    {
      match: () =>
        normalized.includes('knee') ||
        normalized.includes('ortho') ||
        normalized.includes('joint'),
      filter: (t) => t.category === 'Orthopedics',
    },
    {
      match: () =>
        normalized.includes('cancer') ||
        normalized.includes('oncology') ||
        normalized.includes('tumor'),
      filter: (t) => t.category === 'Oncology',
    },
    {
      match: () =>
        normalized.includes('ivf') || normalized.includes('fertility'),
      filter: (t) => t.category === 'Fertility & IVF',
    },
    {
      match: () =>
        normalized.includes('dental') || normalized.includes('implant'),
      filter: (t) => t.category === 'Dental & Cosmetic',
    },
  ];

  for (const rule of keywordMap) {
    if (rule.match()) {
      const hits = TREATMENTS_SEED.filter(rule.filter);
      if (hits.length > 0) return hits;
    }
  }

  return TREATMENTS_SEED.filter(
    (t) =>
      normalized.includes(t.doctorName.toLowerCase()) ||
      normalized.includes(t.hospitalName.toLowerCase()) ||
      normalized.includes(t.city.toLowerCase()) ||
      normalized.includes(t.category.toLowerCase())
  );
}

function buildConciergeReply(message) {
  const q = String(message || '').toLowerCase();
  const matches = findMatchingTreatments(q);

  if (matches.length > 0) {
    const primary = matches[0];
    const primaryHospital = HOSPITALS_SEED.find((h) => h.id === primary.hospitalId);
    const lines = matches.slice(0, 3).map((t) => {
      const hosp = HOSPITALS_SEED.find((h) => h.id === t.hospitalId);
      const nights = (t.stayDaysHospital || 5) + (t.recoveryDaysHotel || 10);
      const estAllIn = t.indiaCostUsd + 1400 + nights * 85;
      return `• ${t.doctorName} (${t.doctorTitle}) — ${t.hospitalName}, ${t.city}\n  Procedure: ${t.name} ($${t.indiaCostUsd.toLocaleString()} surgery | ~$${estAllIn.toLocaleString()} est. all-in)\n  Intl. Desk / PA: ${hosp?.internationalDeskPhone || ''}`;
    });

    return {
      reply: `Here are the top specialist & hospital matches for your query:\n\n${lines.join('\n\n')}\n\nYou can book a direct virtual consultation (Google Meet, Zoom, or Hospital Tele-Portal) or customize your full flight + Ola/Uber/Rapido + hotel + food trip below.`,
      hospitalLink: primaryHospital?.website || null,
      hospitalName: primaryHospital?.name || primary.hospitalName,
      deskPhone: primaryHospital?.internationalDeskPhone || null,
      suggestedAction: {
        type: 'plan_treatment',
        treatmentId: primary.id,
        label: `Plan Trip to ${primary.city}`,
      },
      consultAction: {
        type: 'book_virtual',
        treatmentId: primary.id,
        label: `Virtual Consult: ${primary.doctorName}`,
      },
    };
  }

  if (
    q.includes('ola') ||
    q.includes('uber') ||
    q.includes('rapido') ||
    q.includes('road') ||
    q.includes('taxi') ||
    q.includes('airport')
  ) {
    return {
      reply: `We coordinate door-to-door ground transport in India through Uber Premier, Ola Prime / Care SUV, and Rapido:\n\n• Airport Pickup: Meet-and-greet at DEL, BOM, MAA, BLR, or HYD International Arrivals (~$18–$30).\n• Daily Hospital & Errand Rides: Pre-planned Uber, Ola, and Rapido rides between your recovery hotel, hospital, and pharmacies (~$12–$22/day).\n• Direct Partner Links: Launch Uber, Ola, or Rapido directly from the Unified Planner.`,
      suggestedAction: {
        type: 'open_planner',
        label: 'Open Travel & Road Planner',
      },
    };
  }

  if (
    q.includes('ireland') ||
    q.includes('dublin') ||
    q.includes('uk') ||
    q.includes('london') ||
    q.includes('3 day') ||
    q.includes('3-day') ||
    q.includes('hotel') ||
    q.includes('stay') ||
    q.includes('food') ||
    q.includes('meal') ||
    q.includes('flight') ||
    q.includes('budget')
  ) {
    return {
      reply: `Yes—you can plan a complete end-to-end trip from Ireland (Dublin DUB) or the UK (London LHR / Manchester MAN) to India and back, including 3-day express diagnostic/robotic visits to AIG Hospitals, Hyderabad:\n\n1. Flights: Dublin/London -> Hyderabad (HYD) & return.\n2. Road Rides: Ola, Uber & Rapido from HYD airport to Gachibowli (~32 km).\n3. Recovery Hotel & Food: Select 3-Day Express (3 nights) + therapeutic meals.\n4. Direct Hospital & Partner Links: Book Virtual Consult + Google Flights, Skyscanner, MakeMyTrip, Booking.com, Uber, Ola & Rapido.`,
      suggestedAction: {
        type: 'plan_treatment',
        treatmentId: 'aig-robotic-gi-hyd',
        label: 'Plan 3-Day AIG Hyderabad Trip',
      },
    };
  }

  return {
    reply: `Welcome to MedBridge India! Try asking for a specialty, doctor, or hospital—for example:\n• "Neurosurgeon in Mumbai or Hyderabad"\n• "Robotic surgery or transplant at AIG Hospitals Hyderabad"\n• "3-day trip from Ireland to India"\n• "Budget for cardiac bypass or knee replacement"`,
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
