# V11 — Official branding

Uses the supplied original logo in the application header and a cropped emblem as the browser icon. Clinical modules unchanged from V10.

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

## V4
Adds I&O occurrence counts and measured volumes, session totals, and a front/back interactive LDA avatar with placement, assessment, treatment, removal and linked drain output. Existing V3 storage key retained. Simulation only. No wound photo viewer, healing graph, or shift-specific totals yet. Not production build tested.

## V5 additions
Patient-specific local messaging with role-switch replies, SBAR and read marking. Reusable assessment macros and copy-forward into unsigned drafts (verify every finding). Unified flowsheet navigation includes I&O and educational Johns Hopkins fall-risk fields. Official scoring is not implemented; faculty must verify scores and licensing. The I&O ledger remains separate from spreadsheet entries; do not duplicate documentation. No network messaging, secure authentication or cross-device delivery. Build and browser testing not performed.

## V6 layout
Screenshot-inspired three-column chart workspace, persistent left navigation, patient banner, compact flowsheets, provider messaging and USB HID barcode entry. Barcode matching is a simulation, not a clinical safety engine. The avatar is a simplified SVG. Macros remain in the flowsheet toolbar. Local storage and role switching remain demo-only. No production build or physical scanner testing has been performed.

## V7 update
- MAR shift grid groups doses by medication, dose and route. Select a dose to verify wristband and medication with a USB/Bluetooth HID scanner configured to send Enter. Example James wristband SIM-10025; furosemide SIM-MED-001. Use the MRN shown in the chart. Duplicate barcode matches require selecting a dose. Clinical checks are manual attestations, not a drug interaction engine. Exceptions require a reason. Brain reads the same medication status.
- Male/female illustrated body maps, front/back, approximate region and laterality recognition; peripheral IV gauge required, tube size and insertion details supported.
- Results workspace: instructor can release component-level lab panels and textual imaging reports. No actual imaging viewer or automatic reference ranges.
- Existing local storage is retained; existing sessions may not include new seed doses. Reset only if you intend to discard existing local data.
- JSX syntax checked using TypeScript parser; no production build or physical scanner test performed. No new dependencies. Simulation only.

## V8
Redesigned Results Review with category navigation, search, abnormal/status filters, report tables and component history. Existing data retained; no fabricated results added. Imaging reports remain text-only.

## V9 order entry
Orders tab supports simulated telephone/verbal read-back, provider entry, acknowledgement and instructor co-sign. Medication orders generate MAR doses and Brain entries; other orders generate Brain tasks. Results must still be released separately. Schedules are a single 24-hour simulation cycle; local role switching and browser storage are not production authentication or electronic signatures.

## V10 order catalog
438 curated simulation presets, brand aliases, category filtering, custom order fallback and editable composer. Medication dose and route require explicit entry; catalog is not a comprehensive drug database. Imaging contrast and laterality are editable. Existing local storage and single-day scheduling limitations remain.

## V12
32 original educational care plan presets, searchable by category and text, editable before signing, patient-specific intervention completion and evaluation history. Existing legacy care plan entries remain stored but are not migrated into the new workspace. Browser storage only.

## V13 public website
The root `/` is now the marketing homepage; the existing V12 simulation is at `/clinical`. The demo uses the same browser storage key. The homepage uses the supplied logo and a clearly labeled concept image. Institutional licensing, contact collection and authentication are not implemented. No new dependencies. Run `npm install` and `npm run build` before deploying.

## V14
Light homepage based on approved visual; cropped concept artwork, live navigation and EHR links. Demo request buttons lead to contact information; no lead backend.

V15: Isolate clinical stylesheet from root layout and explicitly reset marketing layout.

V16: Instructor imaging library and provider notes. Synthetic image illustrations are not diagnostic or validated against reports. Review all templates before teaching. Browser-local storage and role switch only.

V18: unified Notes, expanded seeded documentation, collapsible diagnostic reports and image links where assets exist. Synthetic images are not validated.

V19: compact chart sidebar, five synthetic portraits, chronological selectable notes table and independent document scrolling. Browser and production build not tested.
