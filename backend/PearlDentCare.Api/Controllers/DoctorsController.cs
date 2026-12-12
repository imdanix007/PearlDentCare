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
public class DoctorsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DoctorDto>>> GetAll([FromQuery] bool includeInactive = false)
    {
        var query = db.Doctors.AsQueryable();
        if (!includeInactive)
        {
            query = query.Where(d => d.IsActive);
        }

        var list = await query.OrderBy(d => d.Id).ToListAsync();
        return Ok(list.Select(d => d.ToDto()).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<DoctorDto>> Create([FromBody] UpsertDoctorRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Name))
        {
            return BadRequest(new { message = "Doctor name is required." });
        }

        var doctor = new Doctor
        {
            Name = req.Name.Trim(),
            Specialty = req.Specialty.Trim(),
            Phone = req.Phone.Trim(),
            ColorTag = string.IsNullOrWhiteSpace(req.ColorTag) ? "#0d9488" : req.ColorTag.Trim(),
            WorkStartTime = req.WorkStartTime,
            WorkEndTime = req.WorkEndTime,
            SlotMinutes = req.SlotMinutes > 0 ? req.SlotMinutes : 30,
            PinHash = ClinicHelpers.HashPin(req.Pin),
            IsActive = req.IsActive
        };

        db.Doctors.Add(doctor);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetAll), new { id = doctor.Id }, doctor.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<DoctorDto>> Update(int id, [FromBody] UpsertDoctorRequest req)
    {
        var doctor = await db.Doctors.FindAsync(id);
        if (doctor is null)
        {
            return NotFound(new { message = "Doctor not found." });
        }

        if (string.IsNullOrWhiteSpace(req.Name))
        {
            return BadRequest(new { message = "Doctor name is required." });
        }

        doctor.Name = req.Name.Trim();
        doctor.Specialty = req.Specialty.Trim();
        doctor.Phone = req.Phone.Trim();
        doctor.ColorTag = string.IsNullOrWhiteSpace(req.ColorTag) ? doctor.ColorTag : req.ColorTag.Trim();
        doctor.WorkStartTime = req.WorkStartTime;
        doctor.WorkEndTime = req.WorkEndTime;
        doctor.SlotMinutes = req.SlotMinutes > 0 ? req.SlotMinutes : 30;
        doctor.IsActive = req.IsActive;

        if (req.Pin is not null)
        {
            doctor.PinHash = string.IsNullOrWhiteSpace(req.Pin) ? null : ClinicHelpers.HashPin(req.Pin);
        }

        await db.SaveChangesAsync();
        return Ok(doctor.ToDto());
    }
}
