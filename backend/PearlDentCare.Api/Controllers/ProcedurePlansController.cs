using PearlDentCare.Api.Data;
using PearlDentCare.Api.DTOs;
using PearlDentCare.Api.Mappings;
using PearlDentCare.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace PearlDentCare.Api.Controllers;

[ApiController]
public class ProcedurePlansController(AppDbContext db) : ControllerBase
{
    [HttpGet("api/patients/{patientId:int}/procedure-plan")]
    public async Task<ActionResult<IReadOnlyList<ProcedurePlanItemDto>>> GetByPatient(int patientId)
    {
        var exists = await db.Patients.AnyAsync(p => p.Id == patientId);
        if (!exists)
        {
            return NotFound(new { message = "Patient not found." });
        }

        var items = await db.ProcedurePlanItems
            .Include(i => i.Doctor)
            .Where(i => i.PatientId == patientId)
            .OrderBy(i => i.Status == ProcedurePlanStatus.Completed || i.Status == ProcedurePlanStatus.Cancelled ? 1 : 0)
            .ThenByDescending(i => i.UpdatedAt)
            .ToListAsync();

        return Ok(items.Select(i => i.ToDto()).ToList());
    }

    [HttpPost("api/patients/{patientId:int}/procedure-plan")]
    public async Task<ActionResult<ProcedurePlanItemDto>> AddItem(int patientId, [FromBody] UpsertProcedurePlanItemRequest req)
    {
        var exists = await db.Patients.AnyAsync(p => p.Id == patientId);
        if (!exists)
        {
            return NotFound(new { message = "Patient not found." });
        }

        if (string.IsNullOrWhiteSpace(req.ProcedureName) || req.EstimatedFee < 0)
        {
            return BadRequest(new { message = "Procedure name and non-negative estimated fee are required." });
        }

        var item = new ProcedurePlanItem
        {
            PatientId = patientId,
            DoctorId = req.DoctorId,
            TreatmentTypeId = req.TreatmentTypeId,
            ProcedureName = req.ProcedureName.Trim(),
            ToothNumber = req.ToothNumber?.Trim(),
            EstimatedFee = req.EstimatedFee,
            Status = req.Status,
            Notes = req.Notes?.Trim(),
            RecommendedDate = req.RecommendedDate,
            UpdatedByRole = req.UpdatedByRole ?? "Receptionist",
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow
        };

        db.ProcedurePlanItems.Add(item);
        await db.SaveChangesAsync();

        await db.Entry(item).Reference(i => i.Doctor).LoadAsync();
        return Ok(item.ToDto());
    }

    [HttpPut("api/procedure-plan/{itemId:int}")]
    public async Task<ActionResult<ProcedurePlanItemDto>> UpdateItem(int itemId, [FromBody] UpsertProcedurePlanItemRequest req)
    {
        var item = await db.ProcedurePlanItems.Include(i => i.Doctor).FirstOrDefaultAsync(i => i.Id == itemId);
        if (item is null)
        {
            return NotFound(new { message = "Procedure plan item not found." });
        }

        if (string.IsNullOrWhiteSpace(req.ProcedureName) || req.EstimatedFee < 0)
        {
            return BadRequest(new { message = "Procedure name and non-negative estimated fee are required." });
        }

        item.DoctorId = req.DoctorId;
        item.TreatmentTypeId = req.TreatmentTypeId;
        item.ProcedureName = req.ProcedureName.Trim();
        item.ToothNumber = req.ToothNumber?.Trim();
        item.EstimatedFee = req.EstimatedFee;
        item.Status = req.Status;
        item.Notes = req.Notes?.Trim();
        item.RecommendedDate = req.RecommendedDate;
        item.UpdatedByRole = req.UpdatedByRole ?? item.UpdatedByRole;
        item.UpdatedAt = DateTimeOffset.UtcNow;

        await db.SaveChangesAsync();
        await db.Entry(item).Reference(i => i.Doctor).LoadAsync();
        return Ok(item.ToDto());
    }

    [HttpDelete("api/procedure-plan/{itemId:int}")]
    public async Task<IActionResult> DeleteItem(int itemId)
    {
        var item = await db.ProcedurePlanItems.FindAsync(itemId);
        if (item is null)
        {
            return NotFound(new { message = "Procedure plan item not found." });
        }

        db.ProcedurePlanItems.Remove(item);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
