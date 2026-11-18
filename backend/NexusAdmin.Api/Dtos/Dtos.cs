using System.ComponentModel.DataAnnotations;
using NexusAdmin.Api.Entities;

namespace NexusAdmin.Api.Dtos;

// ---- Auth ----
public record LoginRequest([Required, EmailAddress] string Email, [Required] string Password);
public record UserDto(string Name, string Email, string Role);
public record AuthResponse(string Token, DateTime ExpiresAt, UserDto User);
public record ProfileInput([Required, MaxLength(120)] string Name, [Required, EmailAddress, MaxLength(256)] string Email);

// ---- Customers ----
public record CustomerDto(
    Guid Id, string Name, string Company, string Email, string Phone, string Country,
    CustomerStatus Status, DateOnly CreatedAt, string AvatarColor);

public record CustomerInput(
    [Required, MaxLength(120)] string Name,
    [Required, MaxLength(160)] string Company,
    [Required, EmailAddress, MaxLength(256)] string Email,
    [MaxLength(40)] string? Phone,
    [MaxLength(80)] string? Country,
    CustomerStatus Status);

// ---- Invoices ----
public record InvoiceItemDto(
    [Required, MaxLength(300)] string Description,
    [Range(0.01, 1_000_000)] decimal Quantity,
    [Range(0, 100_000_000)] decimal UnitPrice);

public record InvoiceDto(
    Guid Id, string Number, Guid CustomerId, DateOnly IssueDate, DateOnly DueDate,
    InvoiceStatus Status, IReadOnlyList<InvoiceItemDto> Items, decimal TaxRate, string? Notes);

public record InvoiceInput(
    Guid CustomerId,
    DateOnly IssueDate,
    DateOnly DueDate,
    InvoiceStatus Status,
    [Required, MinLength(1)] List<InvoiceItemDto> Items,
    [Range(0, 100)] decimal TaxRate,
    [MaxLength(2000)] string? Notes);

public record InvoiceStatusInput(InvoiceStatus Status);

// ---- Tasks ----
public record TaskDto(
    Guid Id, string Title, string Description, TaskItemStatus Status, TaskItemPriority Priority,
    string Assignee, DateOnly? DueDate, IReadOnlyList<string> Tags);

public record TaskInput(
    [Required, MaxLength(200)] string Title,
    [MaxLength(4000)] string? Description,
    TaskItemStatus Status,
    TaskItemPriority Priority,
    [MaxLength(120)] string? Assignee,
    DateOnly? DueDate,
    List<string>? Tags);

/// <summary>Move a task into <see cref="Status"/>, before <see cref="BeforeId"/> (or to the end of that column).</summary>
public record MoveTaskInput(TaskItemStatus Status, Guid? BeforeId);

// ---- Activity ----
public record ActivityDto(Guid Id, string Icon, string Message, DateTime Timestamp);

public static class Mapping
{
    public static UserDto ToDto(this User u) => new(u.Name, u.Email, u.Role);

    public static CustomerDto ToDto(this Customer c) =>
        new(c.Id, c.Name, c.Company, c.Email, c.Phone, c.Country, c.Status, c.CreatedAt, c.AvatarColor);

    public static InvoiceDto ToDto(this Invoice i) =>
        new(i.Id, i.Number, i.CustomerId, i.IssueDate, i.DueDate, i.Status,
            i.Items.OrderBy(x => x.Position).Select(x => new InvoiceItemDto(x.Description, x.Quantity, x.UnitPrice)).ToList(),
            i.TaxRate, i.Notes);

    public static TaskDto ToDto(this TaskItem t) =>
        new(t.Id, t.Title, t.Description, t.Status, t.Priority, t.Assignee, t.DueDate, t.Tags);

    public static ActivityDto ToDto(this Activity a) =>
        new(a.Id, a.Icon, a.Message, DateTime.SpecifyKind(a.Timestamp, DateTimeKind.Utc));

    public static void Apply(this Customer c, CustomerInput input)
    {
        c.Name = input.Name.Trim();
        c.Company = input.Company.Trim();
        c.Email = input.Email.Trim();
        c.Phone = input.Phone?.Trim() ?? "";
        c.Country = input.Country?.Trim() ?? "";
        c.Status = input.Status;
    }

    public static void Apply(this Invoice i, InvoiceInput input)
    {
        i.CustomerId = input.CustomerId;
        i.IssueDate = input.IssueDate;
        i.DueDate = input.DueDate;
        i.Status = input.Status;
        i.TaxRate = input.TaxRate;
        i.Notes = input.Notes;
        i.Items.Clear();
        i.Items.AddRange(input.Items.Select((x, idx) => new InvoiceItem
        {
            Position = idx,
            Description = x.Description.Trim(),
            Quantity = x.Quantity,
            UnitPrice = x.UnitPrice,
        }));
    }

    public static void Apply(this TaskItem t, TaskInput input)
    {
        t.Title = input.Title.Trim();
        t.Description = input.Description ?? "";
        t.Status = input.Status;
        t.Priority = input.Priority;
        t.Assignee = input.Assignee ?? "";
        t.DueDate = input.DueDate;
        t.Tags = (input.Tags ?? []).Select(s => s.Trim()).Where(s => s.Length > 0).Distinct().ToList();
    }
}
