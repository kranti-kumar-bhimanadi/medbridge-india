# MedBridge India — Global Medical Care & Travel Concierge

An end-to-end medical tourism platform for international patients visiting India: compare accredited hospitals & famous specialists, check transparent surgery + travel budgets, book pre-travel virtual consultations, and plan flights, local rides (**Ola, Uber & Rapido**), recovery hotels, therapeutic meals, and the return journey home.

## Live URLs
- **Custom URL:** https://medbridge-india.cloud.run
- **Cloud Run URL:** https://medbridge-india-iakd57hvyq-el.a.run.app

## Features
- **Two-Way Discovery:** Browse **By Famous Hospital** (JCI & NABH accredited) or **By Famous Doctor** across Cardiac, Orthopedics, Neurosurgery, Oncology, Transplant, Fertility & IVF, and Dental & Cosmetic care.
- **All-in-One Budget Plans:** Pre-built sample total budgets + live estimator combining surgery, round-trip flights, **Ola / Uber / Rapido** ground transfers, recovery hotels, and therapeutic meal plans.
- **Pre-Travel Virtual Consultations:** Schedule video consultations (`Google Meet`, `Zoom`, or `Hospital Tele-Portal`) with Google Sign-In & Firestore persistence.
- **Partner Booking Hub:** Quick links to Google Flights, Skyscanner, MakeMyTrip, EaseMyTrip, Uber, Ola, Rapido, Booking.com, Agoda, and Zomato.
- **Care & Budget AI Assistant:** Floating Q&A assistant (`/api/concierge`) for instant budget, doctor, and travel answers.

## Local Development
```bash
bun install
npm run dev
```

## Deploy Updates to Cloud Run
This project runs on **Google Cloud Starter Tier** (`ordinal-quarter-xtpdm`, `asia-south1`). Whenever you push updates to `main`, redeploy with:
```bash
npm run build
CLOUDSDK_CORE_INTERACTIVE_UX_STYLE=OFF gcloud alpha run deploy medbridge-india \
  --project=ordinal-quarter-xtpdm \
  --source . --no-build --base-image=nodejs22 --run-upload \
  --region=asia-south1 --allow-unauthenticated \
  --max=1 --no-cpu-boost \
  --labels=managed-by=antigravity --quiet
```
*(To enable automatic deploys on every `git push`, upgrade the project from Starter Tier to a standard Cloud Billing account and connect this repository in Cloud Run Continuous Deployment.)*
