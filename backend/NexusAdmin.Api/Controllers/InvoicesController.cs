using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NexusAdmin.Api.Data;
using NexusAdmin.Api.Dtos;
using NexusAdmin.Api.Entities;
using NexusAdmin.Api.Services;

namespace NexusAdmin.Api.Controllers;

[ApiController]
[Route("api/invoices")]
public class InvoicesController(AppDbContext db, ActivityLog activity) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<InvoiceDto>> List([FromQuery] Guid? customerId, CancellationToken ct)
    {
        var q = db.Invoices.AsNoTracking().Include(i => i.Items).AsQueryable();
        if (customerId is not null) q = q.Where(i => i.CustomerId == customerId);
        var list = await q.OrderByDescending(i => i.IssueDate).ThenByDescending(i => i.Number).ToListAsync(ct);
        return list.Select(i => i.ToDto());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<InvoiceDto>> Get(Guid id, CancellationToken ct)
    {
        var inv = await db.Invoices.AsNoTracking().Include(i => i.Items).FirstOrDefaultAsync(i => i.Id == id, ct);
        return inv is null ? NotFound() : inv.ToDto();
    }

    [HttpPost]
    public async Task<ActionResult<InvoiceDto>> Create(InvoiceInput input, CancellationToken ct)
    {
        if (await ValidateAsync(input, ct) is { } problem) return problem;

        var inv = new Invoice { Id = Guid.NewGuid() };
        inv.Apply(input);
        db.Invoices.Add(inv);

        var entry = activity.Add("receipt_long", "");
        // Number is unique; retry if a concurrent request took the same one.
        for (var attempt = 0; ; attempt++)
        {
            inv.Number = await NextNumberAsync(ct);
            entry.Message = $"Invoice {inv.Number} created";
            try
            {
                await db.SaveChangesAsync(ct);
                break;
            }
            catch (DbUpdateException) when (attempt < 2) { }
        }
        return CreatedAtAction(nameof(Get), new { id = inv.Id }, inv.ToDto());
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<InvoiceDto>> Update(Guid id, InvoiceInput input, CancellationToken ct)
    {
        var inv = await db.Invoices.Include(i => i.Items).FirstOrDefaultAsync(i => i.Id == id, ct);
        if (inv is null) return NotFound();
        if (await ValidateAsync(input, ct) is { } problem) return problem;

        db.InvoiceItems.RemoveRange(inv.Items);
        inv.Apply(input);
        activity.Add("edit_document", $"Invoice {inv.Number} updated");
        await db.SaveChangesAsync(ct);
        return inv.ToDto();
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<ActionResult<InvoiceDto>> SetStatus(Guid id, InvoiceStatusInput input, CancellationToken ct)
    {
        var inv = await db.Invoices.Include(i => i.Items).FirstOrDefaultAsync(i => i.Id == id, ct);
        if (inv is null) return NotFound();
        inv.Status = input.Status;
        var icon = input.Status switch { InvoiceStatus.Paid => "payments", InvoiceStatus.Sent => "send", _ => "receipt_long" };
        activity.Add(icon, $"Invoice {inv.Number} marked as {input.Status.ToString().ToLowerInvariant()}");
        await db.SaveChangesAsync(ct);
        return inv.ToDto();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var inv = await db.Invoices.FindAsync([id], ct);
        if (inv is null) return NotFound();
        db.Invoices.Remove(inv);
        activity.Add("delete", $"Invoice {inv.Number} deleted");
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private async Task<ActionResult?> ValidateAsync(InvoiceInput input, CancellationToken ct)
    {
        if (!await db.Customers.AnyAsync(c => c.Id == input.CustomerId, ct))
            ModelState.AddModelError(nameof(input.CustomerId), "Customer does not exist.");
        if (input.DueDate < input.IssueDate)
            ModelState.AddModelError(nameof(input.DueDate), "Due date must be on or after the issue date.");
        return ModelState.IsValid ? null : ValidationProblem(ModelState);
    }

    private async Task<string> NextNumberAsync(CancellationToken ct)
    {
        var numbers = await db.Invoices.AsNoTracking().Select(i => i.Number).ToListAsync(ct);
        var max = numbers.Select(n => int.TryParse(n.Split('-').Last(), out var v) ? v : 0).DefaultIfEmpty(0).Max();
        return $"INV-{DateTime.Today.Year}-{max + 1:0000}";
    }
}
