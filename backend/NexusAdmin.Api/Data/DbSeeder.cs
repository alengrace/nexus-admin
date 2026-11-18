using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using NexusAdmin.Api.Entities;

namespace NexusAdmin.Api.Data;

public class SeedOptions
{
    public const string Section = "Seed";
    public string AdminEmail { get; set; } = "admin@nexus.dev";
    public string AdminPassword { get; set; } = "";
    public string AdminName { get; set; } = "Admin";
}

/// <summary>Creates the admin account and the demo dataset (mirrors the original front-end mock data).</summary>
public class DbSeeder(AppDbContext db, IPasswordHasher<User> hasher, SeedOptions options, ILogger<DbSeeder> logger)
{
    public static readonly string[] AvatarColors = ["#6750a4", "#0b74a8", "#1b8a5a", "#c77700", "#b3261e", "#7d5260", "#006a6a", "#4a5bd4"];

    private static readonly string[] Countries =
    [
        "United States", "United Kingdom", "Germany", "France", "India", "United Arab Emirates",
        "Canada", "Australia", "Japan", "Singapore", "Netherlands", "Brazil",
    ];

    private static readonly string[] Team = ["Alex Morgan", "Priya Nair", "Sam Lee", "Jordan Diaz", "Noor Haddad"];

    private static readonly (string Name, string Company)[] People =
    [
        ("Olivia Bennett", "Brightline Studios"), ("Liam Carter", "Northwind Logistics"), ("Emma Rodriguez", "Helix Biotech"),
        ("Noah Kim", "Summit Ventures"), ("Ava Thompson", "Bluepeak Media"), ("Ethan Walker", "Ironclad Security"),
        ("Sophia Patel", "Lumen Energy"), ("Mason Clarke", "Quantum Retail"), ("Isabella Rossi", "Verde Foods"),
        ("Lucas Müller", "Kraftwerk GmbH"), ("Mia Dubois", "Atelier Lumière"), ("Arjun Mehta", "Indus Tech"),
        ("Fatima Al Mansoori", "Desert Rose Trading"), ("Hiro Tanaka", "Sakura Robotics"), ("Chloe Martin", "Maple Analytics"),
        ("James O’Neill", "Harbor Freight Co."), ("Zara Ahmed", "Crescent Health"), ("Daniel Silva", "Rio Digital"),
        ("Grace Lim", "Lion City Fintech"), ("Ruben de Vries", "Polder Design"), ("Amelia Scott", "Outback Outfitters"),
        ("Omar Haddad", "Falcon Aviation"), ("Hannah Weber", "Alpen Cloud"), ("Leo Fischer", "Brücke Partners"),
    ];

    private static readonly (string Description, decimal Price)[] Services =
    [
        ("Website redesign", 4800), ("Monthly retainer", 2500), ("UX research sprint", 3200), ("Brand identity package", 5400),
        ("Cloud hosting (annual)", 1200), ("SEO audit", 950), ("Mobile app development", 9800), ("Support hours", 120),
        ("Analytics dashboard", 3600), ("Content strategy", 1800), ("API integration", 2750), ("Security assessment", 4100),
    ];

    public async Task SeedAsync(CancellationToken ct = default)
    {
        await EnsureAdminAsync(ct);
        await EnsureReferenceDataAsync(ct);
        if (!await db.Customers.AnyAsync(ct) && !await db.Tasks.AnyAsync(ct))
        {
            AddDemoData();
            await db.SaveChangesAsync(ct);
            logger.LogInformation("Seeded demo data");
        }
    }

    /// <summary>Deletes all business data and re-creates the demo set. Users are kept.</summary>
    public Task ResetDemoDataAsync(CancellationToken ct = default) =>
        // The retrying execution strategy requires user transactions to run inside it.
        db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            await using var tx = await db.Database.BeginTransactionAsync(ct);
            await db.InvoiceItems.ExecuteDeleteAsync(ct);
            await db.Invoices.ExecuteDeleteAsync(ct);
            await db.Customers.ExecuteDeleteAsync(ct);
            await db.Tasks.ExecuteDeleteAsync(ct);
            await db.Activities.ExecuteDeleteAsync(ct);
            AddDemoData();
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        });

    private async Task EnsureAdminAsync(CancellationToken ct)
    {
        if (await db.Users.AnyAsync(ct)) return;
        if (string.IsNullOrWhiteSpace(options.AdminPassword))
        {
            logger.LogWarning("No users exist and Seed:AdminPassword is not configured; skipping admin creation");
            return;
        }
        var user = new User
        {
            Id = Guid.NewGuid(),
            Name = options.AdminName,
            Email = options.AdminEmail,
            Role = "Administrator",
            CreatedAt = DateTime.UtcNow,
        };
        user.PasswordHash = hasher.HashPassword(user, options.AdminPassword);
        db.Users.Add(user);
        await db.SaveChangesAsync(ct);
        logger.LogInformation("Created admin user {Email}", user.Email);
    }

    /// <summary>Initial lookup rows. Each table is only filled when empty, so edits made in the database are kept.</summary>
    private async Task EnsureReferenceDataAsync(CancellationToken ct)
    {
        if (!await db.TeamMembers.AnyAsync(ct))
            db.TeamMembers.AddRange(Team.Select((name, i) => new TeamMember
            {
                Id = Guid.NewGuid(),
                Name = name,
                Email = $"{name.Split(' ')[0].ToLowerInvariant()}@nexus.dev",
                SortOrder = i,
            }));

        if (!await db.Countries.AnyAsync(ct))
            db.Countries.AddRange(Countries.Select((name, i) => new Country { Name = name, SortOrder = i }));

        if (!await db.CompanyProfiles.AnyAsync(ct))
            db.CompanyProfiles.Add(new CompanyProfile
            {
                Id = 1,
                Name = "Nexus Inc.",
                AddressLine1 = "221 Market Street, Suite 400",
                AddressLine2 = "San Francisco, CA 94105",
                Email = "billing@nexus.dev",
            });

        await db.SaveChangesAsync(ct);
    }

    private void AddDemoData()
    {
        var rand = new Random(20261117); // deterministic demo data
        var today = DateOnly.FromDateTime(DateTime.Today);
        int Between(int min, int max) => rand.Next(min, max + 1);
        T Pick<T>(IReadOnlyList<T> arr) => arr[rand.Next(arr.Count)];

        // Customers
        var customers = People.Select((p, i) =>
        {
            var slug = new string(p.Name.Split(' ')[0].ToLowerInvariant().Where(char.IsAsciiLetterLower).ToArray());
            var domain = new string(p.Company.ToLowerInvariant().Where(char.IsAsciiLetterLower).Take(14).ToArray());
            return new Customer
            {
                Id = Guid.NewGuid(),
                Name = p.Name,
                Company = p.Company,
                Email = $"{slug}@{domain}.com",
                Phone = $"+1 (555) {Between(200, 999)}-{Between(1000, 9999)}",
                Country = Countries[i % Countries.Length],
                Status = i % 7 == 3 ? CustomerStatus.Inactive : i % 5 == 2 ? CustomerStatus.Lead : CustomerStatus.Active,
                CreatedAt = today.AddDays(-Between(30, 720)),
                AvatarColor = AvatarColors[i % AvatarColors.Length],
            };
        }).ToList();
        db.Customers.AddRange(customers);

        // Invoices
        var billable = customers.Where(c => c.Status != CustomerStatus.Lead).ToList();
        var invoices = new List<Invoice>();
        for (var i = 0; i < 56; i++)
        {
            var issue = today.AddDays(-Between(0, 360));
            var due = issue.AddDays(30);
            InvoiceStatus status;
            if (due < today) status = rand.NextDouble() < 0.82 ? InvoiceStatus.Paid : InvoiceStatus.Overdue;
            else
            {
                var r = rand.NextDouble();
                status = r < 0.5 ? InvoiceStatus.Sent : r < 0.72 ? InvoiceStatus.Draft : InvoiceStatus.Paid;
            }
            var items = Enumerable.Range(0, Between(1, 4)).Select(pos =>
            {
                var (description, price) = Pick(Services);
                return new InvoiceItem
                {
                    Position = pos,
                    Description = description,
                    Quantity = price < 200 ? Between(5, 40) : Between(1, 3),
                    UnitPrice = price,
                };
            }).ToList();
            invoices.Add(new Invoice
            {
                Id = Guid.NewGuid(),
                CustomerId = Pick(billable).Id,
                IssueDate = issue,
                DueDate = due,
                Status = status,
                Items = items,
                TaxRate = Pick(new decimal[] { 0, 5, 10, 18 }),
                Notes = rand.NextDouble() < 0.3 ? "Thank you for your business. Payment due within 30 days." : "",
            });
        }
        var year = today.Year;
        var n = 0;
        foreach (var inv in invoices.OrderBy(x => x.IssueDate)) inv.Number = $"INV-{year}-{++n:0000}";
        db.Invoices.AddRange(invoices);

        // Tasks
        (string Title, string Description, TaskItemStatus Status, TaskItemPriority Priority, string[] Tags)[] raw =
        [
            ("Finalize Q4 pricing page", "Review copy with marketing and publish the new tiers.", TaskItemStatus.Todo, TaskItemPriority.High, ["web", "marketing"]),
            ("Migrate invoices to new PDF template", "Use the brand-approved template and test on all locales.", TaskItemStatus.InProgress, TaskItemPriority.Medium, ["billing"]),
            ("Onboard Helix Biotech", "Kickoff call, workspace setup, and access provisioning.", TaskItemStatus.Todo, TaskItemPriority.High, ["client"]),
            ("Fix sidebar overflow on Safari", "Nav labels clip at 1280px in Safari 17.", TaskItemStatus.Review, TaskItemPriority.Low, ["bug", "web"]),
            ("Quarterly security review", "Rotate keys and audit admin access.", TaskItemStatus.Todo, TaskItemPriority.Medium, ["security"]),
            ("Customer churn report", "Cohort analysis for the last 6 months.", TaskItemStatus.InProgress, TaskItemPriority.Medium, ["analytics"]),
            ("Set up automated payment reminders", "Send reminders 3 days before and after due date.", TaskItemStatus.Review, TaskItemPriority.High, ["billing", "automation"]),
            ("Design system: table density tokens", "Add compact density to data tables.", TaskItemStatus.Done, TaskItemPriority.Low, ["design"]),
            ("Renew SSL certificates", "Production and staging domains.", TaskItemStatus.Done, TaskItemPriority.High, ["ops"]),
            ("Write API docs for webhooks", "Document event payloads and retries.", TaskItemStatus.InProgress, TaskItemPriority.Low, ["docs"]),
            ("Plan team offsite", "Shortlist venues and draft agenda.", TaskItemStatus.Todo, TaskItemPriority.Low, ["team"]),
            ("Close Summit Ventures renewal", "Send revised proposal with 2-year discount.", TaskItemStatus.Review, TaskItemPriority.Medium, ["sales", "client"]),
            ("Archive inactive leads", "Move leads with no activity in 180 days.", TaskItemStatus.Done, TaskItemPriority.Low, ["sales"]),
        ];
        db.Tasks.AddRange(raw.Select((t, i) => new TaskItem
        {
            Id = Guid.NewGuid(),
            Title = t.Title,
            Description = t.Description,
            Status = t.Status,
            Priority = t.Priority,
            Tags = [.. t.Tags],
            Assignee = Team[i % Team.Length],
            DueDate = rand.NextDouble() < 0.8 ? today.AddDays(Between(-5, 21)) : null,
            SortOrder = i,
        }));

        // Activity
        var now = DateTime.UtcNow;
        db.Activities.AddRange(
            new Activity { Id = Guid.NewGuid(), Icon = "payments", Message = "Payment received from Brightline Studios", Timestamp = now.AddMinutes(-12) },
            new Activity { Id = Guid.NewGuid(), Icon = "person_add", Message = "New lead: Helix Biotech", Timestamp = now.AddMinutes(-95) },
            new Activity { Id = Guid.NewGuid(), Icon = "task_alt", Message = "Task “Renew SSL certificates” completed", Timestamp = now.AddMinutes(-240) },
            new Activity { Id = Guid.NewGuid(), Icon = "send", Message = "Invoice sent to Summit Ventures", Timestamp = now.AddHours(-26) });
    }
}
