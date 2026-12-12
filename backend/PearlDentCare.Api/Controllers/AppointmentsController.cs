using PearlDentCare.Api.Data;
using PearlDentCare.Api.DTOs;
using PearlDentCare.Api.Mappings;
using PearlDentCare.Api.Models;
using PearlDentCare.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace PearlDentCare.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AppointmentsController(AppDbContext db, SchedulingService schedulingService) : ControllerBase
{
    private IQueryable<Appointment> BaseQuery() =>
        db.Appointments
            .Include(a => a.Patient)
            .Include(a => a.Doctor)
            .Include(a => a.TreatmentType)
            .Include(a => a.Payments)
                .ThenInclude(p => p.Doctor);

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AppointmentDto>>> GetAll(
        [FromQuery] DateOnly? date = null,
        [FromQuery] int? doctorId = null,
        [FromQuery] AppointmentStatus? status = null,
        [FromQuery] bool pendingFollowUps = false,
        [FromQuery] int tzOffsetMinutes = 330)
    {
        var query = BaseQuery().AsQueryable();

        if (pendingFollowUps)
        {
            query = query.Where(a =>
                a.Status == AppointmentStatus.Completed &&
                a.FollowUpRecommendedDate != null &&
                !a.FollowUpBooked);
        }
        else if (date.HasValue)
        {
            var offset = TimeSpan.FromMinutes(tzOffsetMinutes);
            var startUtc = new DateTimeOffset(date.Value.ToDateTime(TimeOnly.MinValue), offset).ToUniversalTime();
            var endUtc = new DateTimeOffset(date.Value.AddDays(1).ToDateTime(TimeOnly.MinValue), offset).ToUniversalTime();
            query = query.Where(a => a.ScheduledStart >= startUtc && a.ScheduledStart < endUtc);
        }

        if (doctorId.HasValue)
        {
            query = query.Where(a => a.DoctorId == doctorId.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(a => a.Status == status.Value);
        }

        var list = await query
            .OrderBy(a => a.ScheduledStart)
            .ToListAsync();

        return Ok(list.Select(a => a.ToDto()).ToList());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AppointmentDto>> GetById(int id)
    {
        var appt = await BaseQuery().FirstOrDefaultAsync(a => a.Id == id);
        if (appt is null)
        {
            return NotFound(new { message = "Appointment not found." });
        }

        return Ok(appt.ToDto());
    }

    [HttpPost]
    public async Task<ActionResult<AppointmentDto>> Create([FromBody] CreateAppointmentRequest req)
    {
        var doctor = await db.Doctors.FindAsync(req.DoctorId);
        if (doctor is null || !doctor.IsActive)
        {
            return BadRequest(new { message = "Selected doctor is invalid or inactive." });
        }

        int patientId;
        if (req.PatientId.HasValue)
        {
            var patientExists = await db.Patients.AnyAsync(p => p.Id == req.PatientId.Value);
            if (!patientExists)
            {
                return BadRequest(new { message = "Selected patient was not found." });
            }
            patientId = req.PatientId.Value;
        }
        else if (req.NewPatient is not null)
        {
            if (string.IsNullOrWhiteSpace(req.NewPatient.FullName) || string.IsNullOrWhiteSpace(req.NewPatient.Phone))
            {
                return BadRequest(new { message = "New patient full name and phone number are required." });
            }

            var newPatient = new Patient
            {
                FullName = req.NewPatient.FullName.Trim(),
                Phone = req.NewPatient.Phone.Trim(),
                PhoneNormalized = ClinicHelpers.NormalizePhone(req.NewPatient.Phone),
                DateOfBirth = req.NewPatient.DateOfBirth,
                Gender = req.NewPatient.Gender?.Trim(),
                MedicalNotes = req.NewPatient.MedicalNotes?.Trim()
            };
            db.Patients.Add(newPatient);
            await db.SaveChangesAsync();
            patientId = newPatient.Id;
        }
        else
        {
            return BadRequest(new { message = "Either an existing patientId or newPatient details must be provided." });
        }

        TreatmentType? treatment = null;
        if (req.TreatmentTypeId.HasValue)
        {
            treatment = await db.TreatmentTypes.FindAsync(req.TreatmentTypeId.Value);
            if (treatment is null)
            {
                return BadRequest(new { message = "Selected treatment type was not found." });
            }
        }

        var duration = req.DurationMinutes ?? treatment?.DefaultDurationMinutes ?? doctor.SlotMinutes;
        if (duration <= 0)
        {
            duration = 30;
        }

        var startUtc = req.ScheduledStart.ToUniversalTime();
        var endUtc = startUtc.AddMinutes(duration);

        if (!req.AllowOverlap)
        {
            var conflict = await schedulingService.FindConflictingAppointmentAsync(req.DoctorId, startUtc, endUtc);
            if (conflict is not null)
            {
                return Conflict(new
                {
                    message = $"{doctor.Name} already has an appointment with {conflict.Patient?.FullName} during this slot."
                });
            }
        }

        var reason = !string.IsNullOrWhiteSpace(req.ReasonForVisit)
            ? req.ReasonForVisit.Trim()
            : treatment?.Name ?? "Consultation";

        var appt = new Appointment
        {
            PatientId = patientId,
            DoctorId = req.DoctorId,
            TreatmentTypeId = req.TreatmentTypeId,
            ProcedurePlanItemId = req.ProcedurePlanItemId,
            ReasonForVisit = reason,
            ScheduledStart = startUtc,
            ScheduledEnd = endUtc,
            Status = AppointmentStatus.Scheduled,
            CallNotes = req.CallNotes?.Trim(),
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow
        };

        db.Appointments.Add(appt);

        if (req.ProcedurePlanItemId.HasValue)
        {
            var planItem = await db.ProcedurePlanItems.FindAsync(req.ProcedurePlanItemId.Value);
            if (planItem is not null && planItem.Status == ProcedurePlanStatus.Planned)
            {
                planItem.Status = ProcedurePlanStatus.InProgress;
                planItem.UpdatedAt = DateTimeOffset.UtcNow;
            }
        }

        await db.SaveChangesAsync();

        if (req.SourceFollowUpAppointmentId.HasValue)
        {
            var source = await db.Appointments.FindAsync(req.SourceFollowUpAppointmentId.Value);
            if (source is not null)
            {
                source.FollowUpBooked = true;
                source.NextAppointmentId = appt.Id;
                source.UpdatedAt = DateTimeOffset.UtcNow;
                await db.SaveChangesAsync();
            }
        }

        var created = await BaseQuery().FirstAsync(a => a.Id == appt.Id);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AppointmentDto>> Update(int id, [FromBody] UpdateAppointmentRequest req)
    {
        var appt = await db.Appointments.FindAsync(id);
        if (appt is null)
        {
            return NotFound(new { message = "Appointment not found." });
        }

        if (appt.Status == AppointmentStatus.Completed)
        {
            return BadRequest(new { message = "Completed appointments cannot be rescheduled." });
        }

        var doctor = await db.Doctors.FindAsync(req.DoctorId);
        if (doctor is null || !doctor.IsActive)
        {
            return BadRequest(new { message = "Selected doctor is invalid or inactive." });
        }

        var duration = req.DurationMinutes > 0 ? req.DurationMinutes : 30;
        var startUtc = req.ScheduledStart.ToUniversalTime();
        var endUtc = startUtc.AddMinutes(duration);

        if (!req.AllowOverlap)
        {
            var conflict = await schedulingService.FindConflictingAppointmentAsync(req.DoctorId, startUtc, endUtc, appt.Id);
            if (conflict is not null)
            {
                return Conflict(new
                {
                    message = $"{doctor.Name} already has an appointment with {conflict.Patient?.FullName} during this slot."
                });
            }
        }

        TreatmentType? treatment = null;
        if (req.TreatmentTypeId.HasValue)
        {
            treatment = await db.TreatmentTypes.FindAsync(req.TreatmentTypeId.Value);
        }

        appt.DoctorId = req.DoctorId;
        appt.TreatmentTypeId = req.TreatmentTypeId;
        appt.ProcedurePlanItemId = req.ProcedurePlanItemId;
        appt.ReasonForVisit = !string.IsNullOrWhiteSpace(req.ReasonForVisit)
            ? req.ReasonForVisit.Trim()
            : treatment?.Name ?? appt.ReasonForVisit;
        appt.ScheduledStart = startUtc;
        appt.ScheduledEnd = endUtc;
        appt.CallNotes = req.CallNotes?.Trim();
        appt.UpdatedAt = DateTimeOffset.UtcNow;

        await db.SaveChangesAsync();
        var updated = await BaseQuery().FirstAsync(a => a.Id == appt.Id);
        return Ok(updated.ToDto());
    }

    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<AppointmentDto>> UpdateStatus(int id, [FromBody] UpdateAppointmentStatusRequest req)
    {
        var appt = await db.Appointments.FindAsync(id);
        if (appt is null)
        {
            return NotFound(new { message = "Appointment not found." });
        }

        var now = DateTimeOffset.UtcNow;
        appt.Status = req.Status;
        appt.UpdatedAt = now;

        switch (req.Status)
        {
            case AppointmentStatus.Waiting:
                appt.CheckedInAt ??= now;
                break;
            case AppointmentStatus.InConsultation:
                appt.CheckedInAt ??= now;
                appt.StartedAt ??= now;
                break;
            case AppointmentStatus.Cancelled:
            case AppointmentStatus.NoShow:
                appt.CancellationReason = req.Reason?.Trim();
                break;
        }

        await db.SaveChangesAsync();
        var updated = await BaseQuery().FirstAsync(a => a.Id == appt.Id);
        return Ok(updated.ToDto());
    }

    [HttpPost("{id:int}/complete")]
    public async Task<ActionResult<AppointmentDto>> Complete(int id, [FromBody] CompleteAppointmentRequest req)
    {
        var appt = await db.Appointments
            .Include(a => a.Doctor)
            .Include(a => a.Patient)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (appt is null)
        {
            return NotFound(new { message = "Appointment not found." });
        }

        if (appt.Status == AppointmentStatus.Completed)
        {
            return BadRequest(new { message = "Appointment is already completed." });
        }

        if (req.TotalFee < 0 || req.Discount < 0 || req.AmountReceived < 0)
        {
            return BadRequest(new { message = "Fees, discount, and amount received cannot be negative." });
        }

        if (req.Discount > req.TotalFee)
        {
            return BadRequest(new { message = "Discount cannot exceed total fee." });
        }

        var netFee = req.TotalFee - req.Discount;
        if (req.AmountReceived > netFee)
        {
            return BadRequest(new { message = "Amount received cannot exceed net fee." });
        }

        if (req.ScheduleNextVisit is not null)
        {
            var nextDoc = await db.Doctors.FindAsync(req.ScheduleNextVisit.DoctorId);
            if (nextDoc is null || !nextDoc.IsActive)
            {
                return BadRequest(new { message = "Selected follow-up doctor is invalid or inactive." });
            }

            var nextDur = req.ScheduleNextVisit.DurationMinutes > 0 ? req.ScheduleNextVisit.DurationMinutes : 30;
            var nextStart = req.ScheduleNextVisit.ScheduledStart.ToUniversalTime();
            var nextEnd = nextStart.AddMinutes(nextDur);

            if (!req.ScheduleNextVisit.AllowOverlap)
            {
                var conflict = await schedulingService.FindConflictingAppointmentAsync(
                    req.ScheduleNextVisit.DoctorId, nextStart, nextEnd);
                if (conflict is not null)
                {
                    return Conflict(new
                    {
                        message = $"Follow-up slot conflict: {nextDoc.Name} already has {conflict.Patient?.FullName} booked at that time."
                    });
                }
            }
        }

        var now = DateTimeOffset.UtcNow;

        if (req.TreatmentTypeId.HasValue)
        {
            appt.TreatmentTypeId = req.TreatmentTypeId;
        }

        if (!string.IsNullOrWhiteSpace(req.ReasonForVisit))
        {
            appt.ReasonForVisit = req.ReasonForVisit.Trim();
        }

        appt.ToothNumber = req.ToothNumber?.Trim();
        appt.ClinicalNotes = req.ClinicalNotes?.Trim();
        appt.TotalFee = req.TotalFee;
        appt.Discount = req.Discount;
        appt.DiscountReason = req.DiscountReason?.Trim();
        appt.NetFee = netFee;
        appt.AmountPaid = req.AmountReceived;
        appt.PaymentStatus = ClinicHelpers.ComputePaymentStatus(netFee, req.AmountReceived);
        appt.Status = AppointmentStatus.Completed;
        appt.CheckedInAt ??= now;
        appt.StartedAt ??= now;
        appt.CompletedAt = now;
        appt.UpdatedAt = now;

        if (req.AmountReceived > 0)
        {
            db.Payments.Add(new Payment
            {
                AppointmentId = appt.Id,
                PatientId = appt.PatientId,
                DoctorId = appt.DoctorId,
                Amount = req.AmountReceived,
                PaymentMethod = req.PaymentMethod,
                ReferenceNumber = req.PaymentReference?.Trim(),
                Notes = req.PaymentNotes?.Trim(),
                RecordedByRole = string.IsNullOrWhiteSpace(req.RecordedByRole) ? "Doctor" : req.RecordedByRole.Trim(),
                RecordedByName = string.IsNullOrWhiteSpace(req.RecordedByName) ? (appt.Doctor?.Name ?? "Doctor") : req.RecordedByName.Trim(),
                RecordedAt = now
            });
        }

        if (req.MarkLinkedPlanItemCompleted && appt.ProcedurePlanItemId.HasValue)
        {
            var linkedItem = await db.ProcedurePlanItems.FindAsync(appt.ProcedurePlanItemId.Value);
            if (linkedItem is not null)
            {
                linkedItem.Status = ProcedurePlanStatus.Completed;
                linkedItem.UpdatedByRole = req.RecordedByRole ?? "Doctor";
                linkedItem.UpdatedAt = now;
            }
        }

        if (req.AddProcedurePlanItems is not null)
        {
            foreach (var itemInput in req.AddProcedurePlanItems)
            {
                if (string.IsNullOrWhiteSpace(itemInput.ProcedureName))
                {
                    continue;
                }

                db.ProcedurePlanItems.Add(new ProcedurePlanItem
                {
                    PatientId = appt.PatientId,
                    DoctorId = itemInput.DoctorId ?? appt.DoctorId,
                    TreatmentTypeId = itemInput.TreatmentTypeId,
                    ProcedureName = itemInput.ProcedureName.Trim(),
                    ToothNumber = itemInput.ToothNumber?.Trim(),
                    EstimatedFee = Math.Max(0m, itemInput.EstimatedFee),
                    Status = ProcedurePlanStatus.Planned,
                    Notes = itemInput.Notes?.Trim(),
                    RecommendedDate = itemInput.RecommendedDate,
                    UpdatedByRole = req.RecordedByRole ?? "Doctor",
                    CreatedAt = now,
                    UpdatedAt = now
                });
            }
        }

        if (req.ScheduleNextVisit is not null)
        {
            var nextInput = req.ScheduleNextVisit;
            var nextDur = nextInput.DurationMinutes > 0 ? nextInput.DurationMinutes : 30;
            var nextStart = nextInput.ScheduledStart.ToUniversalTime();
            var nextEnd = nextStart.AddMinutes(nextDur);

            TreatmentType? nextTreatment = null;
            if (nextInput.TreatmentTypeId.HasValue)
            {
                nextTreatment = await db.TreatmentTypes.FindAsync(nextInput.TreatmentTypeId.Value);
            }

            var nextReason = !string.IsNullOrWhiteSpace(nextInput.ReasonForVisit)
                ? nextInput.ReasonForVisit.Trim()
                : nextTreatment?.Name ?? "Follow-Up Visit";

            var nextAppt = new Appointment
            {
                PatientId = appt.PatientId,
                DoctorId = nextInput.DoctorId,
                TreatmentTypeId = nextInput.TreatmentTypeId,
                ProcedurePlanItemId = nextInput.ProcedurePlanItemId,
                ReasonForVisit = nextReason,
                ScheduledStart = nextStart,
                ScheduledEnd = nextEnd,
                Status = AppointmentStatus.Scheduled,
                CallNotes = nextInput.CallNotes?.Trim() ?? req.FollowUpNotes?.Trim(),
                CreatedAt = now,
                UpdatedAt = now
            };

            db.Appointments.Add(nextAppt);
            await db.SaveChangesAsync();

            appt.FollowUpBooked = true;
            appt.NextAppointmentId = nextAppt.Id;
            appt.FollowUpRecommendedDate = req.FollowUpRecommendedDate ?? DateOnly.FromDateTime(nextInput.ScheduledStart.DateTime);
            appt.FollowUpNotes = req.FollowUpNotes?.Trim() ?? nextReason;
        }
        else if (req.FollowUpRecommendedDate.HasValue)
        {
            appt.FollowUpRecommendedDate = req.FollowUpRecommendedDate;
            appt.FollowUpNotes = req.FollowUpNotes?.Trim();
            appt.FollowUpBooked = false;
        }

        await db.SaveChangesAsync();
        var completed = await BaseQuery().FirstAsync(a => a.Id == appt.Id);
        return Ok(completed.ToDto());
    }
}
