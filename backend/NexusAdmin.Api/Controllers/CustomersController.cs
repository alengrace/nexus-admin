using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NexusAdmin.Api.Data;
using NexusAdmin.Api.Dtos;
using NexusAdmin.Api.Entities;
using NexusAdmin.Api.Services;

namespace NexusAdmin.Api.Controllers;

[ApiController]
[Route("api/customers")]
public class CustomersController(AppDbContext db, ActivityLog activity) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<CustomerDto>> List(CancellationToken ct) =>
        (await db.Customers.AsNoTracking().OrderByDescending(c => c.CreatedAt).ThenBy(c => c.Name).ToListAsync(ct))
        .Select(c => c.ToDto());

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<CustomerDto>> Get(Guid id, CancellationToken ct)
    {
        var c = await db.Customers.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct);
        return c is null ? NotFound() : c.ToDto();
    }

    [HttpPost]
    public async Task<ActionResult<CustomerDto>> Create(CustomerInput input, CancellationToken ct)
    {
        var count = await db.Customers.CountAsync(ct);
        var c = new Customer
        {
            Id = Guid.NewGuid(),
            CreatedAt = DateOnly.FromDateTime(DateTime.Today),
            AvatarColor = DbSeeder.AvatarColors[count % DbSeeder.AvatarColors.Length],
        };
        c.Apply(input);
        db.Customers.Add(c);
        activity.Add("person_add", $"Customer “{c.Name}” added");
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = c.Id }, c.ToDto());
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<CustomerDto>> Update(Guid id, CustomerInput input, CancellationToken ct)
    {
        var c = await db.Customers.FindAsync([id], ct);
        if (c is null) return NotFound();
        c.Apply(input);
        activity.Add("edit", $"Customer “{c.Name}” updated");
        await db.SaveChangesAsync(ct);
        return c.ToDto();
    }

    /// <summary>Deletes the customer and (via cascade) all of their invoices.</summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var c = await db.Customers.FindAsync([id], ct);
        if (c is null) return NotFound();
        db.Customers.Remove(c);
        activity.Add("person_remove", $"Customer “{c.Name}” deleted");
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
