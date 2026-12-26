import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Headphones,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

const TOUR_STEPS = [
  {
    id: 'hero',
    tab: 'explore',
    title: '1. Why MedBridge India? Solving High Costs & Long Wait Times',
    narration:
      'Namaste and welcome to MedBridge India! Across the US, UK, Europe, and many other countries, patients often face two painful barriers: sky-high hospital bills and months-long waiting lists for critical surgeries. MedBridge India solves this by connecting international patients directly with accredited Indian hospitals and renowned specialists—at 65 to 85 percent lower cost and with minimal waiting time.',
  },
  {
    id: 'budgets',
    tab: 'explore',
    title: '2. Sample All-Inclusive Total Budgets',
    narration:
      'Right on the home page, you can view sample total budgets that combine surgery, round-trip flights, Ola, Uber, and Rapido rides, recovery hotels, and therapeutic meals, starting around 6,900 dollars all-inclusive.',
  },
  {
    id: 'discovery',
    tab: 'explore',
    title: '3. Two-Way Discovery: Hospitals or Famous Doctors',
    narration:
      'You can explore in two ways: browse by JCI and NABH accredited Indian hospitals across Chennai, Delhi NCR, Mumbai, and Bengaluru, or switch to By Famous Doctor to choose Padma-awarded specialists directly.',
  },
  {
    id: 'virtual',
    tab: 'explore',
    title: '4. Pre-Travel Virtual Consultations',
    narration:
      'Before booking a flight, click Book Virtual Consult on any procedure or doctor to schedule a video consultation via Google Meet, Zoom, or the hospital tele-portal, and request a medical visa invitation letter.',
  },
  {
    id: 'planner',
    tab: 'travel',
    title: '5. Unified Care, Travel, Ride, Hotel & Food Planner',
    narration:
      'In the Unified Care and Travel Planner, you can plan your entire journey from your home airport to India and back: outbound flights, Ola, Uber, and Rapido road transfers, recovery hotel nights, therapeutic meal plans, and fit-to-fly return clearance, with Quick Book links to Google Flights, Skyscanner, MakeMyTrip, EaseMyTrip, Uber, Ola, Rapido, Booking.com, Agoda, and Zomato.',
  },
  {
    id: 'ai-trips',
    tab: 'trips',
    title: '6. Care AI Assistant & My Care & Trips',
    narration:
      'Finally, you can ask our Care and Budget AI assistant any question at the bottom right, and sign in with Google to view all your saved virtual appointments and complete travel itineraries in My Care and Trips.',
  },
];

function pickSouthIndianFemaleVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredNames = ['veena', 'heera', 'neerja', 'aditi', 'raveena', 'priya', 'kavya', 'female'];
  const indianVoices = voices.filter(
    (v) => v.lang?.toLowerCase().includes('en-in') || v.name?.toLowerCase().includes('india')
  );

  for (const name of preferredNames) {
    const match = indianVoices.find((v) => v.name.toLowerCase().includes(name));
    if (match) return match;
  }
  if (indianVoices.length > 0) return indianVoices[0];

  const englishFemale = voices.find(
    (v) =>
      v.lang?.toLowerCase().startsWith('en') &&
      (v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('samantha'))
  );
  return englishFemale || voices[0];
}

export default function GuidedTour({ onNavigateTab }) {
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const utterRef = useRef(null);

  const currentStep = TOUR_STEPS[stepIndex];

  useEffect(() => {
    if (!open) {
      window.speechSynthesis?.cancel();
      setPlaying(false);
      return;
    }
    onNavigateTab(currentStep.tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [open, stepIndex, currentStep.tab, onNavigateTab]);

  useEffect(() => {
    if (!open || !playing || muted) {
      window.speechSynthesis?.cancel();
      return;
    }
    if (!('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(currentStep.narration);
    const voice = pickSouthIndianFemaleVoice();
    if (voice) utter.voice = voice;
    utter.lang = 'en-IN';
    utter.rate = 0.96;
    utter.pitch = 1.08;
    utter.onend = () => {
      if (stepIndex < TOUR_STEPS.length - 1) {
        setStepIndex((i) => i + 1);
      } else {
        setPlaying(false);
      }
    };
    utterRef.current = utter;
    window.speechSynthesis.speak(utter);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [open, playing, muted, stepIndex, currentStep.narration]);

  function startTour() {
    setStepIndex(0);
    setOpen(true);
    setPlaying(true);
  }

  function closeTour() {
    window.speechSynthesis?.cancel();
    setPlaying(false);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={startTour}
        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
      >
        <Headphones className="h-3.5 w-3.5 text-amber-700" />
        Voice Tour
      </button>

      {open && (
        <div className="fixed bottom-20 left-1/2 z-50 w-[560px] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-teal-800/20 bg-[#0B3B36] p-4 text-white shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Headphones className="h-3.5 w-3.5" />
                Guided Voice Tour ({stepIndex + 1} / {TOUR_STEPS.length})
              </div>
              <h4 className="mt-0.5 text-sm font-bold text-white">
                {currentStep.title}
              </h4>
            </div>
            <button
              type="button"
              onClick={closeTour}
              className="rounded-lg p-1 text-teal-200 hover:bg-white/10"
              aria-label="Close voice tour"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-teal-100">
            {currentStep.narration}
          </p>

          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#0B3B36] hover:bg-teal-50"
              >
                {playing ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Play Voice
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="rounded-lg border border-white/15 p-1.5 text-teal-100 hover:bg-white/10"
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={stepIndex === 0}
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={stepIndex === TOUR_STEPS.length - 1}
                onClick={() =>
                  setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
