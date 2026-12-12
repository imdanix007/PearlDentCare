using System.Text;
using PearlDentCare.Api.Data;
using PearlDentCare.Api.DTOs;
using PearlDentCare.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace PearlDentCare.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AccountingController(AccountingService accountingService, AppDbContext db) : ControllerBase
{
    [HttpGet("summary")]
    public async Task<ActionResult<AccountingSummaryDto>> GetSummary(
        [FromQuery] DateOnly? from = null,
        [FromQuery] DateOnly? to = null,
        [FromQuery] int tzOffsetMinutes = 330)
    {
        var todayLocal = DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromMinutes(tzOffsetMinutes)).DateTime);
        var fromDate = from ?? todayLocal;
        var toDate = to ?? fromDate;

        var summary = await accountingService.GetSummaryAsync(fromDate, toDate, tzOffsetMinutes);
        return Ok(summary);
    }

    [HttpGet("export")]
    public async Task<IActionResult> ExportCsv(
        [FromQuery] DateOnly? from = null,
        [FromQuery] DateOnly? to = null,
        [FromQuery] int tzOffsetMinutes = 330)
    {
        var offset = TimeSpan.FromMinutes(tzOffsetMinutes);
        var todayLocal = DateOnly.FromDateTime(DateTimeOffset.UtcNow.ToOffset(offset).DateTime);
        var fromDate = from ?? todayLocal;
        var toDate = to ?? fromDate;

        var fromUtc = new DateTimeOffset(fromDate.ToDateTime(TimeOnly.MinValue), offset).ToUniversalTime();
        var toUtc = new DateTimeOffset(toDate.AddDays(1).ToDateTime(TimeOnly.MinValue), offset).ToUniversalTime();

        var payments = await db.Payments
            .Include(p => p.Patient)
            .Include(p => p.Doctor)
            .Where(p => p.RecordedAt >= fromUtc && p.RecordedAt < toUtc)
            .OrderBy(p => p.RecordedAt)
            .ToListAsync();

        var expenses = await db.Expenses
            .Where(e => e.ExpenseDate >= fromDate && e.ExpenseDate <= toDate)
            .OrderBy(e => e.ExpenseDate)
            .ToListAsync();

        var sb = new StringBuilder();
        sb.AppendLine("Type,Date,Party/Vendor,Doctor/Category,Method,Amount,Reference/Notes");

        foreach (var p in payments)
        {
            var localDt = p.RecordedAt.ToOffset(offset).ToString("yyyy-MM-dd HH:mm");
            sb.AppendLine(string.Join(",",
                "Income",
                ClinicHelpers.EscapeCsv(localDt),
                ClinicHelpers.EscapeCsv(p.Patient?.FullName),
                ClinicHelpers.EscapeCsv(p.Doctor?.Name),
                p.PaymentMethod,
                p.Amount.ToString("0.00"),
                ClinicHelpers.EscapeCsv(p.ReferenceNumber ?? p.Notes)));
        }

        foreach (var e in expenses)
        {
            sb.AppendLine(string.Join(",",
                "Expense",
                e.ExpenseDate.ToString("yyyy-MM-dd"),
                ClinicHelpers.EscapeCsv(e.Vendor ?? e.Description),
                ClinicHelpers.EscapeCsv(e.Category),
                e.PaymentMethod,
                (-e.Amount).ToString("0.00"),
                ClinicHelpers.EscapeCsv(e.Description)));
        }

        var bytes = Encoding.UTF8.GetBytes(sb.ToString());
        return File(bytes, "text/csv", $"pearldentcare-ledger-{fromDate:yyyyMMdd}-{toDate:yyyyMMdd}.csv");
    }
}
