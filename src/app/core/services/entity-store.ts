import { effect, signal } from '@angular/core';
import { safeStorage } from '../utils';

/**
 * Minimal signal-based store with localStorage persistence.
 * Swap `load`/`persist` for HTTP calls to back it with a real API.
 */
export abstract class EntityStore<T extends { id: string }> {
  private readonly storage = safeStorage();
  private readonly storageKey: string;
  protected readonly state = signal<T[]>([]);

  /** Read-only view of all entities. */
  readonly items = this.state.asReadonly();

  protected constructor(key: string, seed: () => T[]) {
    this.storageKey = `nexus.${key}`;
    this.state.set(this.storage.get<T[]>(this.storageKey) ?? seed());
    effect(() => this.storage.set(this.storageKey, this.state()));
  }

  find(id: string | null | undefined): T | undefined {
    return id ? this.state().find((e) => e.id === id) : undefined;
  }

  protected insert(entity: T): T {
    this.state.update((list) => [entity, ...list]);
    return entity;
  }

  protected patch(id: string, changes: Partial<T>): T | undefined {
    let updated: T | undefined;
    this.state.update((list) =>
      list.map((e) => {
        if (e.id !== id) return e;
        updated = { ...e, ...changes, id };
        return updated;
      }),
    );
    return updated;
  }

  protected delete(id: string): void {
    this.state.update((list) => list.filter((e) => e.id !== id));
  }
}
