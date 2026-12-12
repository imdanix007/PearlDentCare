using DentaFlow.Api.Data;
using DentaFlow.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace DentaFlow.Api.Services;

public class SchedulingService(AppDbContext db)
{
    public static readonly AppointmentStatus[] ActiveBlockingStatuses =
    [
        AppointmentStatus.Scheduled,
        AppointmentStatus.Waiting,
        AppointmentStatus.InConsultation
    ];

    public async Task<Appointment?> FindConflictingAppointmentAsync(
        int doctorId,
        DateTimeOffset startUtc,
        DateTimeOffset endUtc,
        int? excludeAppointmentId = null,
        CancellationToken cancellationToken = default)
    {
        var query = db.Appointments
            .Include(a => a.Patient)
            .Where(a => a.DoctorId == doctorId)
            .Where(a => ActiveBlockingStatuses.Contains(a.Status))
            .Where(a => a.ScheduledStart < endUtc && a.ScheduledEnd > startUtc);

        if (excludeAppointmentId.HasValue)
        {
            query = query.Where(a => a.Id != excludeAppointmentId.Value);
        }

        return await query.OrderBy(a => a.ScheduledStart).FirstOrDefaultAsync(cancellationToken);
    }
}
