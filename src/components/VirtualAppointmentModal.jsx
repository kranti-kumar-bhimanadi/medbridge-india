import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { Video, ExternalLink, Loader2, X } from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
} from '../firebase';

const ORIGIN_COUNTRIES = [
  'Ireland',
  'United Kingdom',
  'United States',
  'United Arab Emirates',
  'Saudi Arabia',
  'Kenya',
  'Nigeria',
  'Bangladesh',
  'Oman',
  'Uzbekistan',
  'Canada',
  'Australia',
  'Other',
];

const TIME_SLOTS_UTC = [
  '06:30 UTC (12:00 PM IST)',
  '09:00 UTC (02:30 PM IST)',
  '11:30 UTC (05:00 PM IST)',
  '14:00 UTC (07:30 PM IST)',
];

export default function VirtualAppointmentModal({
  treatment,
  hospital,
  user,
  onClose,
  onBooked,
}) {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const [patientName, setPatientName] = useState(user?.displayName || '');
  const [patientEmail, setPatientEmail] = useState(user?.email || '');
  const [originCountry, setOriginCountry] = useState('United States');
  const [preferredDate, setPreferredDate] = useState(tomorrow);
  const [preferredSlotUtc, setPreferredSlotUtc] = useState(TIME_SLOTS_UTC[1]);
  const [videoPlatform, setVideoPlatform] = useState('Google Meet');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [requestVisaLetter, setRequestVisaLetter] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsBrowserSignIn, setNeedsBrowserSignIn] = useState(false);

  if (!treatment) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    setNeedsBrowserSignIn(false);
    setSubmitting(true);

    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
        if (!currentUser) return;
      }

      const combinedNotes = [
        requestVisaLetter
          ? '[Requested: Free Written 2nd Opinion + Hospital Visa Invitation Letter (e-Medical / MX-Visa)]'
          : '',
        medicalNotes.trim(),
      ]
        .filter(Boolean)
        .join(' ')
        .slice(0, 1200);

      const payload = {
        ownerId: currentUser.uid,
        patientName: (patientName || currentUser.displayName || 'International Patient').slice(0, 120),
        patientEmail: (patientEmail || currentUser.email || '').slice(0, 160),
        originCountry: originCountry.slice(0, 80),
        hospitalId: treatment.hospitalId,
        hospitalName: treatment.hospitalName,
        treatmentId: treatment.id,
        treatmentName: treatment.name,
        doctorName: treatment.doctorName,
        preferredDate,
        preferredSlotUtc,
        medicalNotes: combinedNotes,
        videoPlatform,
        status: 'Scheduled',
        createdAt: new Date().toISOString(),
      };

      try {
        await addDoc(collection(db, 'appointments'), payload);
      } catch (fsErr) {
        try {
          const idToken = await currentUser.getIdToken();
          const resp = await fetch('/api/appointments', {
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
        } catch {
          handleFirestoreError(fsErr, OperationType.CREATE, 'appointments');
        }
      }

      onBooked();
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
          'Sign-in popup was blocked or closed. Open this page in a standalone browser tab to sign in with Google and save your consultation.'
        );
      } else {
        setErrorMsg('Could not schedule consultation. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
              <Video className="h-4 w-4" />
              Pre-Travel Virtual Consultation
            </span>
            <h3 className="mt-1 text-lg font-bold text-slate-900">
              {treatment.name}
            </h3>
            <p className="text-xs text-slate-500">
              With {treatment.doctorName} • {hospital?.name || treatment.hospitalName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Patient Full Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="e.g. Sarah Jenkins"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Visiting From (Country)
              </label>
              <select
                value={originCountry}
                onChange={(e) => setOriginCountry(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                {ORIGIN_COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Contact Email
              </label>
              <input
                type="email"
                required
                maxLength={160}
                value={patientEmail}
                onChange={(e) => setPatientEmail(e.target.value)}
                placeholder="patient@example.com"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Video Platform
              </label>
              <select
                value={videoPlatform}
                onChange={(e) => setVideoPlatform(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="Google Meet">Google Meet</option>
                <option value="Zoom">Zoom</option>
                <option value="Hospital Tele-Portal">Hospital Tele-Portal</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Preferred Date
              </label>
              <input
                type="date"
                required
                min={tomorrow}
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Preferred Time Slot
              </label>
              <select
                value={preferredSlotUtc}
                onChange={(e) => setPreferredSlotUtc(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                {TIME_SLOTS_UTC.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Symptoms, Prior Reports & Questions for the Doctor
            </label>
            <textarea
              rows={3}
              maxLength={1200}
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              placeholder="Share diagnosis summary, current medications, or whether you need a medical visa invitation letter..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-3 text-xs text-slate-700">
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={requestVisaLetter}
                onChange={(e) => setRequestVisaLetter(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>
                <strong className="text-teal-950">
                  Request Free Written 2nd Opinion &amp; Hospital Visa Invitation Letter (VIL)
                </strong>
                <span className="mt-0.5 block text-[11px] text-slate-600">
                  Issued on hospital letterhead &amp; pre-validated for India&apos;s{' '}
                  <a
                    href="https://indianvisaonline.gov.in/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-teal-800 underline"
                  >
                    e-Medical Visa
                  </a>{' '}
                  and{' '}
                  <a
                    href="https://indianfrro.gov.in/frro/medicalvaluetravel"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-teal-800 underline"
                  >
                    e-FRRO Medical &amp; Ayush Portal
                  </a>
                  .
                </span>
              </span>
            </label>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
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

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-[11px] text-slate-500">
              {user
                ? `Signed in as ${user.email}`
                : 'You will be asked to sign in with Google to save'}
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Virtual Consult
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
