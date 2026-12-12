using PearlDentCare.Api.Data;
using PearlDentCare.Api.DTOs;
using PearlDentCare.Api.Mappings;
using PearlDentCare.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace PearlDentCare.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ExpensesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ExpenseDto>>> GetAll(
        [FromQuery] DateOnly? from = null,
        [FromQuery] DateOnly? to = null,
        [FromQuery] string? category = null)
    {
        var query = db.Expenses.AsQueryable();

        if (from.HasValue)
        {
            query = query.Where(e => e.ExpenseDate >= from.Value);
        }

        if (to.HasValue)
        {
            query = query.Where(e => e.ExpenseDate <= to.Value);
        }

        if (!string.IsNullOrWhiteSpace(category))
        {
            query = query.Where(e => e.Category == category.Trim());
        }

        var list = await query
            .OrderByDescending(e => e.ExpenseDate)
            .ThenByDescending(e => e.Id)
            .ToListAsync();

        return Ok(list.Select(e => e.ToDto()).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<ExpenseDto>> Create([FromBody] UpsertExpenseRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Category) || string.IsNullOrWhiteSpace(req.Description) || req.Amount <= 0)
        {
            return BadRequest(new { message = "Category, description, and positive amount are required." });
        }

        var expense = new Expense
        {
            ExpenseDate = req.ExpenseDate,
            Category = req.Category.Trim(),
            Description = req.Description.Trim(),
            Vendor = req.Vendor?.Trim(),
            Amount = req.Amount,
            PaymentMethod = req.PaymentMethod,
            Notes = req.Notes?.Trim()
        };

        db.Expenses.Add(expense);
        await db.SaveChangesAsync();
        return Ok(expense.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ExpenseDto>> Update(int id, [FromBody] UpsertExpenseRequest req)
    {
        var expense = await db.Expenses.FindAsync(id);
        if (expense is null)
        {
            return NotFound(new { message = "Expense not found." });
        }

        if (string.IsNullOrWhiteSpace(req.Category) || string.IsNullOrWhiteSpace(req.Description) || req.Amount <= 0)
        {
            return BadRequest(new { message = "Category, description, and positive amount are required." });
        }

        expense.ExpenseDate = req.ExpenseDate;
        expense.Category = req.Category.Trim();
        expense.Description = req.Description.Trim();
        expense.Vendor = req.Vendor?.Trim();
        expense.Amount = req.Amount;
        expense.PaymentMethod = req.PaymentMethod;
        expense.Notes = req.Notes?.Trim();

        await db.SaveChangesAsync();
        return Ok(expense.ToDto());
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var expense = await db.Expenses.FindAsync(id);
        if (expense is null)
        {
            return NotFound(new { message = "Expense not found." });
        }

        db.Expenses.Remove(expense);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
