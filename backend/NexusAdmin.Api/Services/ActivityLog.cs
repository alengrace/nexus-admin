using NexusAdmin.Api.Data;
using NexusAdmin.Api.Entities;

namespace NexusAdmin.Api.Services;

/// <summary>Queues an activity entry on the current DbContext; it is saved with the caller's SaveChanges.</summary>
public class ActivityLog(AppDbContext db)
{
    public Activity Add(string icon, string message)
    {
        var entry = new Activity { Id = Guid.NewGuid(), Icon = icon, Message = message, Timestamp = DateTime.UtcNow };
        db.Activities.Add(entry);
        return entry;
    }
}
