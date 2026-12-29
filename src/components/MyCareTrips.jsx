import React from 'react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import {
  Video,
  Car,
  Hotel,
  LogIn,
  Plane,
  Trash2,
  XCircle,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';

export default function MyCareTrips({
  user,
  appointments,
  travelPlans,
  onSignIn,
  onExplore,
}) {
  async function handleCancelAppointment(id) {
    try {
      await updateDoc(doc(db, 'appointments', id), { status: 'Cancelled' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `appointments/${id}`);
    }
  }

  async function handleDeleteTravelPlan(id) {
    try {
      await deleteDoc(doc(db, 'travelPlans', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `travelPlans/${id}`);
    }
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
          <LogIn className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-900">
          Sign in to view your saved consultations & travel plans
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
          Your virtual doctor appointments, flight itineraries, Ola & Uber transfer
          plans, and recovery hotel bookings are stored securely under your account.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
          >
            <LogIn className="h-4 w-4" />
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={onExplore}
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Browse Hospitals First
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Virtual Appointments */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              My Virtual Consultations
            </h2>
            <p className="text-sm text-slate-500">
              Pre-travel video appointments with Indian specialists
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {appointments.length} booked
          </span>
        </div>

        {appointments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No virtual consultations booked yet. Choose any surgery in the explorer to
            schedule one.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {appointments.map((appt) => (
              <div
                key={appt.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        appt.status === 'Cancelled'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {appt.status}
                    </span>
                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      {appt.treatmentName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {appt.doctorName} • {appt.hospitalName}
                    </p>
                  </div>
                  {appt.status !== 'Cancelled' && (
                    <button
                      type="button"
                      onClick={() => handleCancelAppointment(appt.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Video className="h-4 w-4 text-teal-700" />
                    {appt.preferredDate} • {appt.preferredSlotUtc}
                  </span>
                  <span className="text-slate-500">
                    Platform: {appt.videoPlatform}
                  </span>
                </div>

                {/* 4-Step Case Manager / PA Tracker */}
                <div className="mt-3 grid grid-cols-4 gap-1.5 text-center text-[10px] font-semibold">
                  <div className="rounded-lg bg-emerald-50 px-1.5 py-1 text-emerald-800">
                    1. Submitted ✓
                  </div>
                  <div className="rounded-lg bg-amber-50 px-1.5 py-1 text-amber-800">
                    2. PA Review
                  </div>
                  <div className="rounded-lg bg-slate-100 px-1.5 py-1 text-slate-500">
                    3. Visa Letter
                  </div>
                  <div className="rounded-lg bg-slate-100 px-1.5 py-1 text-slate-500">
                    4. Video Call
                  </div>
                </div>

                {appt.medicalNotes && (
                  <p className="mt-3 text-xs text-slate-600">
                    Notes: {appt.medicalNotes}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3 text-[11px] font-semibold">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Hello ${appt.hospitalName} International Desk,\n\nI booked a Virtual Consult via MedBridge India:\n• Patient: ${appt.patientName} (${appt.originCountry})\n• Doctor: ${appt.doctorName}\n• Procedure: ${appt.treatmentName}\n• Preferred Slot: ${appt.preferredDate} ${appt.preferredSlotUtc} (${appt.videoPlatform})\n• Notes: ${appt.medicalNotes || 'Requesting evaluation & medical visa letter'}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-[#0B3B36] px-3 py-1.5 text-white hover:bg-[#0F524B]"
                  >
                    Send to PA (WhatsApp) ↗
                  </a>
                  <a
                    href={`mailto:?subject=${encodeURIComponent(
                      `International Patient Virtual Consult: ${appt.patientName} - ${appt.treatmentName}`
                    )}&body=${encodeURIComponent(
                      `Hello ${appt.hospitalName} International Desk,\n\nPatient: ${appt.patientName} (${appt.originCountry})\nDoctor: ${appt.doctorName}\nProcedure: ${appt.treatmentName}\nPreferred Date/Slot: ${appt.preferredDate} ${appt.preferredSlotUtc} via ${appt.videoPlatform}\nMedical Notes: ${appt.medicalNotes || 'Requesting pre-travel review & medical visa invitation letter.'}`
                    )}`}
                    className="rounded-lg border border-slate-200 bg-[#FAF9F6] px-3 py-1.5 text-slate-800 hover:border-teal-700"
                  >
                    Email Hospital Desk ↗
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Travel & Recovery Plans */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              My Travel & Recovery Plans
            </h2>
            <p className="text-sm text-slate-500">
              Round-trip flights, Ola & Uber transfers, and recovery hotel stays
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {travelPlans.length} saved
          </span>
        </div>

        {travelPlans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No travel itineraries saved yet. Open the Travel & Stay Planner to build
            your journey.
          </div>
        ) : (
          <div className="space-y-4">
            {travelPlans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                      {plan.status} • {plan.originAirport} → {plan.destinationAirport}
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">
                      {plan.treatmentName} — {plan.hospitalName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Traveler: {plan.patientName} ({plan.originCountry}) •{' '}
                      {plan.arrivalDate} to {plan.returnDate} ({plan.passengers}{' '}
                      passenger{plan.passengers > 1 ? 's' : ''})
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-[11px] font-medium text-slate-500">
                        Total Package
                      </div>
                      <div className="text-xl font-extrabold text-teal-700">
                        ${Number(plan.totalEstimatedUsd || 0).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTravelPlan(plan.id)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete travel plan"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <Plane className="h-4 w-4 text-teal-700" />
                      Flights ({plan.outboundFlight?.cabinClass})
                    </div>
                    <p className="mt-1 text-slate-600">
                      {plan.outboundFlight?.airline}
                    </p>
                    <p className="mt-0.5 text-slate-500">
                      Out: {plan.outboundFlight?.flightNumber} • Return:{' '}
                      {plan.returnFlight?.flightNumber}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <Car className="h-4 w-4 text-teal-700" />
                      Road Plan ({plan.roadTransfers?.provider})
                    </div>
                    <p className="mt-1 text-slate-600">
                      {plan.roadTransfers?.airportPickupVehicle}
                    </p>
                    <p className="mt-0.5 text-slate-500">
                      Daily: {plan.roadTransfers?.hotelToHospitalDaily} ($
                      {plan.roadTransfers?.estimatedLocalTransportUsd})
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <Hotel className="h-4 w-4 text-teal-700" />
                      {plan.hotelStay?.tier}
                    </div>
                    <p className="mt-1 text-slate-600">
                      {plan.hotelStay?.nights} nights ({plan.hotelStay?.distanceToHospitalKm}{' '}
                      km to hospital)
                    </p>
                    <p className="mt-0.5 text-slate-500">
                      Hotel total: ${plan.hotelStay?.totalHotelUsd}
                    </p>
                    {plan.hotelStay?.amenities && (
                      <p className="mt-1 text-[11px] text-slate-500">
                        {plan.hotelStay.amenities}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 text-[11px] font-semibold">
                  <a
                    href={`https://www.google.com/travel/flights?q=Flights+to+${plan.destinationAirport || 'DEL'}+from+${plan.originAirport || 'DUB'}+on+${plan.arrivalDate}+through+${plan.returnDate}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 text-slate-800 hover:border-teal-700"
                  >
                    Google Flights ↗
                  </a>
                  <a
                    href={`https://www.booking.com/searchresults.html?ss=${encodeURIComponent(plan.destinationCity || 'India')}&checkin=${plan.arrivalDate}&checkout=${plan.returnDate}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 text-slate-800 hover:border-teal-700"
                  >
                    Booking.com ↗
                  </a>
                  <a
                    href="https://m.uber.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 text-slate-800 hover:border-teal-700"
                  >
                    Uber ↗
                  </a>
                  <a
                    href="https://book.olacabs.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 text-slate-800 hover:border-teal-700"
                  >
                    Ola ↗
                  </a>
                  <a
                    href="https://www.rapido.bike/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 text-slate-800 hover:border-teal-700"
                  >
                    Rapido ↗
                  </a>
                  <a
                    href="https://www.zomato.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 text-slate-800 hover:border-teal-700"
                  >
                    Zomato Meals ↗
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
