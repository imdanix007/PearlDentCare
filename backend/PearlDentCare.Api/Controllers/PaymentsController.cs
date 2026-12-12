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
public class PaymentsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<PaymentDto>>> GetAll(
        [FromQuery] DateOnly? from = null,
        [FromQuery] DateOnly? to = null,
        [FromQuery] int? doctorId = null,
        [FromQuery] PaymentMethod? method = null,
        [FromQuery] int tzOffsetMinutes = 330)
    {
        var query = db.Payments
            .Include(p => p.Patient)
            .Include(p => p.Doctor)
            .AsQueryable();

        var offset = TimeSpan.FromMinutes(tzOffsetMinutes);
        if (from.HasValue)
        {
            var fromUtc = new DateTimeOffset(from.Value.ToDateTime(TimeOnly.MinValue), offset).ToUniversalTime();
            query = query.Where(p => p.RecordedAt >= fromUtc);
        }

        if (to.HasValue)
        {
            var toUtc = new DateTimeOffset(to.Value.AddDays(1).ToDateTime(TimeOnly.MinValue), offset).ToUniversalTime();
            query = query.Where(p => p.RecordedAt < toUtc);
        }

        if (doctorId.HasValue)
        {
            query = query.Where(p => p.DoctorId == doctorId.Value);
        }

        if (method.HasValue)
        {
            query = query.Where(p => p.PaymentMethod == method.Value);
        }

        var payments = await query.OrderByDescending(p => p.RecordedAt).ToListAsync();
        return Ok(payments.Select(p => p.ToDto()).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<PaymentDto>> Collect([FromBody] CollectPaymentRequest req)
    {
        if (req.Amount <= 0)
        {
            return BadRequest(new { message = "Payment amount must be greater than zero." });
        }

        var appt = await db.Appointments
            .Include(a => a.Patient)
            .Include(a => a.Doctor)
            .FirstOrDefaultAsync(a => a.Id == req.AppointmentId);

        if (appt is null)
        {
            return NotFound(new { message = "Appointment not found." });
        }

        if (appt.Status != AppointmentStatus.Completed)
        {
            return BadRequest(new { message = "Payments can only be collected for completed consultations." });
        }

        var remaining = appt.NetFee - appt.AmountPaid;
        if (req.Amount > remaining)
        {
            return BadRequest(new { message = $"Amount exceeds remaining balance due ({remaining:0.00})." });
        }

        var now = DateTimeOffset.UtcNow;
        var payment = new Payment
        {
            AppointmentId = appt.Id,
            PatientId = appt.PatientId,
            DoctorId = appt.DoctorId,
            Amount = req.Amount,
            PaymentMethod = req.PaymentMethod,
            ReferenceNumber = req.ReferenceNumber?.Trim(),
            Notes = req.Notes?.Trim(),
            RecordedByRole = string.IsNullOrWhiteSpace(req.RecordedByRole) ? "Receptionist" : req.RecordedByRole.Trim(),
            RecordedByName = string.IsNullOrWhiteSpace(req.RecordedByName) ? "Front Desk" : req.RecordedByName.Trim(),
            RecordedAt = now
        };

        appt.AmountPaid += req.Amount;
        appt.PaymentStatus = ClinicHelpers.ComputePaymentStatus(appt.NetFee, appt.AmountPaid);
        appt.UpdatedAt = now;

        db.Payments.Add(payment);
        await db.SaveChangesAsync();

        await db.Entry(payment).Reference(p => p.Patient).LoadAsync();
        await db.Entry(payment).Reference(p => p.Doctor).LoadAsync();

        return Ok(payment.ToDto());
    }
}
