import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  getDocs,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  BriefcaseMedical,
  Building2,
  CheckCircle2,
  ExternalLink,
  LogIn,
  LogOut,
  Plane,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import HospitalExplorer from './components/HospitalExplorer';
import VirtualAppointmentModal from './components/VirtualAppointmentModal';
import TravelPlanner from './components/TravelPlanner';
import MyCareTrips from './components/MyCareTrips';
import CareChatbot from './components/CareChatbot';
import GuidedTour from './components/GuidedTour';
import { HOSPITALS_SEED, TREATMENTS_SEED } from './data/seedCatalog';
import { SUPPORTED_CURRENCIES, formatMoney } from './utils/currency';

export default function App() {
  const [activeTab, setActiveTab] = useState('explore');
  const [currency, setCurrency] = useState('USD');
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const [needsBrowserSignIn, setNeedsBrowserSignIn] = useState(false);

  const [hospitals, setHospitals] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [appointments, setAppointments] = useState([]);
  const [travelPlans, setTravelPlans] = useState([]);

  const [consultContext, setConsultContext] = useState(null);
  const [plannerContext, setPlannerContext] = useState({
    treatment: null,
    hospital: null,
    presetRoadPlanId: null,
    presetHotelTierId: null,
    presetCabinClass: null,
  });
  const [toast, setToast] = useState('');

  // Normalize 127.0.0.1 -> localhost on load for Firebase Auth compatibility
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.hostname === '127.0.0.1') {
      url.hostname = 'localhost';
      window.location.replace(url.toString());
    }
  }, []);

  // Load public hospitals & treatments catalog from Firestore (seeding via backend if empty)
  useEffect(() => {
    let mounted = true;
    async function loadCatalog() {
      try {
        let hospSnap = await getDocs(collection(db, 'hospitals'));
        let treatSnap = await getDocs(collection(db, 'treatments'));

        if (hospSnap.empty || treatSnap.empty) {
          await fetch('/api/seed', { method: 'POST' }).catch(() => {});
          hospSnap = await getDocs(collection(db, 'hospitals'));
          treatSnap = await getDocs(collection(db, 'treatments'));
        }

        if (!mounted) return;
        setHospitals(
          hospSnap.empty
            ? HOSPITALS_SEED
            : hospSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        );
        setTreatments(
          treatSnap.empty
            ? TREATMENTS_SEED
            : treatSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        );
      } catch (err) {
        console.warn('Falling back to bundled catalog:', err.message);
        if (mounted) {
          setHospitals(HOSPITALS_SEED);
          setTreatments(TREATMENTS_SEED);
        }
      } finally {
        if (mounted) setLoadingCatalog(false);
      }
    }
    loadCatalog();
    return () => {
      mounted = false;
    };
  }, []);

  // Gate private Firestore listeners inside onAuthStateChanged
  useEffect(() => {
    let unsubAppts = null;
    let unsubPlans = null;

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      unsubAppts?.();
      unsubPlans?.();
      unsubAppts = null;
      unsubPlans = null;

      if (!currentUser) {
        setAppointments([]);
        setTravelPlans([]);
        return;
      }

      const apptQuery = query(
        collection(db, 'appointments'),
        where('ownerId', '==', currentUser.uid)
      );
      unsubAppts = onSnapshot(
        apptQuery,
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setAppointments(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')
      );

      const planQuery = query(
        collection(db, 'travelPlans'),
        where('ownerId', '==', currentUser.uid)
      );
      unsubPlans = onSnapshot(
        planQuery,
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setTravelPlans(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'travelPlans')
      );
    });

    return () => {
      unsubAuth();
      unsubAppts?.();
      unsubPlans?.();
    };
  }, []);

  async function handleSignIn() {
    setAuthError('');
    setNeedsBrowserSignIn(false);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err?.message || String(err);
      if (
        msg.includes('popup-blocked') ||
        msg.includes('popup-closed-by-user') ||
        msg.includes('cancelled-popup-request') ||
        msg.includes('unauthorized-domain')
      ) {
        setNeedsBrowserSignIn(true);
        setAuthError(
          'Popup sign-in was blocked in this frame. Open in a standalone browser tab to sign in.'
        );
      } else {
        setAuthError('Sign-in failed. Please try again.');
      }
    }
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <BriefcaseMedical className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                MedBridge India
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Medical, Surgery & Travel Concierge
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'explore'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              Hospitals & Budget Plans
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('travel')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'travel'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Plane className="h-3.5 w-3.5" />
              Unified Care & Travel Planner
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('trips')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'trips'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              My Care & Trips
              {(appointments.length > 0 || travelPlans.length > 0) && (
                <span className="rounded-full bg-teal-700 px-1.5 py-0.5 text-[10px] text-white">
                  {appointments.length + travelPlans.length}
                </span>
              )}
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <select
              aria-label="Display Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-xs focus:border-teal-600 focus:outline-none"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
            <GuidedTour onNavigateTab={setActiveTab} />
            {user ? (
              <div className="flex items-center gap-2.5">
                <span className="hidden text-xs font-medium text-slate-600 sm:inline">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={signOutUser}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-800"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Visual Hero Banner */}
      {activeTab === 'explore' && (
        <section className="border-b border-slate-200 bg-gradient-to-br from-teal-950 via-teal-900 to-slate-900 text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-12">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-100 backdrop-blur-sm">
                <ShieldCheck className="h-3.5 w-3.5" />
                NABH, JCI &amp; NABL Accredited • Medical Value Travel (MVT) India
              </span>
              <h1 className="mt-4 text-4xl font-normal tracking-tight text-white sm:text-5xl">
                World-class surgery in India, planned with flights, rides &
                recovery in one budget.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-teal-100/90 sm:text-base">
                See real hospital environments, robotic surgery suites, and
                transparent all-in budgets. Book a pre-travel virtual consultation,
                then bundle your flights, Ola, Uber &amp; Rapido rides, recovery
                hotel, therapeutic meals, and return trip home.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('travel')}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-teal-950 shadow-sm transition hover:bg-teal-50"
                >
                  <Plane className="h-4 w-4" />
                  Build My Medical + Travel Budget
                </button>
                <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs text-teal-100">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  End-to-end plans from ~{formatMoney(5900, currency)}
                </div>
              </div>
            </div>

            <div className="relative lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-white/15 shadow-2xl">
                <img
                  src="/images/hero-care.jpg"
                  alt="Happy international couple speaking with an Indian specialist in a sunlit hospital atrium"
                  className="h-64 w-full object-cover sm:h-80"
                />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2.5 text-center text-[11px] font-medium text-teal-100">
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div className="text-sm font-bold text-white">Flights + Visa</div>
                  Origin to Return Home
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div className="text-sm font-bold text-white">Ola, Uber &amp; Rapido</div>
                  Door-to-Door Rides
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div className="text-sm font-bold text-white">Hotels &amp; Food</div>
                  Full Recovery Stay
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Auth Banner if popup blocked */}
      {authError && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <span>{authError}</span>
            {needsBrowserSignIn && (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-teal-800 underline"
              >
                Open in Browser to Sign In
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {activeTab === 'explore' && (
          <HospitalExplorer
            hospitals={hospitals}
            treatments={treatments}
            loadingCatalog={loadingCatalog}
            currency={currency}
            onBookVirtual={(treatment, hospital) =>
              setConsultContext({ treatment, hospital })
            }
            onPlanTravel={(treatment, hospital, presets = {}) => {
              setPlannerContext({
                treatment,
                hospital,
                presetRoadPlanId: presets.roadPlanId || null,
                presetHotelTierId: presets.hotelTierId || null,
                presetCabinClass: presets.cabinClass || null,
              });
              setActiveTab('travel');
            }}
          />
        )}

        {activeTab === 'travel' && (
          <TravelPlanner
            hospitals={hospitals}
            treatments={treatments}
            currency={currency}
            initialTreatment={plannerContext.treatment}
            initialHospital={plannerContext.hospital}
            presetRoadPlanId={plannerContext.presetRoadPlanId}
            presetHotelTierId={plannerContext.presetHotelTierId}
            presetCabinClass={plannerContext.presetCabinClass}
            user={user}
            onBookVirtual={(treatment, hospital) =>
              setConsultContext({ treatment, hospital })
            }
            onSaved={() => {
              showToast('Travel & recovery plan saved to My Care & Trips!');
              setActiveTab('trips');
            }}
          />
        )}

        {activeTab === 'trips' && (
          <MyCareTrips
            user={user}
            appointments={appointments}
            travelPlans={travelPlans}
            onSignIn={handleSignIn}
            onExplore={() => setActiveTab('explore')}
          />
        )}
      </main>

      {/* Virtual Appointment Modal */}
      {consultContext && (
        <VirtualAppointmentModal
          treatment={consultContext.treatment}
          hospital={consultContext.hospital}
          user={user}
          onClose={() => setConsultContext(null)}
          onBooked={() => {
            setConsultContext(null);
            showToast('Virtual consultation scheduled!');
            setActiveTab('trips');
          }}
        />
      )}

      {/* Care & Budget AI Chatbot */}
      <CareChatbot
        treatments={treatments}
        hospitals={hospitals}
        onBookVirtual={(treatment, hospital) =>
          setConsultContext({ treatment, hospital })
        }
        onSelectTreatment={(treatment, hospital) => {
          setPlannerContext({
            treatment,
            hospital,
            presetRoadPlanId: null,
            presetHotelTierId: null,
            presetCabinClass: null,
          });
          setActiveTab('travel');
        }}
        onOpenPlanner={() => setActiveTab('travel')}
      />
    </div>
  );
}
