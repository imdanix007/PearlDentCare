using PearlDentCare.Api.Models;
using PearlDentCare.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace PearlDentCare.Api.Data;

public static class SeedData
{
    public static async Task EnsureSeededAsync(AppDbContext db, CancellationToken cancellationToken = default)
    {
        if (!await db.ClinicSettings.AnyAsync(cancellationToken))
        {
            db.ClinicSettings.Add(new ClinicSettings
            {
                ClinicName = "PearlDentCare",
                Address = "42 Residency Road, Bengaluru 560025",
                Phone = "+91 80 4123 8900",
                CurrencySymbol = "₹",
                RequirePin = false,
                ReceptionistPinHash = ClinicHelpers.HashPin("1234"),
                AdminPinHash = ClinicHelpers.HashPin("9999")
            });
            await db.SaveChangesAsync(cancellationToken);
        }

        if (!await db.Doctors.AnyAsync(cancellationToken))
        {
            db.Doctors.AddRange(
                new Doctor
                {
                    Name = "Dr. Ananya Sharma",
                    Specialty = "General & Cosmetic Dentistry",
                    Phone = "+91 98450 11223",
                    ColorTag = "#0d9488",
                    WorkStartTime = new TimeOnly(9, 0),
                    WorkEndTime = new TimeOnly(19, 0),
                    SlotMinutes = 30,
                    IsActive = true
                },
                new Doctor
                {
                    Name = "Dr. Vikram Patel",
                    Specialty = "Endodontist (Root Canal)",
                    Phone = "+91 98450 44556",
                    ColorTag = "#2563eb",
                    WorkStartTime = new TimeOnly(10, 0),
                    WorkEndTime = new TimeOnly(19, 0),
                    SlotMinutes = 30,
                    IsActive = true
                },
                new Doctor
                {
                    Name = "Dr. Meera Nair",
                    Specialty = "Orthodontist & Braces",
                    Phone = "+91 98450 77889",
                    ColorTag = "#7c3aed",
                    WorkStartTime = new TimeOnly(9, 30),
                    WorkEndTime = new TimeOnly(18, 30),
                    SlotMinutes = 30,
                    IsActive = true
                }
            );
            await db.SaveChangesAsync(cancellationToken);
        }

        if (!await db.TreatmentTypes.AnyAsync(cancellationToken))
        {
            db.TreatmentTypes.AddRange(
                new TreatmentType { Name = "Initial Consultation & Checkup", DefaultFee = 500m, DefaultDurationMinutes = 30 },
                new TreatmentType { Name = "Scaling & Polishing", DefaultFee = 1200m, DefaultDurationMinutes = 30 },
                new TreatmentType { Name = "Composite Filling", DefaultFee = 1500m, DefaultDurationMinutes = 30 },
                new TreatmentType { Name = "Root Canal Treatment (RCT)", DefaultFee = 4500m, DefaultDurationMinutes = 60 },
                new TreatmentType { Name = "Zirconia Crown", DefaultFee = 8000m, DefaultDurationMinutes = 45 },
                new TreatmentType { Name = "Simple Tooth Extraction", DefaultFee = 1200m, DefaultDurationMinutes = 30 },
                new TreatmentType { Name = "Wisdom Tooth Extraction", DefaultFee = 3500m, DefaultDurationMinutes = 45 },
                new TreatmentType { Name = "Braces Adjustment / Ortho Follow-up", DefaultFee = 1000m, DefaultDurationMinutes = 30 },
                new TreatmentType { Name = "Dental X-Ray (RVG)", DefaultFee = 300m, DefaultDurationMinutes = 15 },
                new TreatmentType { Name = "Emergency Pain Relief", DefaultFee = 700m, DefaultDurationMinutes = 30 }
            );
            await db.SaveChangesAsync(cancellationToken);
        }

        if (!await db.Patients.AnyAsync(cancellationToken))
        {
            var patients = new List<Patient>
            {
                new() { FullName = "Rohan Kulkarni", Phone = "+91 98801 23456", PhoneNormalized = "919880123456", Gender = "Male", MedicalNotes = "Mild penicillin allergy" },
                new() { FullName = "Priya Deshmukh", Phone = "+91 98802 34567", PhoneNormalized = "919880234567", Gender = "Female" },
                new() { FullName = "Arjun Menon", Phone = "+91 98803 45678", PhoneNormalized = "919880345678", Gender = "Male", MedicalNotes = "Hypertension - controlled" },
                new() { FullName = "Sneha Iyer", Phone = "+91 98804 56789", PhoneNormalized = "919880456789", Gender = "Female" },
                new() { FullName = "Karthik Rao", Phone = "+91 98805 67890", PhoneNormalized = "919880567890", Gender = "Male" }
            };
            db.Patients.AddRange(patients);
            await db.SaveChangesAsync(cancellationToken);

            var doctors = await db.Doctors.OrderBy(d => d.Id).ToListAsync(cancellationToken);
            var treatments = await db.TreatmentTypes.OrderBy(t => t.Id).ToListAsync(cancellationToken);

            var istOffset = TimeSpan.FromMinutes(330);
            var todayIst = DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(istOffset).DateTime);

            DateTimeOffset IstSlot(int hour, int minute, int dayOffset = 0) =>
                new DateTimeOffset(todayIst.AddDays(dayOffset).ToDateTime(new TimeOnly(hour, minute)), istOffset).ToUniversalTime();

            var planItemRct = new ProcedurePlanItem
            {
                PatientId = patients[0].Id,
                DoctorId = doctors[1].Id,
                TreatmentTypeId = treatments[3].Id,
                ProcedureName = "Root Canal Treatment (RCT)",
                ToothNumber = "#36",
                EstimatedFee = 4500m,
                Status = ProcedurePlanStatus.Completed,
                Notes = "Single sitting obturation completed",
                UpdatedByRole = "Doctor"
            };
            var planItemCrown = new ProcedurePlanItem
            {
                PatientId = patients[0].Id,
                DoctorId = doctors[0].Id,
                TreatmentTypeId = treatments[4].Id,
                ProcedureName = "Zirconia Crown",
                ToothNumber = "#36",
                EstimatedFee = 8000m,
                Status = ProcedurePlanStatus.Planned,
                RecommendedDate = todayIst.AddDays(7),
                Notes = "Crown prep and impression after 1 week",
                UpdatedByRole = "Doctor"
            };
            var planItemOrtho = new ProcedurePlanItem
            {
                PatientId = patients[3].Id,
                DoctorId = doctors[2].Id,
                TreatmentTypeId = treatments[7].Id,
                ProcedureName = "Braces Adjustment / Ortho Follow-up",
                EstimatedFee = 1000m,
                Status = ProcedurePlanStatus.Planned,
                RecommendedDate = todayIst.AddDays(28),
                Notes = "Monthly archwire tightening",
                UpdatedByRole = "Doctor"
            };
            db.ProcedurePlanItems.AddRange(planItemRct, planItemCrown, planItemOrtho);
            await db.SaveChangesAsync(cancellationToken);

            var apptCompletedPaid = new Appointment
            {
                PatientId = patients[1].Id,
                DoctorId = doctors[0].Id,
                TreatmentTypeId = treatments[1].Id,
                ReasonForVisit = "Scaling & Polishing",
                ScheduledStart = IstSlot(9, 30),
                ScheduledEnd = IstSlot(10, 0),
                Status = AppointmentStatus.Completed,
                CheckedInAt = IstSlot(9, 25),
                StartedAt = IstSlot(9, 32),
                CompletedAt = IstSlot(10, 2),
                CallNotes = "Routine 6-month cleaning",
                ClinicalNotes = "Full mouth ultrasonic scaling & polishing done.",
                TotalFee = 1200m,
                Discount = 0m,
                NetFee = 1200m,
                AmountPaid = 1200m,
                PaymentStatus = PaymentStatus.Paid
            };

            var apptCompletedPartial = new Appointment
            {
                PatientId = patients[0].Id,
                DoctorId = doctors[1].Id,
                TreatmentTypeId = treatments[3].Id,
                ProcedurePlanItemId = planItemRct.Id,
                ReasonForVisit = "Root Canal Treatment (RCT)",
                ScheduledStart = IstSlot(10, 30),
                ScheduledEnd = IstSlot(11, 30),
                Status = AppointmentStatus.Completed,
                CheckedInAt = IstSlot(10, 20),
                StartedAt = IstSlot(10, 35),
                CompletedAt = IstSlot(11, 25),
                ToothNumber = "#36",
                CallNotes = "Throbbing pain in lower left molar",
                ClinicalNotes = "RCT completed for #36. Advised Zirconia crown next week.",
                FollowUpRecommendedDate = todayIst.AddDays(7),
                FollowUpNotes = "Crown preparation for #36",
                FollowUpBooked = false,
                TotalFee = 4500m,
                Discount = 0m,
                NetFee = 4500m,
                AmountPaid = 2500m,
                PaymentStatus = PaymentStatus.Partial
            };

            var apptInConsult = new Appointment
            {
                PatientId = patients[2].Id,
                DoctorId = doctors[0].Id,
                TreatmentTypeId = treatments[2].Id,
                ReasonForVisit = "Composite Filling",
                ScheduledStart = IstSlot(11, 30),
                ScheduledEnd = IstSlot(12, 0),
                Status = AppointmentStatus.InConsultation,
                CheckedInAt = IstSlot(11, 22),
                StartedAt = IstSlot(11, 33),
                CallNotes = "Sensitivity to cold water upper right"
            };

            var apptWaiting = new Appointment
            {
                PatientId = patients[3].Id,
                DoctorId = doctors[2].Id,
                TreatmentTypeId = treatments[7].Id,
                ReasonForVisit = "Braces Adjustment / Ortho Follow-up",
                ScheduledStart = IstSlot(12, 0),
                ScheduledEnd = IstSlot(12, 30),
                Status = AppointmentStatus.Waiting,
                CheckedInAt = IstSlot(11, 50),
                CallNotes = "Monthly orthodontic check"
            };

            var apptScheduled = new Appointment
            {
                PatientId = patients[4].Id,
                DoctorId = doctors[0].Id,
                TreatmentTypeId = treatments[0].Id,
                ReasonForVisit = "Initial Consultation & Checkup",
                ScheduledStart = IstSlot(16, 0),
                ScheduledEnd = IstSlot(16, 30),
                Status = AppointmentStatus.Scheduled,
                CallNotes = "New patient called for general dental checkup"
            };

            db.Appointments.AddRange(apptCompletedPaid, apptCompletedPartial, apptInConsult, apptWaiting, apptScheduled);
            await db.SaveChangesAsync(cancellationToken);

            db.Payments.AddRange(
                new Payment
                {
                    AppointmentId = apptCompletedPaid.Id,
                    PatientId = patients[1].Id,
                    DoctorId = doctors[0].Id,
                    Amount = 1200m,
                    PaymentMethod = PaymentMethod.UPI,
                    ReferenceNumber = "UPI-40918273",
                    RecordedByRole = "Doctor",
                    RecordedByName = doctors[0].Name,
                    RecordedAt = apptCompletedPaid.CompletedAt!.Value
                },
                new Payment
                {
                    AppointmentId = apptCompletedPartial.Id,
                    PatientId = patients[0].Id,
                    DoctorId = doctors[1].Id,
                    Amount = 2500m,
                    PaymentMethod = PaymentMethod.Cash,
                    Notes = "Advance paid; ₹2,000 balance due on next visit",
                    RecordedByRole = "Doctor",
                    RecordedByName = doctors[1].Name,
                    RecordedAt = apptCompletedPartial.CompletedAt!.Value
                }
            );

            db.Expenses.AddRange(
                new Expense
                {
                    ExpenseDate = todayIst,
                    Category = "Dental Lab",
                    Description = "Zirconia & PFM lab crowns batch",
                    Vendor = "Precision Dental Lab",
                    Amount = 1800m,
                    PaymentMethod = PaymentMethod.BankTransfer
                },
                new Expense
                {
                    ExpenseDate = todayIst,
                    Category = "Supplies & Consumables",
                    Description = "Gloves, masks, composite syringes",
                    Vendor = "MediDent Supply Co.",
                    Amount = 950m,
                    PaymentMethod = PaymentMethod.Cash
                }
            );

            await db.SaveChangesAsync(cancellationToken);
        }
    }
}
