using PearlDentCare.Api.Data;
using PearlDentCare.Api.DTOs;
using PearlDentCare.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace PearlDentCare.Api.Services;

public class AccountingService(AppDbContext db)
{
    public async Task<AccountingSummaryDto> GetSummaryAsync(
        DateOnly fromDate,
        DateOnly toDate,
        int tzOffsetMinutes = 330,
        CancellationToken cancellationToken = default)
    {
        var offset = TimeSpan.FromMinutes(tzOffsetMinutes);
        var fromUtc = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), offset).ToUniversalTime();
        var toUtc = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), offset).ToUniversalTime();

        var completedAppointmentsInRange = await db.Appointments
            .Include(a => a.Doctor)
            .Where(a => a.Status == AppointmentStatus.Completed)
            .Where(a => a.CompletedAt != null && a.CompletedAt >= fromUtc && a.CompletedAt < toUtc)
            .ToListAsync(cancellationToken);

        var paymentsInRange = await db.Payments
            .Include(p => p.Doctor)
            .Where(p => p.RecordedAt >= fromUtc && p.RecordedAt < toUtc)
            .ToListAsync(cancellationToken);

        var expensesInRange = await db.Expenses
            .Where(e => e.ExpenseDate >= fromDate && e.ExpenseDate <= toDate)
            .ToListAsync(cancellationToken);

        var allOutstandingAppointments = await db.Appointments
            .Include(a => a.Patient)
            .Include(a => a.Doctor)
            .Where(a => a.Status == AppointmentStatus.Completed && a.NetFee > a.AmountPaid)
            .OrderByDescending(a => a.CompletedAt)
            .ToListAsync(cancellationToken);

        var doctors = await db.Doctors
            .Where(d => d.IsActive)
            .OrderBy(d => d.Id)
            .ToListAsync(cancellationToken);

        var totalBilled = completedAppointmentsInRange.Sum(a => a.NetFee);
        var totalCollected = paymentsInRange.Sum(p => p.Amount);
        var totalExpenses = expensesInRange.Sum(e => e.Amount);
        var netIncome = totalCollected - totalExpenses;
        var totalOutstandingDues = allOutstandingAppointments.Sum(a => a.NetFee - a.AmountPaid);

        var byMethod = Enum.GetValues<PaymentMethod>()
            .Select(method =>
            {
                var matching = paymentsInRange.Where(p => p.PaymentMethod == method).ToList();
                return new PaymentMethodBreakdownDto(method, matching.Sum(p => p.Amount), matching.Count);
            })
            .ToList();

        var byDoctor = doctors
            .Select(doc =>
            {
                var docAppts = completedAppointmentsInRange.Where(a => a.DoctorId == doc.Id).ToList();
                var docPayments = paymentsInRange.Where(p => p.DoctorId == doc.Id).ToList();
                var docOutstanding = allOutstandingAppointments
                    .Where(a => a.DoctorId == doc.Id)
                    .Sum(a => a.NetFee - a.AmountPaid);

                return new DoctorRevenueDto(
                    doc.Id,
                    doc.Name,
                    doc.ColorTag,
                    docAppts.Count,
                    docAppts.Sum(a => a.NetFee),
                    docPayments.Sum(p => p.Amount),
                    docOutstanding
                );
            })
            .ToList();

        var outstandingDtos = allOutstandingAppointments
            .Select(a => new OutstandingDueDto(
                a.Id,
                a.PatientId,
                a.Patient?.FullName ?? "Unknown",
                a.Patient?.Phone ?? "",
                a.DoctorId,
                a.Doctor?.Name ?? "Unknown",
                a.ReasonForVisit,
                a.CompletedAt,
                a.NetFee,
                a.AmountPaid,
                a.NetFee - a.AmountPaid
            ))
            .ToList();

        return new AccountingSummaryDto(
            fromDate,
            toDate,
            totalBilled,
            totalCollected,
            totalExpenses,
            netIncome,
            totalOutstandingDues,
            completedAppointmentsInRange.Count,
            byMethod,
            byDoctor,
            outstandingDtos
        );
    }
}
