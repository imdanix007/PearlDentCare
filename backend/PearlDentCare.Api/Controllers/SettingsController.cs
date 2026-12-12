using PearlDentCare.Api.Data;
using PearlDentCare.Api.DTOs;
using PearlDentCare.Api.Models;
using PearlDentCare.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace PearlDentCare.Api.Controllers;

[ApiController]
public class SettingsController(AppDbContext db) : ControllerBase
{
    [HttpGet("api/settings")]
    public async Task<ActionResult<ClinicSettingsDto>> GetSettings()
    {
        var settings = await db.ClinicSettings.FirstOrDefaultAsync();
        if (settings is null)
        {
            settings = new ClinicSettings();
            db.ClinicSettings.Add(settings);
            await db.SaveChangesAsync();
        }

        return Ok(new ClinicSettingsDto(
            settings.ClinicName,
            settings.Address,
            settings.Phone,
            settings.CurrencySymbol,
            settings.RequirePin,
            !string.IsNullOrWhiteSpace(settings.ReceptionistPinHash),
            !string.IsNullOrWhiteSpace(settings.AdminPinHash)
        ));
    }

    [HttpPut("api/settings")]
    public async Task<ActionResult<ClinicSettingsDto>> UpdateSettings([FromBody] UpdateClinicSettingsRequest req)
    {
        var settings = await db.ClinicSettings.FirstOrDefaultAsync();
        if (settings is null)
        {
            settings = new ClinicSettings();
            db.ClinicSettings.Add(settings);
        }

        if (string.IsNullOrWhiteSpace(req.ClinicName))
        {
            return BadRequest(new { message = "Clinic name is required." });
        }

        settings.ClinicName = req.ClinicName.Trim();
        settings.Address = req.Address.Trim();
        settings.Phone = req.Phone.Trim();
        settings.CurrencySymbol = string.IsNullOrWhiteSpace(req.CurrencySymbol) ? "₹" : req.CurrencySymbol.Trim();
        settings.RequirePin = req.RequirePin;

        if (!string.IsNullOrWhiteSpace(req.ReceptionistPin))
        {
            settings.ReceptionistPinHash = ClinicHelpers.HashPin(req.ReceptionistPin);
        }

        if (!string.IsNullOrWhiteSpace(req.AdminPin))
        {
            settings.AdminPinHash = ClinicHelpers.HashPin(req.AdminPin);
        }

        await db.SaveChangesAsync();

        return Ok(new ClinicSettingsDto(
            settings.ClinicName,
            settings.Address,
            settings.Phone,
            settings.CurrencySymbol,
            settings.RequirePin,
            !string.IsNullOrWhiteSpace(settings.ReceptionistPinHash),
            !string.IsNullOrWhiteSpace(settings.AdminPinHash)
        ));
    }

    [HttpPost("api/roles/verify-pin")]
    public async Task<ActionResult<VerifyPinResponse>> VerifyPin([FromBody] VerifyPinRequest req)
    {
        var settings = await db.ClinicSettings.FirstOrDefaultAsync();
        if (settings is null || !settings.RequirePin)
        {
            return Ok(new VerifyPinResponse(true));
        }

        if (req.Role.Equals("Doctor", StringComparison.OrdinalIgnoreCase) && req.DoctorId.HasValue)
        {
            var doctor = await db.Doctors.FindAsync(req.DoctorId.Value);
            if (doctor is null)
            {
                return Ok(new VerifyPinResponse(false));
            }

            if (string.IsNullOrWhiteSpace(doctor.PinHash))
            {
                return Ok(new VerifyPinResponse(true));
            }

            return Ok(new VerifyPinResponse(ClinicHelpers.VerifyPin(req.Pin, doctor.PinHash)));
        }

        if (req.Role.Equals("Admin", StringComparison.OrdinalIgnoreCase))
        {
            return Ok(new VerifyPinResponse(ClinicHelpers.VerifyPin(req.Pin, settings.AdminPinHash)));
        }

        if (req.Role.Equals("Receptionist", StringComparison.OrdinalIgnoreCase))
        {
            return Ok(new VerifyPinResponse(ClinicHelpers.VerifyPin(req.Pin, settings.ReceptionistPinHash)));
        }

        return Ok(new VerifyPinResponse(false));
    }
}
