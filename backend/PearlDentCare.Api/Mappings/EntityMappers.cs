using PearlDentCare.Api.DTOs;
using PearlDentCare.Api.Models;

namespace PearlDentCare.Api.Mappings;

public static class EntityMappers
{
    public static DoctorDto ToDto(this Doctor d) => new(
        d.Id,
        d.Name,
        d.Specialty,
        d.Phone,
        d.ColorTag,
        d.WorkStartTime,
        d.WorkEndTime,
        d.SlotMinutes,
        !string.IsNullOrWhiteSpace(d.PinHash),
        d.IsActive
    );

    public static TreatmentTypeDto ToDto(this TreatmentType t) => new(
        t.Id,
        t.Name,
        t.DefaultFee,
        t.DefaultDurationMinutes,
        t.IsActive
    );

    public static ProcedurePlanItemDto ToDto(this ProcedurePlanItem p) => new(
        p.Id,
        p.PatientId,
        p.DoctorId,
        p.Doctor?.Name,
        p.TreatmentTypeId,
        p.ProcedureName,
        p.ToothNumber,
        p.EstimatedFee,
        p.Status,
        p.Notes,
        p.RecommendedDate,
        p.UpdatedByRole,
        p.UpdatedAt
    );

    public static PaymentDto ToDto(this Payment p) => new(
        p.Id,
        p.AppointmentId,
        p.PatientId,
        p.Patient?.FullName ?? "Unknown",
        p.Patient?.Phone ?? "",
        p.DoctorId,
        p.Doctor?.Name ?? "Unknown",
        p.Amount,
        p.PaymentMethod,
        p.ReferenceNumber,
        p.Notes,
        p.RecordedByRole,
        p.RecordedByName,
        p.RecordedAt
    );

    public static AppointmentDto ToDto(this Appointment a) => new(
        a.Id,
        a.PatientId,
        a.Patient?.FullName ?? "Unknown",
        a.Patient?.Phone ?? "",
        a.Patient?.MedicalNotes,
        a.DoctorId,
        a.Doctor?.Name ?? "Unknown",
        a.Doctor?.ColorTag ?? "#0d9488",
        a.TreatmentTypeId,
        a.TreatmentType?.Name,
        a.ProcedurePlanItemId,
        a.ReasonForVisit,
        a.ScheduledStart,
        a.ScheduledEnd,
        a.Status,
        a.CheckedInAt,
        a.StartedAt,
        a.CompletedAt,
        a.CallNotes,
        a.ClinicalNotes,
        a.ToothNumber,
        a.FollowUpRecommendedDate,
        a.FollowUpNotes,
        a.FollowUpBooked,
        a.NextAppointmentId,
        a.TotalFee,
        a.Discount,
        a.DiscountReason,
        a.NetFee,
        a.AmountPaid,
        Math.Max(0m, a.NetFee - a.AmountPaid),
        a.PaymentStatus,
        a.Payments.OrderByDescending(p => p.RecordedAt).Select(p => p.ToDto()).ToList()
    );

    public static ExpenseDto ToDto(this Expense e) => new(
        e.Id,
        e.ExpenseDate,
        e.Category,
        e.Description,
        e.Vendor,
        e.Amount,
        e.PaymentMethod,
        e.Notes,
        e.CreatedAt
    );
}
