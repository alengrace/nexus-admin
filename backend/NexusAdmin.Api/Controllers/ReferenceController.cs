using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NexusAdmin.Api.Data;

namespace NexusAdmin.Api.Controllers;

public record CompanyDto(string Name, string AddressLine1, string AddressLine2, string Email);
public record ReferenceDataDto(CompanyDto Company, IReadOnlyList<string> Team, IReadOnlyList<string> Countries);

/// <summary>Lookup data the UI needs for forms and printouts, all read from the database.</summary>
[ApiController]
[Route("api/reference")]
public class ReferenceController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ReferenceDataDto> Get(CancellationToken ct)
    {
        var company = await db.CompanyProfiles.AsNoTracking().OrderBy(c => c.Id).FirstOrDefaultAsync(ct);
        var team = await db.TeamMembers.AsNoTracking()
            .Where(t => t.IsActive).OrderBy(t => t.SortOrder).ThenBy(t => t.Name).Select(t => t.Name).ToListAsync(ct);
        var countries = await db.Countries.AsNoTracking()
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Name).Select(c => c.Name).ToListAsync(ct);

        return new ReferenceDataDto(
            company is null ? new CompanyDto("", "", "", "") : new CompanyDto(company.Name, company.AddressLine1, company.AddressLine2, company.Email),
            team,
            countries);
    }
}
