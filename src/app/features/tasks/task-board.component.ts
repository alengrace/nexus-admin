import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Task, TASK_COLUMNS, TaskPriority, TaskStatus } from '../../core/models';
import { NotifyService } from '../../core/services/notify.service';
import { TaskService } from '../../core/services/task.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { TaskDialogComponent, TaskDialogData, TaskDialogResult } from './task-dialog.component';

@Component({
  selector: 'app-task-board',
  imports: [
    DragDropModule, DatePipe, FormsModule, MatButtonModule, MatButtonToggleModule, MatFormFieldModule, MatInputModule,
    MatIconModule, MatTooltipModule, PageHeaderComponent, AvatarComponent, StatusBadgeComponent,
  ],
  templateUrl: './task-board.component.html',
  styleUrl: './task-board.component.scss',
})
export class TaskBoardComponent {
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotifyService);
  protected readonly tasks = inject(TaskService);

  protected readonly query = signal('');
  protected readonly priority = signal<TaskPriority | 'all'>('all');
  protected readonly today = new Date().toISOString().slice(0, 10);

  protected readonly board = computed(() => {
    const q = this.query().trim().toLowerCase();
    const p = this.priority();
    const visible = this.tasks
      .items()
      .filter((t) => (p === 'all' || t.priority === p) && (!q || t.title.toLowerCase().includes(q) || t.tags.some((g) => g.includes(q))));
    return TASK_COLUMNS.map((col) => ({ ...col, tasks: visible.filter((t) => t.status === col.status) }));
  });

  protected drop(event: CdkDragDrop<Task[], Task[], Task>, status: TaskStatus): void {
    const target = event.container.data.filter((t) => t.id !== event.item.data.id);
    const before = target[event.currentIndex]?.id ?? null;
    this.tasks.move(event.item.data.id, status, before);
  }

  protected create(status: TaskStatus = 'todo'): void {
    this.openDialog({ status }).subscribe(async (r) => {
      if (r?.action === 'save' && (await this.tasks.create(r.value))) this.notify.success('Task created');
    });
  }

  protected edit(task: Task): void {
    this.openDialog({ task }).subscribe(async (r) => {
      if (r?.action === 'save') {
        if (await this.tasks.update(task.id, r.value)) this.notify.success('Task updated');
      } else if (r?.action === 'delete') {
        if (await this.tasks.remove(task.id)) this.notify.success('Task deleted');
      }
    });
  }

  private openDialog(data: TaskDialogData) {
    return this.dialog
      .open<TaskDialogComponent, TaskDialogData, TaskDialogResult>(TaskDialogComponent, { width: '600px', data })
      .afterClosed();
  }
}
