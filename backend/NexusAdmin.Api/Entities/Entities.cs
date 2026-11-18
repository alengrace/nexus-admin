namespace NexusAdmin.Api.Entities;

public enum CustomerStatus { Active, Lead, Inactive }
public enum InvoiceStatus { Draft, Sent, Paid, Overdue }
public enum TaskItemStatus { Todo, InProgress, Review, Done }
public enum TaskItemPriority { Low, Medium, High }

public class User
{
    public Guid Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Role { get; set; } = "Administrator";
    public string PasswordHash { get; set; } = "";
    public DateTime CreatedAt { get; set; }
}

public class Customer
{
    public Guid Id { get; set; }
    public string Name { get; set; } = "";
    public string Company { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Country { get; set; } = "";
    public CustomerStatus Status { get; set; }
    public DateOnly CreatedAt { get; set; }
    public string AvatarColor { get; set; } = "";

    public List<Invoice> Invoices { get; set; } = [];
}

public class Invoice
{
    public Guid Id { get; set; }
    public string Number { get; set; } = "";
    public Guid CustomerId { get; set; }
    public Customer? Customer { get; set; }
    public DateOnly IssueDate { get; set; }
    public DateOnly DueDate { get; set; }
    public InvoiceStatus Status { get; set; }
    public decimal TaxRate { get; set; }
    public string? Notes { get; set; }

    public List<InvoiceItem> Items { get; set; } = [];
}

public class InvoiceItem
{
    public int Id { get; set; }
    public Guid InvoiceId { get; set; }
    public int Position { get; set; }
    public string Description { get; set; } = "";
    public decimal Quantity { get; set; }
    public decimal UnitPrice { get; set; }
}

public class TaskItem
{
    public Guid Id { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public TaskItemStatus Status { get; set; }
    public TaskItemPriority Priority { get; set; }
    public string Assignee { get; set; } = "";
    public DateOnly? DueDate { get; set; }
    public List<string> Tags { get; set; } = [];
    /// <summary>Global board order; columns are this list filtered by status.</summary>
    public int SortOrder { get; set; }
}

public class Activity
{
    public Guid Id { get; set; }
    public string Icon { get; set; } = "";
    public string Message { get; set; } = "";
    public DateTime Timestamp { get; set; }
}

/// <summary>People tasks can be assigned to.</summary>
public class TeamMember
{
    public Guid Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public bool IsActive { get; set; } = true;
    public int SortOrder { get; set; }
}

/// <summary>Countries offered when creating or editing a customer.</summary>
public class Country
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public int SortOrder { get; set; }
}

/// <summary>Your own business details, printed on invoices. Single row (Id = 1).</summary>
public class CompanyProfile
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string AddressLine1 { get; set; } = "";
    public string AddressLine2 { get; set; } = "";
    public string Email { get; set; } = "";
}
