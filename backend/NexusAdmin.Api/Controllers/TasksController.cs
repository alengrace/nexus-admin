using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NexusAdmin.Api.Data;
using NexusAdmin.Api.Dtos;
using NexusAdmin.Api.Entities;
using NexusAdmin.Api.Services;

namespace NexusAdmin.Api.Controllers;

[ApiController]
[Route("api/tasks")]
public class TasksController(AppDbContext db, ActivityLog activity) : ControllerBase
{
    /// <summary>All tasks in board order.</summary>
    [HttpGet]
    public async Task<IEnumerable<TaskDto>> List(CancellationToken ct) =>
        (await db.Tasks.AsNoTracking().OrderBy(t => t.SortOrder).ToListAsync(ct)).Select(t => t.ToDto());

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TaskDto>> Get(Guid id, CancellationToken ct)
    {
        var t = await db.Tasks.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct);
        return t is null ? NotFound() : t.ToDto();
    }

    /// <summary>New tasks go to the top of the board.</summary>
    [HttpPost]
    public async Task<ActionResult<TaskDto>> Create(TaskInput input, CancellationToken ct)
    {
        var min = await db.Tasks.Select(t => (int?)t.SortOrder).MinAsync(ct) ?? 0;
        var task = new TaskItem { Id = Guid.NewGuid(), SortOrder = min - 1 };
        task.Apply(input);
        db.Tasks.Add(task);
        activity.Add("add_task", $"Task “{task.Title}” created");
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = task.Id }, task.ToDto());
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TaskDto>> Update(Guid id, TaskInput input, CancellationToken ct)
    {
        var task = await db.Tasks.FindAsync([id], ct);
        if (task is null) return NotFound();
        var wasDone = task.Status == TaskItemStatus.Done;
        task.Apply(input);
        if (!wasDone && task.Status == TaskItemStatus.Done) activity.Add("task_alt", $"Task “{task.Title}” completed");
        await db.SaveChangesAsync(ct);
        return task.ToDto();
    }

    /// <summary>
    /// Moves a task into <c>status</c>, placing it before <c>beforeId</c> or at the end of that column.
    /// Same algorithm as the board's optimistic update, so client and server agree on the order.
    /// </summary>
    [HttpPut("{id:guid}/move")]
    public async Task<ActionResult<IEnumerable<TaskDto>>> Move(Guid id, MoveTaskInput input, CancellationToken ct)
    {
        var list = await db.Tasks.OrderBy(t => t.SortOrder).ToListAsync(ct);
        var task = list.FirstOrDefault(t => t.Id == id);
        if (task is null) return NotFound();

        list.Remove(task);
        var wasDone = task.Status == TaskItemStatus.Done;
        task.Status = input.Status;

        var to = input.BeforeId is { } before ? list.FindIndex(t => t.Id == before) : -1;
        if (to < 0)
        {
            var lastInColumn = list.FindLastIndex(t => t.Status == input.Status);
            to = lastInColumn < 0 ? list.Count : lastInColumn + 1;
        }
        list.Insert(to, task);
        for (var i = 0; i < list.Count; i++) list[i].SortOrder = i;

        if (!wasDone && task.Status == TaskItemStatus.Done) activity.Add("task_alt", $"Task “{task.Title}” completed");
        await db.SaveChangesAsync(ct);
        return list.Select(t => t.ToDto()).ToList();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var task = await db.Tasks.FindAsync([id], ct);
        if (task is null) return NotFound();
        db.Tasks.Remove(task);
        activity.Add("delete", $"Task “{task.Title}” deleted");
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
