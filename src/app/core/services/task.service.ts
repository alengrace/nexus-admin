import { computed, Injectable } from '@angular/core';
import { Task, TaskStatus } from '../models';
import { EntityStore } from './entity-store';

export type TaskInput = Omit<Task, 'id'>;

@Injectable({ providedIn: 'root' })
export class TaskService extends EntityStore<Task> {
  readonly progress = computed(() => {
    const all = this.items().length;
    const done = this.items().filter((t) => t.status === 'done').length;
    return { all, done, open: all - done, percent: all ? Math.round((done / all) * 100) : 0 };
  });

  constructor() {
    super('tasks');
  }

  create(input: TaskInput): Promise<Task | null> {
    return this.post(input);
  }

  update(id: string, changes: Partial<TaskInput>): Promise<Task | null> {
    return this.put(id, changes);
  }

  remove(id: string): Promise<boolean> {
    return this.del(id);
  }

  /**
   * Move a task into `status`, placing it before `beforeId` (or at the end of that column).
   * Applied optimistically so drag-and-drop feels instant; the API runs the same algorithm,
   * and the board reloads from the server if the save fails.
   */
  async move(id: string, status: TaskStatus, beforeId: string | null): Promise<void> {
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

    const saved = await this.run(this.http.put<Task[]>(`${this.url}/${id}/move`, { status, beforeId }));
    if (!saved) this.load();
  }
}
