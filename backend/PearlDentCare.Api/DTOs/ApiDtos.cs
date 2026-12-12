using PearlDentCare.Api.Models;

namespace PearlDentCare.Api.DTOs;

public record DoctorDto(
    int Id,
    string Name,
    string Specialty,
    string Phone,
    string ColorTag,
    TimeOnly WorkStartTime,
    TimeOnly WorkEndTime,
    int SlotMinutes,
    bool HasPin,
    bool IsActive
);

public record UpsertDoctorRequest(
    string Name,
    string Specialty,
    string Phone,
    string ColorTag,
    TimeOnly WorkStartTime,
    TimeOnly WorkEndTime,
    int SlotMinutes,
    string? Pin,
    bool IsActive
);

public record TreatmentTypeDto(
    int Id,
    string Name,
    decimal DefaultFee,
    int DefaultDurationMinutes,
    bool IsActive
);

public record UpsertTreatmentRequest(
    string Name,
    decimal DefaultFee,
    int DefaultDurationMinutes,
    bool IsActive
);

public record PatientSummaryDto(
    int Id,
    string FullName,
    string Phone,
    string? Email,
    DateOnly? DateOfBirth,
    string? Gender,
    string? MedicalNotes,
    DateTimeOffset? LastVisitAt,
    decimal OutstandingBalance,
    int PlannedProceduresCount
);

public record ProcedurePlanItemDto(
    int Id,
    int PatientId,
    int? DoctorId,
    string? DoctorName,
    int? TreatmentTypeId,
    string ProcedureName,
    string? ToothNumber,
    decimal EstimatedFee,
    ProcedurePlanStatus Status,
    string? Notes,
    DateOnly? RecommendedDate,
    string? UpdatedByRole,
    DateTimeOffset UpdatedAt
);

public record UpsertProcedurePlanItemRequest(
    int? DoctorId,
    int? TreatmentTypeId,
    string ProcedureName,
    string? ToothNumber,
    decimal EstimatedFee,
    ProcedurePlanStatus Status,
    string? Notes,
    DateOnly? RecommendedDate,
    string? UpdatedByRole
);

public record PatientDetailDto(
    int Id,
    string FullName,
    string Phone,
    string? Email,
    DateOnly? DateOfBirth,
    string? Gender,
    string? MedicalNotes,
    decimal OutstandingBalance,
    IReadOnlyList<ProcedurePlanItemDto> ProcedurePlan,
    IReadOnlyList<AppointmentDto> Appointments
);

public record UpsertPatientRequest(
    string FullName,
    string Phone,
    string? Email,
    DateOnly? DateOfBirth,
    string? Gender,
    string? MedicalNotes
);

public record PaymentDto(
    int Id,
    int AppointmentId,
    int PatientId,
    string PatientName,
    string PatientPhone,
    int DoctorId,
    string DoctorName,
    decimal Amount,
    PaymentMethod PaymentMethod,
    string? ReferenceNumber,
    string? Notes,
    string RecordedByRole,
    string RecordedByName,
    DateTimeOffset RecordedAt
);

public record AppointmentDto(
    int Id,
    int PatientId,
    string PatientName,
    string PatientPhone,
    string? PatientMedicalNotes,
    int DoctorId,
    string DoctorName,
    string DoctorColorTag,
    int? TreatmentTypeId,
    string? TreatmentName,
    int? ProcedurePlanItemId,
    string ReasonForVisit,
    DateTimeOffset ScheduledStart,
    DateTimeOffset ScheduledEnd,
    AppointmentStatus Status,
    DateTimeOffset? CheckedInAt,
    DateTimeOffset? StartedAt,
    DateTimeOffset? CompletedAt,
    string? CallNotes,
    string? ClinicalNotes,
    string? ToothNumber,
    DateOnly? FollowUpRecommendedDate,
    string? FollowUpNotes,
    bool FollowUpBooked,
    int? NextAppointmentId,
    decimal TotalFee,
    decimal Discount,
    string? DiscountReason,
    decimal NetFee,
    decimal AmountPaid,
    decimal BalanceDue,
    PaymentStatus PaymentStatus,
    IReadOnlyList<PaymentDto> Payments
);

public record InlineNewPatientRequest(
    string FullName,
    string Phone,
    DateOnly? DateOfBirth,
    string? Gender,
    string? MedicalNotes
);

public record CreateAppointmentRequest(
    int? PatientId,
    InlineNewPatientRequest? NewPatient,
    int DoctorId,
    int? TreatmentTypeId,
    int? ProcedurePlanItemId,
    string? ReasonForVisit,
    DateTimeOffset ScheduledStart,
    int? DurationMinutes,
    string? CallNotes,
    bool AllowOverlap,
    int? SourceFollowUpAppointmentId
);

public record UpdateAppointmentRequest(
    int DoctorId,
    int? TreatmentTypeId,
    int? ProcedurePlanItemId,
    string? ReasonForVisit,
    DateTimeOffset ScheduledStart,
    int DurationMinutes,
    string? CallNotes,
    bool AllowOverlap
);

public record UpdateAppointmentStatusRequest(
    AppointmentStatus Status,
    string? Reason
);

public record NewPlanItemInput(
    int? DoctorId,
    int? TreatmentTypeId,
    string ProcedureName,
    string? ToothNumber,
    decimal EstimatedFee,
    string? Notes,
    DateOnly? RecommendedDate
);

public record NextVisitInput(
    int DoctorId,
    int? TreatmentTypeId,
    int? ProcedurePlanItemId,
    string? ReasonForVisit,
    DateTimeOffset ScheduledStart,
    int DurationMinutes,
    string? CallNotes,
    bool AllowOverlap
);

public record CompleteAppointmentRequest(
    int? TreatmentTypeId,
    string? ReasonForVisit,
    string? ToothNumber,
    string? ClinicalNotes,
    decimal TotalFee,
    decimal Discount,
    string? DiscountReason,
    decimal AmountReceived,
    PaymentMethod PaymentMethod,
    string? PaymentReference,
    string? PaymentNotes,
    string? RecordedByRole,
    string? RecordedByName,
    bool MarkLinkedPlanItemCompleted,
    IReadOnlyList<NewPlanItemInput>? AddProcedurePlanItems,
    DateOnly? FollowUpRecommendedDate,
    string? FollowUpNotes,
    NextVisitInput? ScheduleNextVisit
);

public record CollectPaymentRequest(
    int AppointmentId,
    decimal Amount,
    PaymentMethod PaymentMethod,
    string? ReferenceNumber,
    string? Notes,
    string? RecordedByRole,
    string? RecordedByName
);

public record ExpenseDto(
    int Id,
    DateOnly ExpenseDate,
    string Category,
    string Description,
    string? Vendor,
    decimal Amount,
    PaymentMethod PaymentMethod,
    string? Notes,
    DateTimeOffset CreatedAt
);

public record UpsertExpenseRequest(
    DateOnly ExpenseDate,
    string Category,
    string Description,
    string? Vendor,
    decimal Amount,
    PaymentMethod PaymentMethod,
    string? Notes
);

public record PaymentMethodBreakdownDto(
    PaymentMethod Method,
    decimal TotalAmount,
    int Count
);

public record DoctorRevenueDto(
    int DoctorId,
    string DoctorName,
    string ColorTag,
    int CompletedCount,
    decimal TotalBilled,
    decimal TotalCollected,
    decimal OutstandingDue
);

public record OutstandingDueDto(
    int AppointmentId,
    int PatientId,
    string PatientName,
    string PatientPhone,
    int DoctorId,
    string DoctorName,
    string ReasonForVisit,
    DateTimeOffset? CompletedAt,
    decimal NetFee,
    decimal AmountPaid,
    decimal BalanceDue
);

public record AccountingSummaryDto(
    DateOnly FromDate,
    DateOnly ToDate,
    decimal TotalBilled,
    decimal TotalCollected,
    decimal TotalExpenses,
    decimal NetIncome,
    decimal TotalOutstandingDues,
    int CompletedVisitsCount,
    IReadOnlyList<PaymentMethodBreakdownDto> ByPaymentMethod,
    IReadOnlyList<DoctorRevenueDto> ByDoctor,
    IReadOnlyList<OutstandingDueDto> OutstandingDues
);

public record ClinicSettingsDto(
    string ClinicName,
    string Address,
    string Phone,
    string CurrencySymbol,
    bool RequirePin,
    bool HasReceptionistPin,
    bool HasAdminPin
);

public record UpdateClinicSettingsRequest(
    string ClinicName,
    string Address,
    string Phone,
    string CurrencySymbol,
    bool RequirePin,
    string? ReceptionistPin,
    string? AdminPin
);

public record VerifyPinRequest(
    string Role,
    int? DoctorId,
    string Pin
);

public record VerifyPinResponse(bool Valid);
