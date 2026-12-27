import React, { useMemo, useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  Globe2,
  HeartPulse,
  MapPin,
  Plane,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRoundCheck,
  Video,
  Wallet,
} from 'lucide-react';

const CATEGORIES = [
  'All',
  'Cardiac',
  'Orthopedics',
  'Neurosurgery',
  'Oncology',
  'Transplant',
  'Fertility & IVF',
  'Dental & Cosmetic',
];

const BUDGET_FILTERS = [
  { id: 'ALL', label: 'All Budgets' },
  { id: 'UNDER_8K', label: 'Under $8,000 Total' },
  { id: 'UNDER_15K', label: '$8,000 – $15,000 Total' },
  { id: 'OVER_15K', label: '$15,000+ Complex Care' },
];

const HOSPITAL_IMAGES = {
  'apollo-chennai': '/images/hospital-campus.jpg',
  'medanta-gurugram': '/images/robotic-surgery.jpg',
  'kokilaben-mumbai': '/images/hero-care.jpg',
  'manipal-bengaluru': '/images/orthopedic-rehab.jpg',
  'fortis-memorial-delhi': '/images/wellness-recovery.jpg',
  'aig-hyderabad': '/images/hospital-campus.jpg',
};

const DOCTOR_CREDENTIALS = {
  'Dr. M. R. Girinath': {
    experience: '40+ yrs experience',
    highlight: 'Padma Bhushan • 25,000+ Cardiac Surgeries',
  },
  'Dr. Naresh Trehan': {
    experience: '45+ yrs experience',
    highlight: 'Padma Bhushan • NYU & Bellevue Fellow',
  },
  'Dr. Vidyadhara S.': {
    experience: '20+ yrs experience',
    highlight: 'Mako Robotic Pioneer • 12,000+ Joint Cases',
  },
  'Dr. Abhaya Kumar': {
    experience: '22+ yrs experience',
    highlight: 'UK Trained • Minimally Invasive Spine Leader',
  },
  'Dr. Rajesh Mistry': {
    experience: '30+ yrs experience',
    highlight: 'Ex-Tata Memorial • Robotic Onco-Surgery',
  },
  'Dr. Arvinder Singh Soin': {
    experience: '32+ yrs experience',
    highlight: 'Padma Shri • 4,000+ Liver Transplants',
  },
  'Dr. D. Nageshwar Reddy': {
    experience: '40+ yrs experience',
    highlight: 'Padma Bhushan • Chairman, AIG Hospitals Hyderabad',
  },
  'Dr. Subodh Raju': {
    experience: '22+ yrs experience',
    highlight: 'Cranial & Skull-Base Neurosurgery Leader • Hyderabad',
  },
  'Dr. P. Srinivasulu': {
    experience: '24+ yrs experience',
    highlight: 'Robotic Joint & Knee Replacement • AIG Hyderabad',
  },
  'Dr. Anitha Reddy': {
    experience: '20+ yrs experience',
    highlight: 'MBBS, MD • Gynecology & Robotic Laparoscopy • AIG Hyderabad',
  },
  'Dr. C. Narasimhan': {
    experience: '30+ yrs experience',
    highlight: 'MBBS, MD, DM • Chief Cardiologist • AIG Hyderabad',
  },
  'Dr. Kavitha Rao': {
    experience: '17+ yrs experience',
    highlight: 'BDS, MDS • Prosthodontics & Implants • AIG Hyderabad',
  },
  'Dr. Devananda N. S.': {
    experience: '26+ yrs experience',
    highlight: 'MBBS, MS, MCh • Cardiothoracic Surgery • Manipal Bengaluru',
  },
  'Dr. Satish Rudrappa': {
    experience: '28+ yrs experience',
    highlight: 'MBBS, MS, MCh • Neuro & Spine Surgery • Manipal Bengaluru',
  },
  'Dr. Vikram Shetty': {
    experience: '21+ yrs experience',
    highlight: 'BDS, MDS • Maxillofacial & Implants • Manipal Bengaluru',
  },
  'Dr. V. P. Singh': {
    experience: '34+ yrs experience',
    highlight: 'MBBS, MS, MCh • Chairman, Neurosciences • Medanta Delhi',
  },
  'Dr. Ashok Rajgopal': {
    experience: '38+ yrs experience',
    highlight: 'MBBS, MS, MCh • Padma Shri • Robotic Knee • Medanta Delhi',
  },
  'Dr. Preeti Rastogi': {
    experience: '23+ yrs experience',
    highlight: 'MBBS, MD, DNB • Gynecology & OBGYN • Fortis Delhi',
  },
  'Dr. Bina Vasan': {
    experience: '25+ yrs experience',
    highlight: 'MBBS, MD • PGT-A & High-Success IVF Specialist',
  },
  'Dr. Ritika Malhotra': {
    experience: '18+ yrs experience',
    highlight: 'BDS, MDS • Straumann Full-Arch Zirconia Specialist',
  },
};

function getTreatmentImage(category) {
  if (
    category === 'Cardiac' ||
    category === 'Oncology' ||
    category === 'Neurosurgery' ||
    category === 'Transplant'
  ) {
    return '/images/robotic-surgery.jpg';
  }
  if (category === 'Orthopedics') {
    return '/images/orthopedic-rehab.jpg';
  }
  return '/images/wellness-recovery.jpg';
}

const SAMPLE_BUDGET_PLANS = [
  {
    id: 'plan-dental-essential',
    badge: 'Essential Budget • ~$6,900 All-In',
    title: 'Dental Implants & Delhi Recovery',
    treatmentId: 'dental-implants-fortis',
    image: '/images/wellness-recovery.jpg',
    totalBudgetUsd: 6900,
    usSurgeryOnlyUsd: 34000,
    roadPlanId: 'ola-uber-rapido-hybrid',
    hotelTierId: 'serviced-apt',
    cabinClass: 'Economy',
    breakdown: [
      'All-on-4 Zirconia Implants: $4,900',
      'Round-Trip Flights (1 pax): ~$1,360',
      'Ola / Uber + 8d Serviced Suite: ~$640',
    ],
  },
  {
    id: 'plan-spine-mumbai',
    badge: 'Mid-Range • ~$8,100 All-In',
    title: 'Keyhole Spine & Mumbai Concierge',
    treatmentId: 'spine-kokilaben-bom',
    image: '/images/airport-transfer.jpg',
    totalBudgetUsd: 8100,
    usSurgeryOnlyUsd: 58000,
    roadPlanId: 'uber-premier-comfort',
    hotelTierId: 'recovery-4star',
    cabinClass: 'Economy',
    breakdown: [
      'Endoscopic Spine Surgery: $5,400',
      'Round-Trip Flights (2 pax): ~$1,650',
      'Uber Premier + 11d 4-Star Hotel: ~$1,050',
    ],
  },
  {
    id: 'plan-cardiac-chennai',
    badge: 'Complete Care • ~$9,850 All-In',
    title: 'CABG Cardiac Bypass & Wellness',
    treatmentId: 'cabg-apollo-chennai',
    image: '/images/hero-care.jpg',
    totalBudgetUsd: 9850,
    usSurgeryOnlyUsd: 115000,
    roadPlanId: 'ola-uber-rapido-hybrid',
    hotelTierId: 'recovery-4star',
    cabinClass: 'Economy',
    breakdown: [
      'Beating-Heart CABG + ICU: $6,500',
      'Round-Trip Flights (2 pax): ~$1,850',
      'Ola/Uber + 16d 4-Star Recovery: ~$1,500',
    ],
  },
  {
    id: 'plan-ortho-rehab',
    badge: 'Rehab Sanctuary • ~$12,900 All-In',
    title: 'Robotic Knee & 5-Star Rehab',
    treatmentId: 'tkr-manipal-blr',
    image: '/images/orthopedic-rehab.jpg',
    totalBudgetUsd: 12900,
    usSurgeryOnlyUsd: 68000,
    roadPlanId: 'ola-wheelchair-care',
    hotelTierId: 'wellness-5star',
    cabinClass: 'Premium Economy',
    breakdown: [
      'Robotic Bilateral Knee + Physio: $7,800',
      'Premium Flights (2 pax): ~$2,100',
      'Care SUV + 17d 5-Star Suite: ~$3,000',
    ],
  },
];

export default function HospitalExplorer({
  hospitals,
  treatments,
  loadingCatalog,
  onBookVirtual,
  onPlanTravel,
}) {
  const [discoveryMode, setDiscoveryMode] = useState('hospitals'); // 'hospitals' | 'doctors'
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [selectedHospitalId, setSelectedHospitalId] = useState('ALL');
  const [budgetFilter, setBudgetFilter] = useState('ALL');

  const cities = useMemo(() => {
    const unique = Array.from(new Set(hospitals.map((h) => h.city)));
    return ['All Cities', ...unique];
  }, [hospitals]);

  const filteredHospitals = useMemo(() => {
    return hospitals.filter((h) => {
      if (selectedCity !== 'All Cities' && h.city !== selectedCity) return false;
      if (
        selectedCategory !== 'All' &&
        !(h.specialties || []).includes(selectedCategory)
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          h.name.toLowerCase().includes(q) ||
          h.city.toLowerCase().includes(q) ||
          (h.specialties || []).some((s) => s.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [hospitals, selectedCity, selectedCategory, search]);

  const filteredTreatments = useMemo(() => {
    return treatments.filter((t) => {
      if (selectedHospitalId !== 'ALL' && t.hospitalId !== selectedHospitalId) {
        return false;
      }
      if (selectedCity !== 'All Cities' && t.city !== selectedCity) return false;
      if (selectedCategory !== 'All' && t.category !== selectedCategory) {
        return false;
      }
      const estAllInUsd =
        t.indiaCostUsd +
        1400 +
        ((t.stayDaysHospital || 5) + (t.recoveryDaysHotel || 10)) * 85;
      if (budgetFilter === 'UNDER_8K' && estAllInUsd >= 8000) return false;
      if (
        budgetFilter === 'UNDER_15K' &&
        (estAllInUsd < 8000 || estAllInUsd > 15000)
      ) {
        return false;
      }
      if (budgetFilter === 'OVER_15K' && estAllInUsd <= 15000) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          t.name.toLowerCase().includes(q) ||
          t.hospitalName.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.doctorName.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [
    treatments,
    selectedHospitalId,
    selectedCity,
    selectedCategory,
    budgetFilter,
    search,
  ]);

  return (
    <div className="space-y-12">
      {/* Sample All-Inclusive Budget Plans */}
      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
              <Wallet className="h-4 w-4" />
              All-in-One Medical & Travel Budgets
            </span>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              Sample Total Budgets (Surgery + Flights + Ola/Uber + Hotel)
            </h2>
            <p className="text-sm text-slate-500">
              Click any ready-made plan to customize dates, origin airport, and
              recovery hotel in the unified planner
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_BUDGET_PLANS.map((plan) => {
            const treatment = treatments.find((t) => t.id === plan.treatmentId);
            const hospital = hospitals.find(
              (h) => h.id === treatment?.hospitalId
            );
            const savedUsd = plan.usSurgeryOnlyUsd - plan.totalBudgetUsd;
            return (
              <div
                key={plan.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative h-36 overflow-hidden bg-slate-100">
                  <img
                    src={plan.image}
                    alt={plan.title}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-[#0B3B36]/90 px-2.5 py-1 text-[11px] font-bold text-amber-200 backdrop-blur-sm">
                    {plan.badge}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {plan.title}
                    </h3>
                    <div className="mt-1 text-xs font-semibold text-emerald-700">
                      Save ~${savedUsd.toLocaleString()} vs. US surgery alone
                    </div>
                    <ul className="mt-3 space-y-1.5 text-[11px] text-slate-600">
                      {plan.breakdown.map((line) => (
                        <li key={line} className="flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#0F524B]" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={!treatment}
                    onClick={() =>
                      onPlanTravel(treatment, hospital, {
                        roadPlanId: plan.roadPlanId,
                        hotelTierId: plan.hotelTierId,
                        cabinClass: plan.cabinClass,
                      })
                    }
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B3B36] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0F524B] disabled:opacity-50"
                  >
                    <Plane className="h-3.5 w-3.5 text-amber-300" />
                    Customize This Plan
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Search, Specialty & Total Budget Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search famous doctor, surgery, hospital, or city..."
              className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F524B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F524B]/15"
            />
          </div>
          <div className="md:col-span-2">
            <select
              value={selectedCity}
              onChange={(e) => {
                setSelectedCity(e.target.value);
                setSelectedHospitalId('ALL');
              }}
              className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#0F524B] focus:bg-white focus:outline-none"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={budgetFilter}
              onChange={(e) => setBudgetFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#0F524B] focus:bg-white focus:outline-none"
            >
              {BUDGET_FILTERS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={selectedHospitalId}
              onChange={(e) => setSelectedHospitalId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#0F524B] focus:bg-white focus:outline-none"
            >
              <option value="ALL">All Accredited Hospitals</option>
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#0B3B36] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Two-Way Discovery Model: Famous Hospitals OR Famous Doctors */}
      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {discoveryMode === 'hospitals'
                ? 'Choose by Famous Accredited Hospital'
                : 'Choose by Famous Indian Specialist'}
            </h2>
            <p className="text-sm text-slate-500">
              {discoveryMode === 'hospitals'
                ? 'JCI & NABH certified centers with robotic suites and international desks'
                : 'Padma-awarded & internationally trained surgeons available for pre-travel video consults'}
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setDiscoveryMode('hospitals')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                discoveryMode === 'hospitals'
                  ? 'bg-[#0B3B36] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              By Famous Hospital
            </button>
            <button
              type="button"
              onClick={() => setDiscoveryMode('doctors')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                discoveryMode === 'doctors'
                  ? 'bg-[#0B3B36] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserRoundCheck className="h-3.5 w-3.5" />
              By Famous Doctor
            </button>
          </div>
        </div>

        {loadingCatalog ? (
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : discoveryMode === 'hospitals' ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredHospitals.map((hospital) => {
              const isSelected = selectedHospitalId === hospital.id;
              const imgSrc =
                HOSPITAL_IMAGES[hospital.id] || '/images/hospital-campus.jpg';
              return (
                <div
                  key={hospital.id}
                  onClick={() =>
                    setSelectedHospitalId(isSelected ? 'ALL' : hospital.id)
                  }
                  className={`cursor-pointer overflow-hidden rounded-2xl border bg-white transition ${
                    isSelected
                      ? 'border-[#0F524B] ring-2 ring-[#0F524B]/20'
                      : 'border-slate-200 hover:border-teal-300 hover:shadow-md'
                  }`}
                >
                  <div className="relative h-40 overflow-hidden bg-slate-100">
                    <img
                      src={imgSrc}
                      alt={hospital.name}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-amber-800 shadow-sm">
                      ★ {hospital.rating}
                    </span>
                  </div>

                  <div className="p-5">
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0B3B36]">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold leading-snug text-slate-900">
                          {hospital.name}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="h-3.5 w-3.5 text-[#0F524B]" />
                          {hospital.city}, {hospital.state}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-600">
                      {hospital.summary}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">
                        <ShieldCheck className="h-3 w-3" />
                        {hospital.accreditation}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5">
                        <Plane className="h-3 w-3 text-slate-500" />
                        {hospital.airportCode} ({hospital.airportDistanceKm} km)
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Globe2 className="h-3.5 w-3.5 text-[#0F524B]" />
                        {(hospital.languagesSupported || [])
                          .slice(0, 4)
                          .join(', ')}
                      </span>
                      <span className="font-semibold text-[#0B3B36]">
                        {isSelected ? 'Filtered ✓' : 'Filter treatments →'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {filteredTreatments.map((t) => {
              const creds = DOCTOR_CREDENTIALS[t.doctorName] || {
                experience: '20+ yrs experience',
                highlight: 'Senior International Specialist',
              };
              const hospital = hospitals.find((h) => h.id === t.hospitalId);
              return (
                <div
                  key={`doc-${t.id}`}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B3B36] text-amber-300">
                        <Stethoscope className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                        {creds.experience}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-bold text-slate-900">
                      {t.doctorName}
                    </h3>
                    <p className="text-xs font-medium text-[#0F524B]">
                      {t.doctorTitle}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {t.hospitalName} • {t.city}
                    </p>

                    <div className="mt-3 flex items-start gap-1.5 rounded-xl bg-[#FAF9F6] p-2.5 text-[11px] font-medium text-slate-700">
                      <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{creds.highlight}</span>
                    </div>

                    <div className="mt-3 text-xs text-slate-600">
                      Lead Procedure: <strong>{t.name}</strong> (from{' '}
                      <strong className="text-[#0B3B36]">
                        ${t.indiaCostUsd.toLocaleString()}
                      </strong>
                      )
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onBookVirtual(t, hospital)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#0B3B36] bg-white px-3 py-2 text-xs font-semibold text-[#0B3B36] hover:bg-teal-50"
                    >
                      <Video className="h-3.5 w-3.5" />
                      Virtual Consult with Doctor
                    </button>
                    <button
                      type="button"
                      onClick={() => onPlanTravel(t, hospital)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B3B36] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0F524B]"
                    >
                      <Plane className="h-3.5 w-3.5 text-amber-300" />
                      Plan Trip & Budget
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Surgeries & Cost Comparison */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Surgeries & Treatment Cost Packages
            </h2>
            <p className="text-sm text-slate-500">
              Compare surgery-only pricing and estimated all-in India care +
              travel budgets
            </p>
          </div>
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
            {filteredTreatments.length} procedures shown
          </span>
        </div>

        {filteredTreatments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Stethoscope className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-700">
              No matching treatments found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing your search or selecting a different budget or
              specialty.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredTreatments.map((t) => {
              const savingsPct = Math.round(
                ((t.usCostUsd - t.indiaCostUsd) / t.usCostUsd) * 100
              );
              const totalNights =
                (t.stayDaysHospital || 5) + (t.recoveryDaysHotel || 10);
              const estAllInUsd = t.indiaCostUsd + 1400 + totalNights * 85;
              const hospital = hospitals.find((h) => h.id === t.hospitalId);
              return (
                <div
                  key={t.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div>
                    <div className="relative h-44 overflow-hidden bg-slate-100">
                      <img
                        src={getTreatmentImage(t.category)}
                        alt={t.name}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#0B3B36]">
                          <HeartPulse className="h-3.5 w-3.5" />
                          {t.category}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">
                          <Sparkles className="h-3.5 w-3.5" />
                          Save {savingsPct}% vs. US
                        </span>
                      </div>
                    </div>

                    <div className="p-6">
                      <h3 className="text-lg font-bold text-slate-900">
                        {t.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-slate-500">
                        {t.hospitalName} • {t.city}
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                        {t.description}
                      </p>

                      {/* Cost Grid */}
                      <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-xl bg-[#FAF9F6] p-3.5">
                        <div>
                          <div className="text-[11px] font-medium text-slate-500">
                            Surgery Only
                          </div>
                          <div className="mt-0.5 text-lg font-bold text-[#0B3B36]">
                            ${t.indiaCostUsd.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] font-medium text-slate-500">
                            Est. All-In Trip
                          </div>
                          <div className="mt-0.5 text-lg font-bold text-slate-900">
                            ~${estAllInUsd.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] font-medium text-slate-500">
                            US / UK Alone
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-slate-500 line-through">
                            ${t.usCostUsd.toLocaleString()} US
                          </div>
                          <div className="text-[11px] font-semibold text-slate-400 line-through">
                            ${t.ukCostUsd.toLocaleString()} UK
                          </div>
                        </div>
                      </div>

                      {/* Clinical Details */}
                      <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#0F524B]" />
                          <span>
                            <strong>{t.stayDaysHospital}d</strong> hospital +{' '}
                            <strong>{t.recoveryDaysHotel}d</strong> hotel
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#0F524B]" />
                          <span>
                            Success rate: <strong>{t.successRate}</strong>
                          </span>
                        </div>
                        <div className="col-span-2 mt-1 text-xs text-slate-700">
                          Lead Specialist: <strong>{t.doctorName}</strong> (
                          {t.doctorTitle})
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 border-t border-slate-100 px-6 py-4 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => onBookVirtual(t, hospital)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#0B3B36] bg-white px-4 py-2.5 text-xs font-semibold text-[#0B3B36] transition hover:bg-teal-50"
                    >
                      <Video className="h-4 w-4" />
                      Book Virtual Consult
                    </button>
                    <button
                      type="button"
                      onClick={() => onPlanTravel(t, hospital)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B3B36] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0F524B]"
                    >
                      <Plane className="h-4 w-4 text-amber-300" />
                      Plan Travel & Budget
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
