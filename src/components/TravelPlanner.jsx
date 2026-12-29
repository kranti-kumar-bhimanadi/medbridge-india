import React, { useMemo, useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import {
  Car,
  CheckCircle2,
  ExternalLink,
  Hotel,
  Loader2,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  Sparkles,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
} from '../firebase';
import { formatMoney } from '../utils/currency';

const ORIGIN_HUBS = [
  { country: 'Ireland', city: 'Dublin', airport: 'DUB', baseFlightUsd: 710 },
  { country: 'United Kingdom', city: 'London', airport: 'LHR', baseFlightUsd: 680 },
  { country: 'United Kingdom', city: 'Manchester', airport: 'MAN', baseFlightUsd: 705 },
  { country: 'United States', city: 'New York', airport: 'JFK', baseFlightUsd: 920 },
  { country: 'United Arab Emirates', city: 'Dubai', airport: 'DXB', baseFlightUsd: 290 },
  { country: 'Saudi Arabia', city: 'Riyadh', airport: 'RUH', baseFlightUsd: 340 },
  { country: 'Kenya', city: 'Nairobi', airport: 'NBO', baseFlightUsd: 540 },
  { country: 'Nigeria', city: 'Lagos', airport: 'LOS', baseFlightUsd: 790 },
  { country: 'Bangladesh', city: 'Dhaka', airport: 'DAC', baseFlightUsd: 195 },
  { country: 'Uzbekistan', city: 'Tashkent', airport: 'TAS', baseFlightUsd: 360 },
  { country: 'Australia', city: 'Sydney', airport: 'SYD', baseFlightUsd: 860 },
];

const CABIN_MULTIPLIER = {
  Economy: 1,
  'Premium Economy': 1.55,
  Business: 2.8,
};

const ROAD_PLANS = [
  {
    id: 'ola-uber-rapido-hybrid',
    provider: 'Ola, Uber & Rapido',
    airportPickupVehicle: 'Uber Premier / Ola Prime Sedan (AC)',
    hotelToHospitalDaily: 'Ola / Uber / Rapido Auto & Cab',
    dailyUsd: 12,
    airportUsd: 18,
    notes: 'Airport sedan meet-and-greet + fast Rapido/Ola/Uber rides for daily checkups & pharmacy runs.',
  },
  {
    id: 'uber-premier-comfort',
    provider: 'Uber & Rapido',
    airportPickupVehicle: 'Uber Premier (Extra Legroom)',
    hotelToHospitalDaily: 'Uber Premier + Rapido Companion',
    dailyUsd: 16,
    airportUsd: 22,
    notes: 'Priority airport Uber pickup + quick Rapido rides for family companions.',
  },
  {
    id: 'ola-wheelchair-care',
    provider: 'Ola & Rapido',
    airportPickupVehicle: 'Ola Accessible / Care SUV',
    hotelToHospitalDaily: 'Ola Care SUV + Rapido Errands',
    dailyUsd: 22,
    airportUsd: 30,
    notes: 'Low-step SUV for patient recovery + Rapido for quick companion errands.',
  },
];

const MEAL_PLANS = [
  {
    id: 'therapeutic-hotel',
    name: 'Doctor-Approved Recovery Meals',
    dailyUsd: 18,
    notes: 'Low-sodium, cardiac/post-op therapeutic meals served at your recovery hotel.',
  },
  {
    id: 'international-comfort',
    name: 'International, Halal & Vegan Concierge',
    dailyUsd: 25,
    notes: 'Custom continental, Middle Eastern, African, or vegan meals prepared fresh daily.',
  },
  {
    id: 'zomato-swiggy-flex',
    name: 'Flexible Kitchen + Zomato / Swiggy',
    dailyUsd: 14,
    notes: 'In-room kitchenette access plus curated Zomato & Swiggy delivery credits.',
  },
];

const HOTEL_TIERS = [
  {
    id: 'recovery-4star',
    tier: 'Recovery 4-Star Partner Hotel',
    hotelNameSuffix: 'MedStay Suites & Recovery',
    distanceToHospitalKm: 1.1,
    nightlyUsd: 75,
    amenities: 'Step-free access, therapeutic meal plan, nurse-on-call, Wi-Fi',
  },
  {
    id: 'wellness-5star',
    tier: '5-Star Wellness & Post-Op Sanctuary',
    hotelNameSuffix: 'Grand Taj / Oberoi Care Wing',
    distanceToHospitalKm: 1.8,
    nightlyUsd: 165,
    amenities: 'Private attendant bed, physiotherapy space, airport lounge escort',
  },
  {
    id: 'serviced-apt',
    tier: 'Serviced Family Medical Apartment',
    hotelNameSuffix: 'CareNest Serviced Residences',
    distanceToHospitalKm: 0.7,
    nightlyUsd: 62,
    amenities: '2-bedroom kitchen suite for patient + companion, laundry, 24/7 security',
  },
];

export default function TravelPlanner({
  hospitals,
  treatments,
  currency = 'USD',
  initialTreatment,
  initialHospital,
  presetRoadPlanId,
  presetHotelTierId,
  presetCabinClass,
  user,
  onSaved,
  onBookVirtual,
}) {
  const defaultTreatment = initialTreatment || treatments[0] || null;
  const [selectedTreatmentId, setSelectedTreatmentId] = useState(
    defaultTreatment?.id || ''
  );
  const [originIndex, setOriginIndex] = useState(0);
  const [passengers, setPassengers] = useState(2);
  const [cabinClass, setCabinClass] = useState(presetCabinClass || 'Economy');
  const [airline, setAirline] = useState('Air India / Emirates Partner');
  const [roadPlanId, setRoadPlanId] = useState(
    presetRoadPlanId || ROAD_PLANS[0].id
  );
  const [hotelTierId, setHotelTierId] = useState(
    presetHotelTierId || HOTEL_TIERS[0].id
  );
  const [mealPlanId, setMealPlanId] = useState(MEAL_PLANS[0].id);
  const [patientName, setPatientName] = useState(user?.displayName || '');

  const arrivalDefault = new Date(Date.now() + 14 * 86400000)
    .toISOString()
    .split('T')[0];
  const [arrivalDate, setArrivalDate] = useState(arrivalDefault);

  const selectedTreatment = useMemo(
    () =>
      treatments.find((t) => t.id === selectedTreatmentId) ||
      initialTreatment ||
      treatments[0],
    [treatments, selectedTreatmentId, initialTreatment]
  );

  const selectedHospital = useMemo(
    () =>
      hospitals.find((h) => h.id === selectedTreatment?.hospitalId) ||
      initialHospital ||
      hospitals[0],
    [hospitals, selectedTreatment, initialHospital]
  );

  const recommendedNights =
    (selectedTreatment?.stayDaysHospital || 5) +
    (selectedTreatment?.recoveryDaysHotel || 10);
  const [hotelNights, setHotelNights] = useState(recommendedNights);

  // Keep return date synced to arrivalDate + hotelNights
  const returnDate = useMemo(() => {
    const base = new Date(arrivalDate || arrivalDefault);
    base.setDate(base.getDate() + Number(hotelNights || 14));
    return base.toISOString().split('T')[0];
  }, [arrivalDate, hotelNights, arrivalDefault]);

  const origin = ORIGIN_HUBS[originIndex];
  const roadPlan = ROAD_PLANS.find((r) => r.id === roadPlanId) || ROAD_PLANS[0];
  const hotelTier = HOTEL_TIERS.find((h) => h.id === hotelTierId) || HOTEL_TIERS[0];
  const mealPlan = MEAL_PLANS.find((m) => m.id === mealPlanId) || MEAL_PLANS[0];

  const outboundFlightUsd = Math.round(
    origin.baseFlightUsd * CABIN_MULTIPLIER[cabinClass] * passengers
  );
  const returnFlightUsd = outboundFlightUsd;
  const localTransportUsd =
    roadPlan.airportUsd * 2 + roadPlan.dailyUsd * Math.max(hotelNights - 2, 2);
  const totalHotelUsd = hotelTier.nightlyUsd * hotelNights;
  const totalMealUsd = mealPlan.dailyUsd * hotelNights * passengers;
  const surgeryUsd = selectedTreatment?.indiaCostUsd || 0;
  const totalPackageUsd =
    surgeryUsd +
    outboundFlightUsd +
    returnFlightUsd +
    localTransportUsd +
    totalHotelUsd +
    totalMealUsd;
  const usSurgeryOnlyUsd = selectedTreatment?.usCostUsd || 0;
  const netSavingsUsd = Math.max(usSurgeryOnlyUsd - totalPackageUsd, 0);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsBrowserSignIn, setNeedsBrowserSignIn] = useState(false);

  async function handleSavePlan(e) {
    e.preventDefault();
    if (!selectedHospital || !selectedTreatment) return;
    setErrorMsg('');
    setNeedsBrowserSignIn(false);
    setSaving(true);

    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
        if (!currentUser) return;
      }

      const payload = {
        ownerId: currentUser.uid,
        patientName: (patientName || currentUser.displayName || 'International Patient').slice(0, 120),
        originCountry: origin.country,
        originCity: origin.city,
        originAirport: origin.airport,
        destinationCity: selectedHospital.city,
        destinationAirport: selectedHospital.airportCode,
        hospitalId: selectedHospital.id,
        hospitalName: selectedHospital.name,
        treatmentName: selectedTreatment.name,
        arrivalDate,
        returnDate,
        passengers: Number(passengers),
        outboundFlight: {
          airline,
          flightNumber: `${origin.airport}-${selectedHospital.airportCode} 104`,
          departureTime: `${arrivalDate} 21:30`,
          arrivalTime: `${arrivalDate} +1d 10:15 IST`,
          cabinClass,
          estimatedUsd: outboundFlightUsd,
        },
        roadTransfers: {
          provider: roadPlan.provider,
          airportPickupVehicle: roadPlan.airportPickupVehicle,
          hotelToHospitalDaily: roadPlan.hotelToHospitalDaily,
          estimatedLocalTransportUsd: localTransportUsd,
          pickupNotes: roadPlan.notes,
        },
        hotelStay: {
          hotelName: `${selectedHospital.city} ${hotelTier.hotelNameSuffix}`,
          tier: hotelTier.tier,
          distanceToHospitalKm: hotelTier.distanceToHospitalKm,
          nights: Number(hotelNights),
          nightlyUsd: hotelTier.nightlyUsd,
          totalHotelUsd,
          amenities: `${hotelTier.amenities} | Meals: ${mealPlan.name} ($${totalMealUsd})`.slice(0, 200),
        },
        returnFlight: {
          airline,
          flightNumber: `${selectedHospital.airportCode}-${origin.airport} 105`,
          departureTime: `${returnDate} 02:15 IST`,
          arrivalTime: `${returnDate} 09:40`,
          fitToFlyCleared: true,
          estimatedUsd: returnFlightUsd,
        },
        totalEstimatedUsd: totalPackageUsd,
        status: 'Confirmed',
        createdAt: new Date().toISOString(),
      };

      try {
        await addDoc(collection(db, 'travelPlans'), payload);
      } catch (fsErr) {
        try {
          const idToken = await currentUser.getIdToken();
          const resp = await fetch('/api/travel-plans', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify(payload),
          });
          if (!resp.ok) {
            const errData = await resp.json().catch(() => ({}));
            throw new Error(errData.error || `HTTP ${resp.status}`);
          }
        } catch (apiErr) {
          console.error('Travel plan save failed:', fsErr, apiErr);
          handleFirestoreError(fsErr, OperationType.CREATE, 'travelPlans');
        }
      }

      onSaved();
    } catch (err) {
      const msg = err?.message || String(err);
      if (
        msg.includes('popup-blocked') ||
        msg.includes('popup-closed-by-user') ||
        msg.includes('cancelled-popup-request') ||
        msg.includes('unauthorized-domain')
      ) {
        setNeedsBrowserSignIn(true);
        setErrorMsg(
          'Sign-in popup was blocked or closed. Open this page in a standalone browser tab to sign in with Google and save your travel plan.'
        );
      } else {
        setErrorMsg(`Could not save your travel plan (${msg.slice(0, 140)}).`);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSavePlan} className="grid gap-8 lg:grid-cols-12">
      {/* Left Column: 4-Stage Journey Builder */}
      <div className="space-y-6 lg:col-span-8">
        {/* Visual Journey Strip */}
        <div className="grid grid-cols-3 gap-3">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <img
              src="/images/robotic-surgery.jpg"
              alt="Clinical surgery suite"
              className="h-24 w-full object-cover"
            />
            <div className="px-3 py-2 text-[11px] font-bold text-slate-800">
              Clinical Care & Surgery
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <img
              src="/images/airport-transfer.jpg"
              alt="Airport arrival concierge and sedan"
              className="h-24 w-full object-cover"
            />
            <div className="px-3 py-2 text-[11px] font-bold text-slate-800">
              Ola & Uber Transfers
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <img
              src="/images/wellness-recovery.jpg"
              alt="Recovered patients relaxing at hotel"
              className="h-24 w-full object-cover"
            />
            <div className="px-3 py-2 text-[11px] font-bold text-slate-800">
              Recovery Hotel & Return
            </div>
          </div>
        </div>

        {/* Stage 0: Treatment & Patient */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            1. Procedure, Origin & Outbound Flight
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Select your surgery and departure hub to generate flights to{' '}
            {selectedHospital?.city} ({selectedHospital?.airportCode})
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Selected Surgery / Treatment
              </label>
              <select
                value={selectedTreatment?.id || ''}
                onChange={(e) => {
                  const next = treatments.find((t) => t.id === e.target.value);
                  setSelectedTreatmentId(e.target.value);
                  if (next) {
                    setHotelNights(
                      (next.stayDaysHospital || 5) + (next.recoveryDaysHotel || 10)
                    );
                  }
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {treatments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.hospitalName} (${t.indiaCostUsd.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Patient Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Primary traveler name"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Departure City & Airport
              </label>
              <select
                value={originIndex}
                onChange={(e) => setOriginIndex(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              >
                {ORIGIN_HUBS.map((hub, idx) => (
                  <option key={hub.airport} value={idx}>
                    {hub.city} ({hub.airport}) — {hub.country}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Arrival Date in India
              </label>
              <input
                type="date"
                required
                value={arrivalDate}
                onChange={(e) => setArrivalDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Travelers
                </label>
                <select
                  value={passengers}
                  onChange={(e) => setPassengers(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
                >
                  <option value={1}>1 (Patient)</option>
                  <option value={2}>2 (Patient + 1)</option>
                  <option value={3}>3 (Family)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Cabin
                </label>
                <select
                  value={cabinClass}
                  onChange={(e) => setCabinClass(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
                >
                  <option value="Economy">Economy</option>
                  <option value="Premium Economy">Premium</option>
                  <option value="Business">Business</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Preferred International Carrier
              </label>
              <select
                value={airline}
                onChange={(e) => setAirline(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="Air India / Emirates Partner">
                  Air India / Emirates Partner (Direct & 1-Stop Medical Assistance)
                </option>
                <option value="Qatar Airways / IndiGo">
                  Qatar Airways / IndiGo (Wheelchair & Priority Baggage)
                </option>
                <option value="British Airways / Lufthansa">
                  British Airways / Lufthansa (Stretcher & Oxygen Support Available)
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Stage 2: Ola & Uber Road Plan */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Car className="h-5 w-5 text-teal-700" />
                2. Local Road Plan (Ola, Uber &amp; Rapido)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Pre-planned airport pickup from {selectedHospital?.airportCode} (
                {selectedHospital?.airportDistanceKm} km) and daily hotel-to-hospital rides
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {ROAD_PLANS.map((plan) => {
              const active = plan.id === roadPlanId;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setRoadPlanId(plan.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? 'border-teal-600 bg-teal-50/50 ring-2 ring-teal-600/20'
                      : 'border-slate-200 hover:border-teal-300'
                  }`}
                >
                  <div className="text-xs font-bold text-teal-800">
                    {plan.provider}
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {plan.airportPickupVehicle}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                    {plan.notes}
                  </p>
                  <div className="mt-3 text-xs font-semibold text-slate-800">
                    ~${plan.airportUsd} airport • ${plan.dailyUsd}/day
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage 3: Recovery Hotel Stay */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Hotel className="h-5 w-5 text-teal-700" />
                3. Recovery Hotel Stay near {selectedHospital?.city}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Recommended {recommendedNights} total days ({selectedTreatment?.stayDaysHospital}d
                hospital + {selectedTreatment?.recoveryDaysHotel}d recovery)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setHotelNights(3)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  hotelNights === 3
                    ? 'bg-[#0B3B36] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                3-Day Express
              </button>
              <button
                type="button"
                onClick={() => setHotelNights(recommendedNights)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  hotelNights === recommendedNights
                    ? 'bg-[#0B3B36] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Full ({recommendedNights}d)
              </button>
              <label className="text-xs font-semibold text-slate-700">Nights:</label>
              <input
                type="number"
                min={3}
                max={60}
                value={hotelNights}
                onChange={(e) => setHotelNights(Math.max(3, Number(e.target.value)))}
                className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-sm font-semibold focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {HOTEL_TIERS.map((tier) => {
              const active = tier.id === hotelTierId;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setHotelTierId(tier.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? 'border-teal-600 bg-teal-50/50 ring-2 ring-teal-600/20'
                      : 'border-slate-200 hover:border-teal-300'
                  }`}
                >
                  <div className="text-xs font-bold text-teal-800">
                    ${tier.nightlyUsd}/night
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {tier.tier}
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-slate-500">
                    {tier.distanceToHospitalKm} km from hospital
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                    {tier.amenities}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage 4: Food & Therapeutic Recovery Meals */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            4. Food &amp; Therapeutic Recovery Meals
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Nutritious post-op dining for {passengers} traveler(s) over {hotelNights} days
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {MEAL_PLANS.map((plan) => {
              const active = plan.id === mealPlanId;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setMealPlanId(plan.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? 'border-teal-600 bg-teal-50/50 ring-2 ring-teal-600/20'
                      : 'border-slate-200 hover:border-teal-300'
                  }`}
                >
                  <div className="text-xs font-bold text-teal-800">
                    ${plan.dailyUsd}/person/day
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {plan.name}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                    {plan.notes}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage 5: Return Journey */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <PlaneTakeoff className="h-5 w-5 text-teal-700" />
            5. Return Journey & Fit-to-Fly Clearance
          </h2>
          <div className="mt-3 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Outbound Arrival
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <PlaneLanding className="h-4 w-4 text-teal-700" />
                {origin.airport} → {selectedHospital?.airportCode}
              </div>
              <div className="text-xs text-slate-500">{arrivalDate}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Medical Clearance
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Fit-to-Fly Certificate
              </div>
              <div className="text-xs text-slate-500">
                Issued by {selectedTreatment?.doctorName}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Return Departure
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Plane className="h-4 w-4 text-teal-700" />
                {selectedHospital?.airportCode} → {origin.airport}
              </div>
              <div className="text-xs text-slate-500">{returnDate}</div>
            </div>
          </div>
        </div>

        {/* Stage 6: Foreign Patient e-Medical Visa & Day-by-Day Guide */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                6. Foreign Patient Visa &amp; Day-by-Day Checklist ({origin.country} → India)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Everything a patient needs from home to India and back safely
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0B3B36]"
            >
              Print / Save PDF Guide
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-[#FAF9F6] p-4 text-xs text-slate-700">
              <div className="font-bold text-[#0B3B36]">
                e-Medical Visa (M-Visa) &amp; Documents Checklist
              </div>
              <ul className="mt-2 space-y-1.5">
                <li>• Passport valid for 6+ months from {arrivalDate}</li>
                <li>• Hospital Visa Invitation Letter from {selectedHospital?.name}</li>
                <li>• Recent MRI, CT, ECG, or NABL lab reports (PDF)</li>
                <li>• Companion Medical Attendant e-Visa (MX-Visa, up to 2 people)</li>
              </ul>
              <a
                href="https://indianvisaonline.gov.in/evisa/tvoa.html"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1 font-bold text-[#0B3B36] underline"
              >
                Official India e-Medical Visa Portal
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="rounded-xl bg-[#FAF9F6] p-4 text-xs text-slate-700">
              <div className="font-bold text-[#0B3B36]">
                Day-by-Day Clinical &amp; Travel Summary
              </div>
              <ul className="mt-2 space-y-1.5">
                <li>
                  <strong>Pre-Travel OPD:</strong> Tele-Consult with {selectedTreatment?.doctorName}
                </li>
                <li>
                  <strong>{arrivalDate}:</strong> Land at {selectedHospital?.airportCode} • {roadPlan.provider} pickup • SIM &amp; Forex
                </li>
                <li>
                  <strong>IPD &amp; PAC:</strong> {selectedTreatment?.name} ({selectedTreatment?.stayDaysHospital}d IPD/ICU)
                </li>
                <li>
                  <strong>Post-Discharge:</strong> {hotelNights}d {hotelTier.tier} + {mealPlan.name}
                </li>
                <li>
                  <strong>{returnDate}:</strong> Discharge Summary &amp; Fit-to-Fly → {selectedHospital?.airportCode} to {origin.airport}
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Stage 7: Smart Partner Comparison & End-to-End Trip Cost Conclusion */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                7. Save Money vs. High-Rated Options &amp; Trip Cost Conclusion
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Compare cheapest vs. highest-rated cab, hotel, and food partners before you book
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-3.5 text-xs">
              <div className="font-bold text-[#0B3B36]">Cabs &amp; Local Rides</div>
              <div className="mt-2 space-y-1.5 text-[11px]">
                <div className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-900">
                  <strong>Cheapest:</strong> Rapido / Ola Mini (~{formatMoney(Math.round(localTransportUsd * 0.72), currency)})
                </div>
                <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-950">
                  <strong>High-Rated (★ 4.8+):</strong> Uber Premier / Sedan (~{formatMoney(Math.round(localTransportUsd * 1.25), currency)})
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-3.5 text-xs">
              <div className="font-bold text-[#0B3B36]">Recovery Hotels ({hotelNights}n)</div>
              <div className="mt-2 space-y-1.5 text-[11px]">
                <div className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-900">
                  <strong>Cheapest:</strong> MakeMyTrip / Serviced Suite ({formatMoney(HOTEL_TIERS[0].nightlyUsd * hotelNights, currency)})
                </div>
                <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-950">
                  <strong>High-Rated (★ 4.7+):</strong> Booking.com / Agoda 5★ ({formatMoney(HOTEL_TIERS[2].nightlyUsd * hotelNights, currency)})
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-3.5 text-xs">
              <div className="font-bold text-[#0B3B36]">Food &amp; Recovery Meals</div>
              <div className="mt-2 space-y-1.5 text-[11px]">
                <div className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-900">
                  <strong>Cheapest:</strong> Swiggy / Hospital Tiffin ({formatMoney(MEAL_PLANS[0].dailyUsd * hotelNights * passengers, currency)})
                </div>
                <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-950">
                  <strong>High-Rated (★ 4.6+):</strong> Zomato / Dietician Menu ({formatMoney(MEAL_PLANS[2].dailyUsd * hotelNights * passengers, currency)})
                </div>
              </div>
            </div>
          </div>

          {/* End-to-End Trip Cost Conclusion */}
          <div className="mt-4 rounded-2xl border border-teal-200 bg-gradient-to-r from-[#0B3B36] to-[#0F524B] p-5 text-white">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              End-to-End Trip Cost Conclusion
            </div>
            <div className="mt-2 grid gap-4 sm:grid-cols-3">
              <div>
                <div className="text-[11px] text-teal-100">All-In India Care + Travel</div>
                <div className="text-2xl font-extrabold text-white">
                  {formatMoney(totalPackageUsd, currency)}
                </div>
                <div className="text-[10px] text-teal-200">
                  Surgery + Flights + Cabs + {hotelNights}n Hotel + Food
                </div>
              </div>
              <div>
                <div className="text-[11px] text-teal-100">US / UK Surgery Alone</div>
                <div className="text-lg font-bold text-teal-100 line-through">
                  {formatMoney(selectedTreatment?.usCostUsd || 0, currency)} US
                </div>
                <div className="text-xs font-semibold text-teal-200 line-through">
                  {formatMoney(selectedTreatment?.ukCostUsd || 0, currency)} UK
                </div>
              </div>
              <div>
                <div className="text-[11px] text-emerald-200">Your Total Net Savings</div>
                <div className="text-2xl font-extrabold text-emerald-300">
                  {formatMoney(netSavingsUsd, currency)}
                </div>
                <div className="text-[10px] text-emerald-100">
                  Save ~{selectedTreatment?.usCostUsd ? Math.max(0, Math.round((netSavingsUsd / selectedTreatment.usCostUsd) * 100)) : 0}% even with full travel &amp; stay
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Live Cost & Savings Summary */}
      <div className="lg:col-span-4">
        <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" />
            Save {formatMoney(netSavingsUsd, currency)} vs. US Surgery Alone
          </span>

          <h3 className="mt-3 text-lg font-bold text-slate-900">
            Complete Care & Travel Estimate
          </h3>
          <p className="text-xs text-slate-500">
            {selectedTreatment?.name} • {passengers} traveler(s)
          </p>

          <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Surgery & Hospital Stay</span>
              <span className="font-semibold text-slate-900">
                ${surgeryUsd.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">
                Outbound Flight ({origin.airport} → {selectedHospital?.airportCode})
              </span>
              <span className="font-semibold text-slate-900">
                {formatMoney(outboundFlightUsd, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">
                Ola, Uber &amp; Rapido ({hotelNights}d)
              </span>
              <span className="font-semibold text-slate-900">
                {formatMoney(localTransportUsd, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">
                Recovery Hotel ({hotelNights} nights)
              </span>
              <span className="font-semibold text-slate-900">
                {formatMoney(totalHotelUsd, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">
                Food &amp; Recovery Meals ({hotelNights}d)
              </span>
              <span className="font-semibold text-slate-900">
                {formatMoney(totalMealUsd, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">
                Return Flight ({selectedHospital?.airportCode} → {origin.airport})
              </span>
              <span className="font-semibold text-slate-900">
                {formatMoney(returnFlightUsd, currency)}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-baseline justify-between border-t border-slate-200 pt-4">
            <span className="text-sm font-bold text-slate-900">
              Total India Trip + Care
            </span>
            <span className="text-2xl font-extrabold text-teal-700">
              {formatMoney(totalPackageUsd, currency)}
            </span>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <p>{errorMsg}</p>
              {needsBrowserSignIn && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-teal-800 underline"
                >
                  Open in Browser to Sign In
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B36] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0F524B] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Travel & Recovery Plan
          </button>
          <p className="mt-2 text-center text-[11px] text-slate-500">
            {user
              ? `Saving to ${user.email}'s Care & Trips`
              : 'Sign in with Google when saving to keep your itinerary'}
          </p>

          {/* Direct Partner Booking Hub */}
          <div className="mt-5 border-t border-slate-200 pt-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Quick Book With Partners
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Launch flights, rides, hotels &amp; meal partners for your route
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {selectedHospital?.website && (
                <a
                  href={selectedHospital.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between rounded-xl border border-[#0B3B36]/30 bg-teal-50/60 px-3 py-2 text-[11px] font-bold text-[#0B3B36] hover:border-[#0F524B]"
                >
                  <span>Hospital Desk</span>
                  <ExternalLink className="h-3 w-3 text-[#0F524B]" />
                </a>
              )}
              {selectedHospital?.internationalDeskPhone && (
                <a
                  href={`tel:${selectedHospital.internationalDeskPhone}`}
                  className="inline-flex items-center justify-between rounded-xl border border-[#0B3B36]/30 bg-teal-50/60 px-3 py-2 text-[11px] font-bold text-[#0B3B36] hover:border-[#0F524B]"
                >
                  <span>Call Hospital PA</span>
                  <ExternalLink className="h-3 w-3 text-[#0F524B]" />
                </a>
              )}
              <a
                href={`https://www.google.com/travel/flights?q=Flights+to+${selectedHospital?.airportCode || 'DEL'}+from+${origin.airport}+on+${arrivalDate}+through+${returnDate}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>Google Flights</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
              <a
                href={`https://www.skyscanner.com/transport/flights/${origin.airport.toLowerCase()}/${(selectedHospital?.airportCode || 'DEL').toLowerCase()}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>Skyscanner</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
              <a
                href="https://www.makemytrip.com/flights/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>MakeMyTrip</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
              <a
                href="https://www.easemytrip.com/flights.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>EaseMyTrip</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
              <a
                href="https://m.uber.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>Book Uber Ride</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
              <a
                href="https://book.olacabs.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>Book Ola Cab</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
              <a
                href="https://www.rapido.bike/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>Book Rapido</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
              <a
                href={`https://www.booking.com/searchresults.html?ss=${encodeURIComponent(selectedHospital?.city || 'India')}&checkin=${arrivalDate}&checkout=${returnDate}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>Booking.com</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
              <a
                href={`https://www.agoda.com/search?city=${encodeURIComponent(selectedHospital?.city || 'India')}&checkIn=${arrivalDate}&checkOut=${returnDate}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>Agoda Hotels</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
              <a
                href="https://www.makemytrip.com/hotels/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>MakeMyTrip Hotels</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
              <a
                href="https://www.zomato.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>Zomato Meals</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
              <a
                href="https://www.swiggy.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-slate-800 hover:border-[#0F524B] hover:bg-teal-50/40"
              >
                <span>Swiggy Meals</span>
                <ExternalLink className="h-3 w-3 text-[#0F524B]" />
              </a>
            </div>

            {onBookVirtual && selectedTreatment && (
              <button
                type="button"
                onClick={() => onBookVirtual(selectedTreatment, selectedHospital)}
                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#0B3B36] bg-white px-3 py-2 text-xs font-semibold text-[#0B3B36] hover:bg-teal-50"
              >
                Book Hospital Virtual Consult First
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
