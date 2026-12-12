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
public class PatientsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<PatientSummaryDto>>> Search([FromQuery] string? search = null)
    {
        var query = db.Patients
            .Include(p => p.Appointments)
            .Include(p => p.ProcedurePlanItems)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            var digits = ClinicHelpers.NormalizePhone(search);

            query = query.Where(p =>
                p.FullName.ToLower().Contains(term) ||
                p.Phone.ToLower().Contains(term) ||
                (!string.IsNullOrEmpty(digits) && p.PhoneNormalized.Contains(digits)));
        }

        var patients = await query
            .OrderBy(p => p.FullName)
            .Take(100)
            .ToListAsync();

        var results = patients.Select(p =>
        {
            var lastVisit = p.Appointments
                .Where(a => a.Status == AppointmentStatus.Completed)
                .OrderByDescending(a => a.CompletedAt)
                .Select(a => a.CompletedAt)
                .FirstOrDefault();

            var outstanding = p.Appointments
                .Where(a => a.Status == AppointmentStatus.Completed && a.NetFee > a.AmountPaid)
                .Sum(a => a.NetFee - a.AmountPaid);

            var plannedCount = p.ProcedurePlanItems
                .Count(item => item.Status is ProcedurePlanStatus.Planned or ProcedurePlanStatus.InProgress);

            return new PatientSummaryDto(
                p.Id,
                p.FullName,
                p.Phone,
                p.Email,
                p.DateOfBirth,
                p.Gender,
                p.MedicalNotes,
                lastVisit,
                outstanding,
                plannedCount
            );
        }).ToList();

        return Ok(results);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PatientDetailDto>> GetById(int id)
    {
        var patient = await db.Patients
            .Include(p => p.ProcedurePlanItems)
                .ThenInclude(item => item.Doctor)
            .Include(p => p.Appointments)
                .ThenInclude(a => a.Doctor)
            .Include(p => p.Appointments)
                .ThenInclude(a => a.TreatmentType)
            .Include(p => p.Appointments)
                .ThenInclude(a => a.Payments)
                    .ThenInclude(pay => pay.Doctor)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (patient is null)
        {
            return NotFound(new { message = "Patient not found." });
        }

        var outstanding = patient.Appointments
            .Where(a => a.Status == AppointmentStatus.Completed && a.NetFee > a.AmountPaid)
            .Sum(a => a.NetFee - a.AmountPaid);

        var planDtos = patient.ProcedurePlanItems
            .OrderBy(i => i.Status == ProcedurePlanStatus.Completed || i.Status == ProcedurePlanStatus.Cancelled ? 1 : 0)
            .ThenByDescending(i => i.UpdatedAt)
            .Select(i => i.ToDto())
            .ToList();

        var apptDtos = patient.Appointments
            .OrderByDescending(a => a.ScheduledStart)
            .Select(a => a.ToDto())
            .ToList();

        return Ok(new PatientDetailDto(
            patient.Id,
            patient.FullName,
            patient.Phone,
            patient.Email,
            patient.DateOfBirth,
            patient.Gender,
            patient.MedicalNotes,
            outstanding,
            planDtos,
            apptDtos
        ));
    }

    [HttpPost]
    public async Task<ActionResult<PatientSummaryDto>> Create([FromBody] UpsertPatientRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.FullName) || string.IsNullOrWhiteSpace(req.Phone))
        {
            return BadRequest(new { message = "Patient full name and phone number are required." });
        }

        var patient = new Patient
        {
            FullName = req.FullName.Trim(),
            Phone = req.Phone.Trim(),
            PhoneNormalized = ClinicHelpers.NormalizePhone(req.Phone),
            Email = req.Email?.Trim(),
            DateOfBirth = req.DateOfBirth,
            Gender = req.Gender?.Trim(),
            MedicalNotes = req.MedicalNotes?.Trim()
        };

        db.Patients.Add(patient);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = patient.Id }, new PatientSummaryDto(
            patient.Id, patient.FullName, patient.Phone, patient.Email,
            patient.DateOfBirth, patient.Gender, patient.MedicalNotes,
            null, 0m, 0
        ));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<PatientSummaryDto>> Update(int id, [FromBody] UpsertPatientRequest req)
    {
        var patient = await db.Patients.FindAsync(id);
        if (patient is null)
        {
            return NotFound(new { message = "Patient not found." });
        }

        if (string.IsNullOrWhiteSpace(req.FullName) || string.IsNullOrWhiteSpace(req.Phone))
        {
            return BadRequest(new { message = "Patient full name and phone number are required." });
        }

        patient.FullName = req.FullName.Trim();
        patient.Phone = req.Phone.Trim();
        patient.PhoneNormalized = ClinicHelpers.NormalizePhone(req.Phone);
        patient.Email = req.Email?.Trim();
        patient.DateOfBirth = req.DateOfBirth;
        patient.Gender = req.Gender?.Trim();
        patient.MedicalNotes = req.MedicalNotes?.Trim();

        await db.SaveChangesAsync();

        return Ok(new PatientSummaryDto(
            patient.Id, patient.FullName, patient.Phone, patient.Email,
            patient.DateOfBirth, patient.Gender, patient.MedicalNotes,
            null, 0m, 0
        ));
    }
}
