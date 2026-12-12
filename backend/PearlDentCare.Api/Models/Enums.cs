namespace PearlDentCare.Api.Models;

public enum AppointmentStatus
{
    Scheduled,
    Waiting,
    InConsultation,
    Completed,
    Cancelled,
    NoShow
}

public enum PaymentStatus
{
    Pending,
    Paid,
    Partial,
    Unpaid
}

public enum PaymentMethod
{
    Cash,
    Card,
    UPI,
    BankTransfer
}

public enum ProcedurePlanStatus
{
    Planned,
    InProgress,
    Completed,
    Cancelled
}
