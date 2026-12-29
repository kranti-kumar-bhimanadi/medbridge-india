import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { HOSPITALS_SEED, TREATMENTS_SEED } from './src/data/seedCatalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
try {
  process.loadEnvFile?.(path.join(__dirname, '.env'));
} catch (err) {
  if (err?.code !== 'ENOENT') throw err;
}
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

function detectCity(normalized) {
  const cityRules = [
    { city: 'Hyderabad', keys: ['hyderabad', 'hydaerbad', 'hyderbad', 'hyderabd', 'hyd', 'aig'] },
    { city: 'Bengaluru', keys: ['bengaluru', 'bangalore', 'bengalore', 'banglore', 'blr'] },
    { city: 'Chennai', keys: ['chennai', 'chenai', 'madras', 'maa'] },
    { city: 'Mumbai', keys: ['mumbai', 'mumbay', 'bombay', 'bom'] },
    { city: 'Gurugram (Delhi NCR)', keys: ['delhi', 'deli', 'gurugram', 'gurgaon', 'ncr'] },
  ];
  for (const r of cityRules) {
    if (r.keys.some((k) => normalized.includes(k))) return r.city;
  }
  return null;
}

function findMatchingTreatments(q) {
  const normalized = q.replace(/\s+/g, ' ').trim();
  const compact = q.replace(/\s+/g, '');
  const city = detectCity(normalized);

  const specialtyRules = [
    {
      label: 'Neurosurgery',
      match: () =>
        compact.includes('neuro') ||
        normalized.includes('brain') ||
        normalized.includes('spine') ||
        normalized.includes('skull'),
      filter: (t) => t.category === 'Neurosurgery',
    },
    {
      label: 'Transplant',
      match: () =>
        normalized.includes('transplant') || normalized.includes('liver'),
      filter: (t) => t.category === 'Transplant',
    },
    {
      label: 'Orthopedics',
      match: () =>
        normalized.includes('knee') ||
        normalized.includes('ortho') ||
        normalized.includes('joint') ||
        normalized.includes('hip') ||
        normalized.includes('elbow'),
      filter: (t) => t.category === 'Orthopedics',
    },
    {
      label: 'Robotic Surgery',
      match: () => normalized.includes('robotic'),
      filter: (t) =>
        t.name.toLowerCase().includes('robotic') ||
        t.description.toLowerCase().includes('robotic'),
    },
    {
      label: 'Cardiac',
      match: () =>
        normalized.includes('cardio') ||
        normalized.includes('cardiac') ||
        normalized.includes('heart') ||
        normalized.includes('bypass') ||
        normalized.includes('valve'),
      filter: (t) => t.category === 'Cardiac',
    },
    {
      label: 'Oncology',
      match: () =>
        normalized.includes('cancer') ||
        normalized.includes('oncology') ||
        normalized.includes('tumor'),
      filter: (t) => t.category === 'Oncology',
    },
    {
      label: 'Gynecology & Fertility',
      match: () =>
        normalized.includes('ivf') ||
        normalized.includes('fertility') ||
        normalized.includes('gynec') ||
        normalized.includes('gynoc') ||
        normalized.includes('gynaec') ||
        normalized.includes('obgyn') ||
        normalized.includes('obstetric') ||
        normalized.includes('maternity'),
      filter: (t) => t.category === 'Fertility & IVF',
    },
    {
      label: 'Dental & Cosmetic',
      match: () =>
        normalized.includes('dental') ||
        normalized.includes('dentist') ||
        normalized.includes('tooth') ||
        normalized.includes('teeth') ||
        normalized.includes('implant'),
      filter: (t) => t.category === 'Dental & Cosmetic',
    },
  ];

  const matchedRule = specialtyRules.find((r) => r.match());
  if (matchedRule) {
    const specHits = TREATMENTS_SEED.filter(matchedRule.filter);
    if (city) {
      const cityAndSpec = specHits.filter((t) => t.city === city);
      if (cityAndSpec.length > 0) return { matches: cityAndSpec, note: null };
      return {
        matches: specHits,
        note: `We don't currently list a ${matchedRule.label} specialist in ${city}, so here are our top ${matchedRule.label} specialists in India:`,
      };
    }
    if (specHits.length > 0) return { matches: specHits, note: null };
  }

  if (city) {
    const cityHits = TREATMENTS_SEED.filter((t) => t.city === city);
    if (cityHits.length > 0) return { matches: cityHits, note: null };
  }

  const direct = TREATMENTS_SEED.filter(
    (t) =>
      normalized.includes(t.doctorName.toLowerCase()) ||
      normalized.includes(t.hospitalName.toLowerCase()) ||
      normalized.includes(t.city.toLowerCase()) ||
      normalized.includes(t.category.toLowerCase())
  );
  return { matches: direct, note: null };
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

async function searchWikipediaParallel(query) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      query
    )}&format=json&srlimit=3`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'MedBridgeIndia/1.0 (https://medbridge-india.cloud.run)' },
    });
    clearTimeout(timer);
    if (!resp.ok) return [];
    const data = await resp.json();
    const items = data?.query?.search || [];
    return items.map((item) => ({
      title: decodeHtmlEntities(item.title),
      snippet: decodeHtmlEntities(String(item.snippet || '').replace(/<[^>]+>/g, '')).trim(),
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
    }));
  } catch {
    return [];
  }
}

async function searchGooglePlacesHospitals(query) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey || !query) return { places: [], error: null };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.websiteUri,places.nationalPhoneNumber,places.googleMapsUri',
      },
      body: JSON.stringify({
        textQuery: query,
        pageSize: 5,
      }),
    });
    clearTimeout(timer);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return { places: [], error: data?.error?.message || `Places API (${resp.status})` };
    }
    const places = (data?.places || []).map((p) => ({
      id: p.id,
      name: p.displayName?.text || 'Hospital',
      address: p.formattedAddress || '',
      rating: p.rating ?? null,
      reviewCount: p.userRatingCount ?? 0,
      website: p.websiteUri || null,
      phone: p.nationalPhoneNumber || null,
      mapsUrl: p.googleMapsUri || null,
    }));
    places.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return { places, error: null };
  } catch (err) {
    return { places: [], error: err.message || 'Places lookup failed' };
  }
}

async function buildConciergeReply(message) {
  const raw = String(message || '').trim();
  const q = raw.toLowerCase();

  // Run catalog search, live Google Places hospital search, and Wikipedia reference search in parallel
  const [catalogResult, placesResult, webResults] = await Promise.all([
    Promise.resolve(findMatchingTreatments(q)),
    searchGooglePlacesHospitals(`${raw} hospital India`),
    searchWikipediaParallel(`${raw} India hospital medical`),
  ]);

  const { matches, note } = catalogResult;
  const livePlaces = (placesResult?.places || []).slice(0, 3);
  const webSources = webResults.slice(0, 2);

  if (matches.length > 0) {
    const primary = matches[0];
    const primaryHospital = HOSPITALS_SEED.find((h) => h.id === primary.hospitalId);
    const lines = matches.slice(0, 3).map((t) => {
      const hosp = HOSPITALS_SEED.find((h) => h.id === t.hospitalId);
      const nights = (t.stayDaysHospital || 5) + (t.recoveryDaysHotel || 10);
      const estAllIn = t.indiaCostUsd + 1400 + nights * 85;
      return `• ${t.doctorName} (${t.doctorTitle}) — ${t.hospitalName}, ${t.city}\n  Procedure: ${t.name} ($${t.indiaCostUsd.toLocaleString()} surgery | ~$${estAllIn.toLocaleString()} est. all-in)\n  Intl. Desk / PA: ${hosp?.internationalDeskPhone || ''}`;
    });

    const placesNote =
      livePlaces.length > 0
        ? `\n\nLive Google-Rated Hospitals Nearby:\n${livePlaces
            .map(
              (p) =>
                `• ${p.name}${p.rating ? ` (★ ${p.rating} from ${p.reviewCount} Google reviews)` : ''} — ${p.address}${p.phone ? ` | ${p.phone}` : ''}`
            )
            .join('\n')}`
        : '';

    const webNote =
      webSources.length > 0
        ? `\n\nReference (${webSources[0].title}): ${webSources[0].snippet}...`
        : '';

    const header = note || 'Here are the top specialist & hospital matches for your query:';
    return {
      reply: `${header}\n\n${lines.join('\n\n')}${placesNote}${webNote}\n\nYou can book a direct virtual consultation or customize your full flight + Ola/Uber/Rapido + hotel + food trip below.`,
      hospitalLink: primaryHospital?.website || null,
      hospitalName: primaryHospital?.name || primary.hospitalName,
      deskPhone: primaryHospital?.internationalDeskPhone || null,
      livePlaces,
      webSources,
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
    q.includes('cab') ||
    q.includes('road') ||
    q.includes('taxi') ||
    q.includes('airport')
  ) {
    return {
      reply: `We coordinate door-to-door ground transport in India with both budget-saving and high-rated options:\n\n• Cheapest Option: Rapido / Ola Mini (~$8–$14/day) for short clinic & pharmacy trips.\n• High-Rated Comfort (★ 4.8+): Uber Premier / Hospital Sedan (~$18–$30 airport pickup, ~$15–$22/day).\n\nClick any partner below to book directly:`,
      webSources,
      partnerLinks: [
        { label: 'Rapido (Cheapest)', url: 'https://www.rapido.bike/' },
        { label: 'Ola Cabs', url: 'https://book.olacabs.com/' },
        { label: 'Uber Premier (★ 4.8+)', url: 'https://m.uber.com/' },
      ],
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
    q.includes('visa') ||
    q.includes('hotel') ||
    q.includes('stay') ||
    q.includes('food') ||
    q.includes('meal') ||
    q.includes('flight') ||
    q.includes('book') ||
    q.includes('appointment') ||
    q.includes('budget')
  ) {
    const visaOrWeb =
      webSources.length > 0
        ? `\n\nLive Info (${webSources[0].title}): ${webSources[0].snippet}...`
        : '';
    return {
      reply: `Here is your end-to-end India Care + Travel booking & savings guide (65–80% cheaper than US/UK surgery alone):\n\n• Flights: Compare Skyscanner / MakeMyTrip (budget) vs. Google Flights (best routes).\n• Cabs: Rapido / Ola Mini (cheapest) vs. Uber Premier ★ 4.8+ (comfort).\n• Hotels: MakeMyTrip Hotels (budget serviced suites) vs. Booking.com / Agoda (4★–5★ verified).\n• Food: Swiggy / Hospital Tiffin (cheapest) vs. Zomato / Dietician Menu (top-rated).\n• Appointments & Visa: Book a free pre-travel virtual consult & Hospital Visa Invitation Letter (e-Medical Visa).${visaOrWeb}\n\nUse the direct partner links below or open the Unified Planner for your exact End-to-End Trip Cost Conclusion:`,
      webSources,
      partnerLinks: [
        { label: 'Google Flights', url: 'https://www.google.com/travel/flights' },
        { label: 'Skyscanner', url: 'https://www.skyscanner.com/' },
        { label: 'MakeMyTrip Hotels', url: 'https://www.makemytrip.com/hotels/' },
        { label: 'Booking.com', url: 'https://www.booking.com/' },
        { label: 'Agoda Hotels', url: 'https://www.agoda.com/' },
        { label: 'Zomato Meals', url: 'https://www.zomato.com/' },
        { label: 'Swiggy Meals', url: 'https://www.swiggy.com/' },
        { label: 'Uber', url: 'https://m.uber.com/' },
        { label: 'Ola', url: 'https://book.olacabs.com/' },
        { label: 'Rapido', url: 'https://www.rapido.bike/' },
      ],
      consultAction: {
        type: 'book_virtual',
        treatmentId: 'aig-robotic-gi-hyd',
        label: 'Book Virtual Doctor Consult',
      },
      suggestedAction: {
        type: 'plan_treatment',
        treatmentId: 'aig-robotic-gi-hyd',
        label: 'Open End-to-End Budget Planner',
      },
    };
  }

  // Fallback: return live Google Places + live web search results if found!
  if (livePlaces.length > 0 || webSources.length > 0) {
    const placesText = livePlaces.length
      ? `Live Google-Rated Hospitals:\n${livePlaces
          .map(
            (p) =>
              `• ${p.name}${p.rating ? ` (★ ${p.rating} / ${p.reviewCount} reviews)` : ''} — ${p.address}${p.phone ? ` | ${p.phone}` : ''}`
          )
          .join('\n')}`
      : '';
    const summaryLines = webSources
      .map((s) => `• ${s.title}: ${s.snippet}...`)
      .join('\n\n');
    const combined = [placesText, summaryLines].filter(Boolean).join('\n\n');
    return {
      reply: `Here is what I found from live search for "${raw}":\n\n${combined}\n\nWant to compare accredited Indian hospitals or estimate your full surgery + flight + hotel budget?`,
      livePlaces,
      webSources,
      suggestedAction: {
        type: 'open_planner',
        label: 'Open Unified Care & Budget Planner',
      },
    };
  }

  return {
    reply: `Welcome to MedBridge India! Try asking for a specialty, doctor, or hospital—for example:\n• "Best orthopedic in Hyderabad"\n• "Neurosurgeon in Mumbai or Hyderabad"\n• "Robotic surgery or transplant at AIG Hospitals Hyderabad"\n• "3-day trip from Ireland to India"`,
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

app.post('/api/places/hospitals', async (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  if (!query || query.length > 200) {
    return res.status(400).json({ error: 'query (1-200 chars) required.' });
  }
  const { places, error } = await searchGooglePlacesHospitals(`${query} hospital India`);
  if (error) return res.status(502).json({ error, places: [] });
  return res.json({ places });
});

app.post('/api/concierge', async (req, res) => {
  const { message } = req.body || {};
  const result = await buildConciergeReply(message);
  res.json(result);
});

async function verifyBearerUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) throw new Error('Missing Authorization Bearer token');
  const adminApp = getApps()[0];
  if (!adminApp) throw new Error('Firebase Admin not initialized');
  return await getAdminAuth(adminApp).verifyIdToken(token);
}

app.post('/api/travel-plans', async (req, res) => {
  try {
    if (!adminDb) return res.status(503).json({ error: 'Database unavailable' });
    const decoded = await verifyBearerUser(req);
    const payload = { ...(req.body || {}), ownerId: decoded.uid, createdAt: new Date().toISOString() };
    const docRef = await adminDb.collection('travelPlans').add(payload);
    res.json({ id: docRef.id, ok: true });
  } catch (err) {
    console.error('Save travel plan error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/appointments', async (req, res) => {
  try {
    if (!adminDb) return res.status(503).json({ error: 'Database unavailable' });
    const decoded = await verifyBearerUser(req);
    const payload = { ...(req.body || {}), ownerId: decoded.uid, createdAt: new Date().toISOString() };
    const docRef = await adminDb.collection('appointments').add(payload);
    res.json({ id: docRef.id, ok: true });
  } catch (err) {
    console.error('Save appointment error:', err);
    res.status(400).json({ error: err.message });
  }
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
