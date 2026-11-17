import { computed, inject, Injectable } from '@angular/core';
import { seedTasks } from '../mock-data';
import { Task, TaskStatus } from '../models';
import { uid } from '../utils';
import { ActivityService } from './activity.service';
import { EntityStore } from './entity-store';

export type TaskInput = Omit<Task, 'id'>;

@Injectable({ providedIn: 'root' })
export class TaskService extends EntityStore<Task> {
  private readonly activity = inject(ActivityService);

  readonly progress = computed(() => {
    const all = this.items().length;
    const done = this.items().filter((t) => t.status === 'done').length;
    return { all, done, open: all - done, percent: all ? Math.round((done / all) * 100) : 0 };
  });

  constructor() {
    super('tasks', seedTasks);
  }

  create(input: TaskInput): Task {
    const task = this.insert({ ...input, id: uid() });
    this.activity.log('add_task', `Task “${task.title}” created`);
    return task;
  }

  update(id: string, changes: Partial<TaskInput>): void {
    this.patch(id, changes);
  }

  remove(id: string): void {
    const t = this.find(id);
    this.delete(id);
    if (t) this.activity.log('delete', `Task “${t.title}” deleted`);
  }

  /**
   * Move a task into `status`, placing it before `beforeId` (or at the end of that column).
   * Works with filtered views because ordering is resolved against the full list.
   */
  move(id: string, status: TaskStatus, beforeId: string | null): void {
    const list = [...this.state()];
    const from = list.findIndex((t) => t.id === id);
    if (from < 0) return;
    const [task] = list.splice(from, 1);
    const moved = { ...task!, status };
    let to = beforeId ? list.findIndex((t) => t.id === beforeId) : -1;
    if (to < 0) {
      const lastInColumn = list.map((t) => t.status).lastIndexOf(status);
      to = lastInColumn < 0 ? list.length : lastInColumn + 1;
    }
    list.splice(to, 0, moved);
    this.state.set(list);
    if (task!.status !== status && status === 'done') {
      this.activity.log('task_alt', `Task “${moved.title}” completed`);
    }
  }
}
