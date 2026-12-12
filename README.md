# PearlDentCare — Dental Clinic Appointment & Simple Accounting Web App

Full-stack dental clinic management app built with **React (TypeScript + Vite)**, **ASP.NET Core 8 Web API**, and **PostgreSQL 16** (via Podman Compose).

## Features
- **Role Switcher (`Receptionist` / `Doctor` / `Admin`):** Fast top-bar role switching with optional 4-digit PIN lock (`1234` Receptionist, `9999` Admin when enabled in Settings).
- **Receptionist Call-to-Book & Schedule:** Phone/name caller search with inline new-patient creation, multi-doctor column & list views, slot conflict detection (with emergency overlap override), check-in tracking (`Scheduled` → `Waiting` → `InConsultation` → `Completed`), and Pending Next-Visit Follow-Ups queue.
- **Doctor Queue & Post-Consultation Fee Entry (`₹`):** Focused per-doctor queue, tooth/clinical notes, total fee, discount, fees received, payment method (`Cash`, `UPI`, `Card`, `BankTransfer`), partial/unpaid balance tracking, adding upcoming procedures to the patient's **Procedure Plan**, and scheduling the **Next Visit** directly.
- **Shared Procedure Plans:** Both Doctor and Receptionist can add, edit, update status (`Planned`, `InProgress`, `Completed`, `Cancelled`), or book visits from any patient's Procedure Plan.
- **Simple Accounting & EOD Closing:** Date-range KPIs (Billed, Collected, Clinic Expenses, Net Income, Outstanding Patient Dues), Cash/UPI/Card/Bank breakdown, Doctor-wise revenue, Payments Ledger, Expense Tracker, Printable Patient Receipts & EOD Reports, and CSV Export.
- **Clinic Themes & Dark Mode:** Switch between 5 themes (**Clinical Teal**, **Sapphire Medical**, **Emerald Studio**, **Warm Ivory**, and **Midnight Slate** dark mode) from the top bar or Settings.

## Running Locally

### 1. Start PostgreSQL & ASP.NET Core API (Podman Compose)
```bash
podman-compose up -d --build
```
- API health check: `http://localhost:5080/health`
- Swagger UI (Development): `http://localhost:5080/swagger`
- PostgreSQL: `localhost:5432` (database `pearldentcare`, user `pearldentcare`)

### 2. Start React Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Run Backend Tests
```bash
podman run --rm -v ./backend:/src:Z -w /src/PearlDentCare.Tests mcr.microsoft.com/dotnet/sdk:8.0 dotnet test
```
