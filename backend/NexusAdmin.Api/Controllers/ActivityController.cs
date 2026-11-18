using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NexusAdmin.Api.Data;
using NexusAdmin.Api.Dtos;

namespace NexusAdmin.Api.Controllers;

[ApiController]
[Route("api/activity")]
public class ActivityController(AppDbContext db) : ControllerBase
{
    /// <summary>Most recent activity first.</summary>
    [HttpGet]
    public async Task<IEnumerable<ActivityDto>> List([FromQuery] int take = 50, CancellationToken ct = default) =>
        (await db.Activities.AsNoTracking().OrderByDescending(a => a.Timestamp).Take(Math.Clamp(take, 1, 200)).ToListAsync(ct))
        .Select(a => a.ToDto());
}

[ApiController]
[Route("api/demo")]
[Authorize(Roles = "Administrator")]
public class DemoController(DbSeeder seeder) : ControllerBase
{
    /// <summary>Replaces all customers, invoices, tasks and activity with the sample data set.</summary>
    [HttpPost("reset")]
    public async Task<IActionResult> Reset(CancellationToken ct)
    {
        await seeder.ResetDemoDataAsync(ct);
        return NoContent();
    }
}
