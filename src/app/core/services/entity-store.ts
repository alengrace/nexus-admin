import { HttpClient } from '@angular/common/http';
import { effect, inject, signal, untracked } from '@angular/core';
import { catchError, firstValueFrom, map, Observable, of } from 'rxjs';
import { API_URL, apiErrorMessage } from '../api';
import { ActivityService } from './activity.service';
import { AuthService } from './auth.service';
import { NotifyService } from './notify.service';

/**
 * Signal-based cache of one API collection. Loads when the user signs in, clears on sign-out.
 * Mutations resolve to the saved entity (or `true`) on success and `null` on failure — the
 * error has already been shown to the user, so callers only handle the happy path.
 */
export abstract class EntityStore<T extends { id: string }> {
  protected readonly http = inject(HttpClient);
  protected readonly notify = inject(NotifyService);
  protected readonly activity = inject(ActivityService);
  private readonly auth = inject(AuthService);

  protected readonly state = signal<T[]>([]);
  private readonly loadedState = signal(false);

  /** Read-only view of all entities. */
  readonly items = this.state.asReadonly();
  /** True once the first load has finished (success or failure). */
  readonly loaded = this.loadedState.asReadonly();

  protected readonly url: string;

  protected constructor(resource: string) {
    this.url = `${API_URL}/${resource}`;
    effect(() => {
      const authed = this.auth.isAuthenticated();
      untracked(() => {
        if (authed) this.load();
        else {
          this.state.set([]);
          this.loadedState.set(false);
        }
      });
    });
  }

  load(): void {
    this.http.get<T[]>(this.url).subscribe({
      next: (list) => {
        this.state.set(list);
        this.loadedState.set(true);
      },
      error: (e) => {
        this.loadedState.set(true);
        this.notify.error(apiErrorMessage(e));
      },
    });
  }

  find(id: string | null | undefined): T | undefined {
    return id ? this.state().find((e) => e.id === id) : undefined;
  }

  protected async post(body: unknown): Promise<T | null> {
    const created = await this.run(this.http.post<T>(this.url, body));
    if (created) this.state.update((list) => [created, ...list]);
    return created;
  }

  /** PUTs the existing entity merged with `changes` (the API expects the full shape). */
  protected async put(id: string, changes: object, path = ''): Promise<T | null> {
    const body = { ...this.find(id), ...changes };
    return this.replace(await this.run(this.http.put<T>(`${this.url}/${id}${path}`, body)));
  }

  protected async patchPath(id: string, path: string, body: unknown): Promise<T | null> {
    return this.replace(await this.run(this.http.patch<T>(`${this.url}/${id}${path}`, body)));
  }

  protected async del(id: string): Promise<boolean> {
    const ok = await this.run(this.http.delete(`${this.url}/${id}`).pipe(map(() => true)));
    if (ok) this.state.update((list) => list.filter((e) => e.id !== id));
    return !!ok;
  }

  /** Runs a request; on success refreshes the activity feed, on failure shows the error and yields null. */
  protected run<R>(req: Observable<R>): Promise<R | null> {
    return firstValueFrom(
      req.pipe(
        map((r) => {
          this.activity.refresh();
          return r;
        }),
        catchError((e) => {
          this.notify.error(apiErrorMessage(e));
          return of(null);
        }),
      ),
    );
  }

  private replace(saved: T | null): T | null {
    if (saved) this.state.update((list) => list.map((e) => (e.id === saved.id ? saved : e)));
    return saved;
  }
}
