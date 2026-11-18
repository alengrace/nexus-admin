using Microsoft.EntityFrameworkCore;
using NexusAdmin.Api.Entities;

namespace NexusAdmin.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<InvoiceItem> InvoiceItems => Set<InvoiceItem>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();
    public DbSet<Activity> Activities => Set<Activity>();
    public DbSet<TeamMember> TeamMembers => Set<TeamMember>();
    public DbSet<Country> Countries => Set<Country>();
    public DbSet<CompanyProfile> CompanyProfiles => Set<CompanyProfile>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(120);
            e.Property(x => x.Email).HasMaxLength(256);
            e.Property(x => x.Role).HasMaxLength(60);
            e.HasIndex(x => x.Email).IsUnique();
        });

        b.Entity<Customer>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(120);
            e.Property(x => x.Company).HasMaxLength(160);
            e.Property(x => x.Email).HasMaxLength(256);
            e.Property(x => x.Phone).HasMaxLength(40);
            e.Property(x => x.Country).HasMaxLength(80);
            e.Property(x => x.AvatarColor).HasMaxLength(16);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.HasIndex(x => x.Status);
        });

        b.Entity<Invoice>(e =>
        {
            e.Property(x => x.Number).HasMaxLength(32);
            e.HasIndex(x => x.Number).IsUnique();
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.TaxRate).HasPrecision(5, 2);
            e.Property(x => x.Notes).HasMaxLength(2000);
            e.HasOne(x => x.Customer).WithMany(c => c.Invoices).HasForeignKey(x => x.CustomerId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(x => x.Items).WithOne().HasForeignKey(i => i.InvoiceId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(x => x.Status);
        });

        b.Entity<InvoiceItem>(e =>
        {
            e.Property(x => x.Description).HasMaxLength(300);
            e.Property(x => x.Quantity).HasPrecision(18, 2);
            e.Property(x => x.UnitPrice).HasPrecision(18, 2);
        });

        b.Entity<TaskItem>(e =>
        {
            e.ToTable("Tasks");
            e.Property(x => x.Title).HasMaxLength(200);
            e.Property(x => x.Description).HasMaxLength(4000);
            e.Property(x => x.Assignee).HasMaxLength(120);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Priority).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Tags); // EF Core 8 primitive collection → JSON column
            e.HasIndex(x => x.SortOrder);
        });

        b.Entity<Activity>(e =>
        {
            e.ToTable("Activities");
            e.Property(x => x.Icon).HasMaxLength(60);
            e.Property(x => x.Message).HasMaxLength(500);
            e.HasIndex(x => x.Timestamp);
        });

        b.Entity<TeamMember>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(120);
            e.Property(x => x.Email).HasMaxLength(256);
            e.HasIndex(x => x.Name).IsUnique();
        });

        b.Entity<Country>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(80);
            e.HasIndex(x => x.Name).IsUnique();
        });

        b.Entity<CompanyProfile>(e =>
        {
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.Name).HasMaxLength(160);
            e.Property(x => x.AddressLine1).HasMaxLength(200);
            e.Property(x => x.AddressLine2).HasMaxLength(200);
            e.Property(x => x.Email).HasMaxLength(256);
        });
    }
}
