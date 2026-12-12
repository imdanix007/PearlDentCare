namespace DentaFlow.Api.Models;

public class Doctor
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Specialty { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string ColorTag { get; set; } = "#0d9488";
    public TimeOnly WorkStartTime { get; set; } = new(9, 0);
    public TimeOnly WorkEndTime { get; set; } = new(19, 0);
    public int SlotMinutes { get; set; } = 30;
    public string? PinHash { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
}

public class Patient
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string PhoneNormalized { get; set; } = string.Empty;
    public string? Email { get; set; }
    public DateOnly? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? MedicalNotes { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
    public ICollection<ProcedurePlanItem> ProcedurePlanItems { get; set; } = new List<ProcedurePlanItem>();
    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
}

public class TreatmentType
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal DefaultFee { get; set; }
    public int DefaultDurationMinutes { get; set; } = 30;
    public bool IsActive { get; set; } = true;
}

public class ProcedurePlanItem
{
    public int Id { get; set; }
    public int PatientId { get; set; }
    public Patient? Patient { get; set; }

    public int? DoctorId { get; set; }
    public Doctor? Doctor { get; set; }

    public int? TreatmentTypeId { get; set; }
    public TreatmentType? TreatmentType { get; set; }

    public string ProcedureName { get; set; } = string.Empty;
    public string? ToothNumber { get; set; }
    public decimal EstimatedFee { get; set; }
    public ProcedurePlanStatus Status { get; set; } = ProcedurePlanStatus.Planned;
    public string? Notes { get; set; }
    public DateOnly? RecommendedDate { get; set; }
    public string? UpdatedByRole { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class Appointment
{
    public int Id { get; set; }
    public int PatientId { get; set; }
    public Patient? Patient { get; set; }

    public int DoctorId { get; set; }
    public Doctor? Doctor { get; set; }

    public int? TreatmentTypeId { get; set; }
    public TreatmentType? TreatmentType { get; set; }

    public int? ProcedurePlanItemId { get; set; }
    public ProcedurePlanItem? ProcedurePlanItem { get; set; }

    public string ReasonForVisit { get; set; } = string.Empty;
    public DateTimeOffset ScheduledStart { get; set; }
    public DateTimeOffset ScheduledEnd { get; set; }

    public AppointmentStatus Status { get; set; } = AppointmentStatus.Scheduled;
    public DateTimeOffset? CheckedInAt { get; set; }
    public DateTimeOffset? StartedAt { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }

    public string? CallNotes { get; set; }
    public string? ClinicalNotes { get; set; }
    public string? ToothNumber { get; set; }
    public string? CancellationReason { get; set; }

    public DateOnly? FollowUpRecommendedDate { get; set; }
    public string? FollowUpNotes { get; set; }
    public bool FollowUpBooked { get; set; }
    public int? NextAppointmentId { get; set; }

    public decimal TotalFee { get; set; }
    public decimal Discount { get; set; }
    public string? DiscountReason { get; set; }
    public decimal NetFee { get; set; }
    public decimal AmountPaid { get; set; }
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Pending;

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
}

public class Payment
{
    public int Id { get; set; }
    public int AppointmentId { get; set; }
    public Appointment? Appointment { get; set; }

    public int PatientId { get; set; }
    public Patient? Patient { get; set; }

    public int DoctorId { get; set; }
    public Doctor? Doctor { get; set; }

    public decimal Amount { get; set; }
    public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.Cash;
    public string? ReferenceNumber { get; set; }
    public string? Notes { get; set; }
    public string RecordedByRole { get; set; } = "Doctor";
    public string RecordedByName { get; set; } = string.Empty;
    public DateTimeOffset RecordedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class Expense
{
    public int Id { get; set; }
    public DateOnly ExpenseDate { get; set; }
    public string Category { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? Vendor { get; set; }
    public decimal Amount { get; set; }
    public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.Cash;
    public string? Notes { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class ClinicSettings
{
    public int Id { get; set; }
    public string ClinicName { get; set; } = "SmileCare Dental Clinic";
    public string Address { get; set; } = "12 MG Road, Bengaluru 560001";
    public string Phone { get; set; } = "+91 98765 00000";
    public string CurrencySymbol { get; set; } = "₹";
    public bool RequirePin { get; set; }
    public string? ReceptionistPinHash { get; set; }
    public string? AdminPinHash { get; set; }
}
