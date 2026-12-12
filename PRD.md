# Product Requirements Document (PRD): PearlDentCare — Dental Clinic Appointment & Simple Accounting Web App

**Status:** Approved / Ready for Implementation  
**Last Updated:** 2026-12-12  
**Target Stack:** React (TypeScript) + ASP.NET Core Web API + PostgreSQL (via Podman)  
**Default Currency:** `₹` (INR, configurable in Settings)

---

## 1. Overview & Problem Statement

Small-to-mid-sized dental clinics (2–5 doctors, single location) often rely on paper registers, WhatsApp/phone notes, and disconnected spreadsheets for scheduling and daily cash tallying. This leads to:
- Slow appointment lookup when a patient calls the front desk.
- Double-booked doctor time slots or unclear waiting-room status.
- Missed or forgotten fee entries after a consultation finishes.
- End-of-day cash/digital reconciliation headaches and no visibility into unpaid patient dues or net clinic income.

**PearlDentCare** unifies the front-desk call-to-appointment workflow, the doctor's consultation-to-fee-entry workflow, and a simple clinic accounting ledger in one fast, role-aware web application.

---

## 2. Goals & Non-Goals

### Goals (MVP)
1. **Sub-30-Second Call-to-Book Workflow:** Receptionist searches or creates a patient by phone number, picks an available doctor & time slot, and books the appointment without page reloads.
2. **Real-Time Clinic Queue Tracking:** Clear status transitions (`Scheduled` → `Waiting` → `In Consultation` → `Completed` / `Cancelled` / `No-Show`).
3. **Seamless Post-Consultation Fee Entry:** Immediately upon marking a consultation complete, the Doctor records treatment notes, total fee, discount (if any), fees received, and payment method (`Cash`, `Card`, `UPI/Online`, `Bank Transfer`).
4. **Procedure Plans & Next-Visit Scheduling:** Doctor (or Receptionist) can build a multi-step Procedure Plan for a patient (e.g., *Root Canal → Crown*) and immediately schedule the next follow-up appointment from the consultation completion screen or patient profile.
5. **Partial Payments & Patient Dues:** Track `Net Fee`, `Amount Received`, and `Balance Due` per visit, allowing receptionists or doctors to collect remaining balances later.
6. **Simple Clinic Accounting:** Automated income ledger from patient payments, manual clinic expense logging, doctor-wise revenue breakdown, and an End-of-Day (EOD) cash & payment-mode summary.
7. **Frictionless Role Switching:** Fast top-bar role switcher (`Receptionist`, `Doctor`, `Admin / Owner`) with an optional 4-digit PIN lock for clinic privacy.

### Non-Goals (Out of Scope for MVP)
- Full electronic dental charting / odontogram graphics or DICOM X-ray imaging storage.
- Insurance claims clearinghouse / EDI integrations or automated tax/GST filing.
- Patient self-booking portal or automated SMS/WhatsApp reminders (can be Phase 2).
- Multi-branch / multi-clinic inventory & payroll management.

---

## 3. Target Users & Personas

| Role | Primary Responsibilities | Key Views |
| :--- | :--- | :--- |
| **Receptionist (Front Desk)** | Answers incoming phone calls, looks up/registers patients, books/reschedules appointments, checks patients in upon arrival, collects follow-up dues, prints receipts. | Today's Schedule & Calendar, Quick Call Booking Drawer, Patient Directory, Receipts/Dues |
| **Doctor (Dentist, 2–5 per clinic)** | Reviews their personal daily queue, conducts consultation, logs brief clinical/tooth notes, completes appointment, and enters fees received from patient. | Doctor Queue ("My Patients Today"), Consultation & Fee Entry Modal, Doctor Daily Summary |
| **Admin / Clinic Owner** | Reviews daily/monthly collections, cash vs. digital split, outstanding patient balances, logs clinic expenses, manages doctors, treatment fee catalog, and PIN settings. | Accounting Dashboard, Payment Ledger, Expense Tracker, EOD Closing Report, Clinic Settings |

---

## 4. Core User Flows

### Flow 1: Receptionist Receives a Call & Books an Appointment
1. Receptionist clicks **"+ New Appointment"** (or presses keyboard shortcut `N`).
2. Receptionist types the caller's **Phone Number** or **Name**:
   - **Returning patient:** Auto-suggests matching patient(s), displaying last visit date and any **outstanding balance due**.
   - **New patient:** Inline quick-create fields expand (`Full Name`, `Phone`, optional `Age/DOB`, `Allergies/Medical Notes`) without leaving the booking drawer.
3. Receptionist selects:
   - **Doctor** (or views all doctors' availability side-by-side)
   - **Date & Time Slot** (unavailable/booked slots are visually marked; overlapping bookings are blocked unless explicitly overridden for an emergency walk-in)
   - **Visit / Treatment Type** (e.g., *Consultation*, *Scaling & Cleaning*, *Filling*, *Root Canal*, *Extraction*, *Crown*, *Orthodontics*, *Emergency*)
   - **Call Notes** (e.g., *"Severe pain lower right molar"*)
4. Saves appointment → status is `Scheduled`.

### Flow 2: Patient Arrival & Check-In
1. When the patient arrives at the clinic, the Receptionist locates them in **Today's Schedule** and clicks **"Check In"**.
2. Status updates to `Waiting` with a `CheckedInAt` timestamp (visible in the Doctor's queue with wait duration).

### Flow 3: Doctor Consultation, Fee Entry, Procedure Plan & Next Visit
1. Doctor switches to their profile (e.g., *Doctor → Dr. Ananya Sharma*) and sees **My Today's Queue** ordered by check-in / appointment time.
2. Doctor clicks **"Start Consultation"** → status becomes `In Consultation`.
3. Once consultation completes, Doctor clicks **"Complete & Enter Fees"**, opening the completion modal:
   - **Treatment / Procedure Performed** (pre-filled from booking or linked to an active Procedure Plan step) & **Tooth # / Clinical Notes** (optional).
   - **Total Fee** (auto-populated from Treatment Catalog default, editable).
   - **Discount** (optional amount + reason).
   - **Net Fee** (computed: `Total Fee - Discount`).
   - **Fees Received Now** (defaults to `Net Fee` for fast 1-click completion; editable for partial payment or `₹0` if unpaid).
   - **Payment Method**: `Cash`, `Card`, `UPI / Online`, `Bank Transfer`.
   - **Payment Reference / Notes** (optional, e.g., UPI ref or receipt note).
   - **Add to Procedure Plan (Optional):** Doctor can add upcoming recommended procedures (e.g., *Zirconia Crown — Tooth #36 — Est. ₹8,000*) directly to the patient's Procedure Plan.
   - **Schedule Next Visit (Optional):** Toggle **"Schedule Follow-Up Appointment"** right inside completion to pick a follow-up date, time slot (with conflict check), doctor, and planned procedure — or flag **"Follow-Up Recommended"** so the Receptionist sees it in the Front-Desk Follow-Up Queue at checkout.
4. On submit:
   - Appointment status becomes `Completed` (and any linked Procedure Plan step can be marked `Completed`).
   - Payment status becomes `Paid` (`Balance = 0`), `Partial` (`0 < Paid < Net`), or `Unpaid` (`Paid = 0`).
   - If `Fees Received Now > 0`, a record is inserted into the **Payments** ledger automatically.
   - Any new Procedure Plan items and/or Next Visit appointment are created atomically.

### Flow 4: Follow-Up Balance Collection & Receipts
1. Patients with `Partial` or `Unpaid` visits appear with a **"Due"** badge in Today's Schedule, Patient Profile, and Accounting → Outstanding Dues.
2. Receptionist (or Doctor) clicks **"Collect Balance"**, enters the amount received and payment method, creating a new payment record and updating the appointment's `AmountPaid` and `PaymentStatus`.
3. Printable/PDF-ready **Patient Receipt** can be opened for any completed/paid visit.

### Flow 5: Simple Accounting & End-of-Day (EOD) Closing
1. Admin/Receptionist opens **Accounting**:
   - **Filter by Date Range:** Today, This Week, This Month, or Custom Range.
   - **Top KPI Cards:**
     - **Total Billed** (sum of `NetFee` for completed visits)
     - **Total Collected** (sum of `Payments.Amount` in period)
     - **Outstanding Dues** (unpaid balances across patients)
     - **Total Expenses** (sum of `Expenses.Amount` in period)
     - **Net Income** (`Total Collected - Total Expenses`)
   - **Collection by Payment Mode:** Cash vs. Card vs. UPI/Online vs. Bank Transfer (critical for front-desk cash drawer reconciliation).
   - **Revenue by Doctor:** Completed appointments count, billed amount, and collected amount per doctor.
   - **Payments Ledger:** Searchable/filterable table of every fee transaction.
   - **Expenses Tracker:** Add/edit/delete clinic expenses (`Dental Lab`, `Consumables & Supplies`, `Rent & Utilities`, `Staff`, `Equipment`, `Other`).
   - **Export / Print:** CSV export for Payments & Expenses, plus a clean **Print EOD Report** view.

---

## 5. Functional Requirements

### 5.1 Role Switcher & Access Control
- Header bar includes a **Role Switcher**:
  - `Receptionist`
  - `Doctor` (prompts selection of specific active doctor)
  - `Admin`
- **Optional 4-Digit PIN Lock:** Configurable in Settings (`Require PIN for Doctor/Admin switch`). Default can be off for rapid onboarding, or enabled per role/doctor on shared clinic machines.
- UI adapts cleanly per role:
  - **Receptionist:** Schedule & Calendar, Quick Booking, Patient Lookup, Procedure Plan updates & Next-Visit / Follow-Up scheduling, Receipts & Dues Collection.
  - **Doctor:** Focused "My Queue" + Consultation/Fee Entry + Procedure Plan updates & Next-Visit scheduling + own daily earnings summary (optionally hides clinic-wide expenses/other doctors' revenue).
  - **Admin:** Full access to Schedule, Patients & Procedure Plans, Accounting, Expenses, Doctor Management, Treatment Catalog, and Settings.

### 5.2 Appointment & Schedule Management
- **Views:**
  - **Day Timeline / Multi-Doctor Columns:** Each active doctor as a column with time slots (e.g., 15- or 30-min increments), color-coded by status.
  - **List / Queue View:** Fast table/card view for today's check-ins and status changes.
- **Conflict Prevention:** Backend validates that a doctor cannot have two overlapping active (`Scheduled`, `Waiting`, `InConsultation`) appointments, unless an explicit `allowOverlap` (Emergency Walk-In) flag is passed.
- **Reschedule & Cancel:** Receptionist can reschedule date/time/doctor or mark `Cancelled` / `No-Show` with an optional reason.

### 5.3 Patient Management & Procedure Plans
- Searchable by **Name** or **Phone** (normalized search ignoring spaces/dashes).
- **Shared Doctor & Receptionist Access:** Both the **Doctor** and **Receptionist** (as well as Admin) can create, update, reorder/change status of, or remove items in a patient's Procedure Plan, and schedule, reschedule, or update follow-up next-visit appointments.
- Patient Detail Drawer showing:
  - Demographics & medical/allergy alert banner.
  - **Procedure Plan Tab / Section:** Ordered list of planned procedures (`Procedure Name`, `Tooth #`, `Estimated Fee`, `Status`: `Planned` / `InProgress` / `Completed` / `Cancelled`, `Notes`), with ability for Doctor or Receptionist to add/edit/update status and one-click **"Schedule Next Visit"** for any planned item.
  - Visit history (date, doctor, treatment, clinical notes, fee billed, amount paid, balance due).
  - Quick action: **"Schedule Next Visit"** or **"Settle Due Balance"**.
- **Pending Follow-Ups View:** Receptionist and Doctor views highlight patients with a recommended follow-up date (`follow_up_recommended_date`) that hasn't been booked yet, allowing 1-click next-visit scheduling or updating.

### 5.4 Simple Accounting & Expense Management
- Immutable payment entries (with optional void/refund entry rather than silent deletion, or Admin-only edit with audit note) to prevent accounting discrepancies.
- Expense categories seeded out-of-the-box: `Dental Lab`, `Supplies & Consumables`, `Rent & Utilities`, `Staff & Payroll`, `Maintenance`, `Miscellaneous`.
- Configurable **Currency Symbol** (defaults to `₹`, supports `$`, `€`, `£`, etc.) in Clinic Settings.

---

## 6. System Architecture & Tech Stack

### 6.1 Stack
- **Frontend:** React 18+ with TypeScript, Vite, Tailwind CSS (or clean CSS modules/design system), React Router, TanStack Query (or clean typed API hooks), Lucide icons.
- **Backend:** ASP.NET Core Web API (.NET 8 or .NET 9), Entity Framework Core, FluentValidation / DataAnnotations, Swagger/OpenAPI.
- **Database:** PostgreSQL 15+ via `Npgsql.EntityFrameworkCore.PostgreSQL`.

### 6.2 Proposed Project Structure
```text
./
├── PRD.md
├── backend/
│   ├── PearlDentCare.Api/
│   │   ├── Controllers/        # Doctors, Patients, Appointments, Payments, Expenses, Accounting, Settings
│   │   ├── Data/               # AppDbContext, Migrations, SeedData
│   │   ├── DTOs/               # Request/Response records
│   │   ├── Models/             # Domain entities
│   │   ├── Services/           # Scheduling conflict & accounting calculation logic
│   │   └── Program.cs
│   └── PearlDentCare.Tests/        # Unit & integration tests
└── frontend/
    ├── src/
    │   ├── api/                # Typed fetch/axios client
    │   ├── components/         # BookingDrawer, FeeModal, RoleSwitcher, ReceiptPrint, etc.
    │   ├── context/            # ActiveRole & ClinicSettings context
    │   ├── pages/              # SchedulePage, DoctorQueuePage, PatientsPage, AccountingPage, SettingsPage
    │   └── App.tsx
    └── package.json
```

---

## 7. Database Schema (PostgreSQL)

### Core Tables
1. **`doctors`**
   - `id` (UUID/Serial PK), `name`, `specialty`, `phone`, `color_tag`, `work_start_time`, `work_end_time`, `slot_minutes`, `pin_hash` (nullable), `is_active`, `created_at`
2. **`patients`**
   - `id` (PK), `full_name`, `phone` (indexed), `phone_normalized` (indexed), `email`, `date_of_birth`, `gender`, `medical_notes`, `created_at`
3. **`treatment_types`**
   - `id` (PK), `name`, `default_fee` (numeric 12,2), `default_duration_minutes`, `is_active`
4. **`procedure_plan_items`**
   - `id` (PK), `patient_id` (FK), `doctor_id` (FK nullable), `treatment_type_id` (FK nullable)
   - `procedure_name`, `tooth_number`, `estimated_fee` (numeric 12,2), `status` (`Planned`, `InProgress`, `Completed`, `Cancelled`)
   - `notes`, `linked_appointment_id` (FK nullable), `created_at`, `updated_at`
5. **`appointments`**
   - `id` (PK), `patient_id` (FK), `doctor_id` (FK), `treatment_type_id` (FK nullable), `procedure_plan_item_id` (FK nullable), `reason_for_visit`
   - `scheduled_start` (timestamptz, indexed), `scheduled_end` (timestamptz)
   - `status` (`Scheduled`, `Waiting`, `InConsultation`, `Completed`, `Cancelled`, `NoShow`)
   - `checked_in_at`, `started_at`, `completed_at`
   - `call_notes`, `clinical_notes`, `tooth_number`, `follow_up_recommended_date` (date nullable), `follow_up_notes`
   - `total_fee` (numeric 12,2), `discount` (numeric 12,2), `net_fee` (numeric 12,2), `amount_paid` (numeric 12,2)
   - `payment_status` (`Pending`, `Paid`, `Partial`, `Unpaid`)
   - `created_at`, `updated_at`
6. **`payments`**
   - `id` (PK), `appointment_id` (FK), `patient_id` (FK), `doctor_id` (FK)
   - `amount` (numeric 12,2), `payment_method` (`Cash`, `Card`, `UPI`, `BankTransfer`)
   - `reference_number`, `notes`, `recorded_by_role`, `recorded_by_name`, `recorded_at` (timestamptz, indexed)
7. **`expenses`**
   - `id` (PK), `expense_date` (date, indexed), `category`, `description`, `vendor`, `amount` (numeric 12,2), `payment_method`, `notes`, `created_at`
8. **`clinic_settings`**
   - `id` (PK), `clinic_name`, `address`, `phone`, `currency_symbol` (default `'₹'`), `require_pin`, `receptionist_pin_hash`, `admin_pin_hash`

---

## 8. API Endpoints (REST Overview)

- **Doctors:** `GET /api/doctors`, `POST /api/doctors`, `PUT /api/doctors/{id}`
- **Treatments:** `GET /api/treatments`, `POST /api/treatments`, `PUT /api/treatments/{id}`
- **Patients & Procedure Plans:**
  - `GET /api/patients?search=`, `GET /api/patients/{id}`, `POST /api/patients`, `PUT /api/patients/{id}`
  - `GET /api/patients/{id}/procedure-plan`, `POST /api/patients/{id}/procedure-plan`
  - `PUT /api/procedure-plan/{itemId}`, `DELETE /api/procedure-plan/{itemId}`
- **Appointments:**
  - `GET /api/appointments?date=YYYY-MM-DD&doctorId=&status=`
  - `POST /api/appointments` (supports inline new patient creation, linking a `procedurePlanItemId`, and overlap validation)
  - `PUT /api/appointments/{id}` (reschedule / edit notes)
  - `PATCH /api/appointments/{id}/status` (Check-in, Start Consultation, Cancel, No-Show)
  - `POST /api/appointments/{id}/complete` (Doctor enters clinical notes + fee billed + fee received + payment method + optional new procedure plan items + optional next-visit appointment or follow-up reminder)
- **Payments:**
  - `GET /api/payments?from=&to=&doctorId=&method=`
  - `POST /api/payments` (collect follow-up balance for an appointment)
- **Expenses:**
  - `GET /api/expenses?from=&to=&category=`
  - `POST /api/expenses`, `PUT /api/expenses/{id}`, `DELETE /api/expenses/{id}`
- **Accounting:**
  - `GET /api/accounting/summary?from=&to=` (KPIs, payment-mode breakdown, doctor breakdown, outstanding dues list)
  - `GET /api/accounting/export?from=&to=` (CSV download)
- **Settings & Auth:**
  - `GET /api/settings`, `PUT /api/settings`
  - `POST /api/roles/verify-pin`

---

## 9. UI / UX Design Principles

- **Clinical Calm & Clarity:** Clean light theme with crisp teal/blue accents, high-contrast status pills, and readable tabular numbers (`font-variant-numeric: tabular-nums`) for all times and monetary amounts.
- **Zero-Friction Front Desk:** Phone number search auto-focuses in the booking drawer; returning patients show unpaid dues right away so nothing slips through the cracks.
- **Print-Ready Output:** Clean `@media print` styling for patient fee receipts and the EOD daily cash closing sheet.

---

## 10. Verification & Testing Plan

1. **Backend Unit & API Tests:**
   - Overlap detection prevents double-booking the same doctor while allowing concurrent slots for different doctors.
   - Fee completion math (`NetFee = TotalFee - Discount`, `BalanceDue = NetFee - AmountPaid`, `PaymentStatus` transitions from `Partial` → `Paid` after follow-up payment).
   - Accounting summary totals accurately reconcile `Payments` and `Expenses` across date ranges.
2. **End-to-End Browser Verification (Chrome DevTools / Browser Automation):**
   - Receptionist receives call → creates new patient & books appointment → checks patient in.
   - Doctor switches role → starts consultation → completes consultation & enters partial or full fee received.
   - Accounting dashboard reflects exact fee collected, payment method split, and net income after logging an expense.
   - Verify no console errors, clean network responses, and responsive layout.

---

## 11. Resolved Decisions & Environment Setup

1. **Default Currency:** `₹` (INR), configurable in Clinic Settings.
2. **Procedure Plans & Next Visits:** Doctors and receptionists can create multi-step Procedure Plans per patient and schedule the next follow-up visit directly from Consultation Completion or from a planned procedure item.
3. **Pre-seeded Sample Data:** Seed 3 dentists, common dental procedures with `₹` default fees, sample patients/appointments, and sample clinic expenses for immediate exploration.
4. **Containerized Local Dev (Podman):** `podman` (v5.7.0) and `podman-compose` (v1.5.0) run PostgreSQL and the ASP.NET Core backend via `compose.yaml`, paired with the React (Vite) frontend on Node.js (v26.15.0).
