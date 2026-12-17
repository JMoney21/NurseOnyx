# NurseOnyx Clinical
Local-first interactive simulation EHR prototype. Fictional data only. Not for patient care.

## Run
Install Node.js 22+, run `npm install`, then `npm run dev`. Open http://localhost:3000. For Vercel, import the GitHub repository as a Next.js project; no environment variables required for this prototype.

## Demo
Select a patient, chart assessments, vitals, notes, care plans, I&O and SBAR. Hourly tasks can be toggled and added. MAR verifies simulated patient and medication barcode strings. Instructor mode can release labs/orders, schedule medications, change vitals, trigger deterioration, reset and export the session. Browser localStorage persists data on the same browser. Role switch is a demo, not authentication.

## Limitations / production roadmap
No Supabase connection, real authentication, multi-school isolation, cross-device synchronization, secure audit trail, clinical decision support, validated medication safety, automatic grading, or FERPA compliance verification. Instructor and student controls share one browser session. Do not enter real patient or student information. Before school pilots, implement server-side authorization, tenant-scoped database policies, secure audit events, instructor/student session separation, scenario validation, accessibility and clinical educator review. Night shift starts empty unless tasks are added. The app is an initial working prototype, not a complete production EHR.

## V2 charting upgrade
Structured flowsheet groups with single/multiple choice findings, comments, signed timestamps and historical columns. Notes workspace supports drafts, signing, templates and linked addenda. Browser storage only; no secure authentication or real-time backend. Clinical content requires faculty validation. No real patient information. Existing V1 browser data remains compatible. Build and browser testing not performed in this environment.

## V3
Patient-by-hour Brain, medication status derived from MAR, vital-sign task completion after all five required values are signed for the scheduled hour, compact flowsheet grid with selected-cell editor and history. Other tasks require manual attestation; lab acknowledgment is not yet linked. Simulation date defaults to December 15, 2026; night shift dates do not automatically roll over. Browser storage uses a new V3 key (no migration). No real patient data. No production build or browser test performed.
