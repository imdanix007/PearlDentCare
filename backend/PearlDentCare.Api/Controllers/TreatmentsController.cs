using PearlDentCare.Api.Data;
using PearlDentCare.Api.DTOs;
using PearlDentCare.Api.Mappings;
using PearlDentCare.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace PearlDentCare.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TreatmentsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<TreatmentTypeDto>>> GetAll([FromQuery] bool includeInactive = false)
    {
        var query = db.TreatmentTypes.AsQueryable();
        if (!includeInactive)
        {
            query = query.Where(t => t.IsActive);
        }

        var list = await query.OrderBy(t => t.Id).ToListAsync();
        return Ok(list.Select(t => t.ToDto()).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<TreatmentTypeDto>> Create([FromBody] UpsertTreatmentRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Name) || req.DefaultFee < 0)
        {
            return BadRequest(new { message = "Valid treatment name and non-negative fee are required." });
        }

        var item = new TreatmentType
        {
            Name = req.Name.Trim(),
            DefaultFee = req.DefaultFee,
            DefaultDurationMinutes = req.DefaultDurationMinutes > 0 ? req.DefaultDurationMinutes : 30,
            IsActive = req.IsActive
        };

        db.TreatmentTypes.Add(item);
        await db.SaveChangesAsync();
        return Ok(item.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<TreatmentTypeDto>> Update(int id, [FromBody] UpsertTreatmentRequest req)
    {
        var item = await db.TreatmentTypes.FindAsync(id);
        if (item is null)
        {
            return NotFound(new { message = "Treatment type not found." });
        }

        if (string.IsNullOrWhiteSpace(req.Name) || req.DefaultFee < 0)
        {
            return BadRequest(new { message = "Valid treatment name and non-negative fee are required." });
        }

        item.Name = req.Name.Trim();
        item.DefaultFee = req.DefaultFee;
        item.DefaultDurationMinutes = req.DefaultDurationMinutes > 0 ? req.DefaultDurationMinutes : 30;
        item.IsActive = req.IsActive;

        await db.SaveChangesAsync();
        return Ok(item.ToDto());
    }
}
