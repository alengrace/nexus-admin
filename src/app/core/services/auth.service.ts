import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, map, Observable, tap, throwError } from 'rxjs';
import { API_URL, apiErrorMessage } from '../api';
import { User } from '../models';

const KEY = 'nexus.session';

interface Session {
  token: string;
  expiresAt: string; // ISO
  user: User;
}

interface AuthResponse {
  token: string;
  expiresAt: string;
  user: User;
}

/** JWT session against the .NET API. "Remember me" keeps it in localStorage, otherwise sessionStorage. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal<Session | null>(restore());

  readonly currentUser = computed(() => this.session()?.user ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);

  token(): string | null {
    const s = this.session();
    if (s && new Date(s.expiresAt) <= new Date()) {
      this.clear();
      return null;
    }
    return s?.token ?? null;
  }

  login(email: string, password: string, remember: boolean): Observable<User> {
    return this.http.post<AuthResponse>(`${API_URL}/auth/login`, { email, password }).pipe(
      tap((r) => {
        const s: Session = { token: r.token, expiresAt: r.expiresAt, user: r.user };
        persist(s, remember);
        this.session.set(s);
      }),
      map((r) => r.user),
      catchError((e) => throwError(() => new Error(apiErrorMessage(e)))),
    );
  }

  /** Saves name/email on the server. Resolves to the updated user, or throws with a readable message. */
  async updateProfile(changes: Pick<User, 'name' | 'email'>): Promise<User> {
    try {
      const user = await firstValueFrom(this.http.put<User>(`${API_URL}/auth/me`, changes));
      const s = this.session();
      if (s) {
        const next = { ...s, user };
        persist(next, isRemembered());
        this.session.set(next);
      }
      return user;
    } catch (e) {
      throw new Error(apiErrorMessage(e));
    }
  }

  logout(): void {
    this.clear();
    this.router.navigateByUrl('/login');
  }

  /** Called by the interceptor when the API rejects the token. */
  sessionExpired(): void {
    if (!this.session()) return;
    this.clear();
    this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
  }

  private clear(): void {
    this.session.set(null);
    for (const store of storages()) {
      try {
        store.removeItem(KEY);
      } catch {
        /* ignore */
      }
    }
  }
}

function storages(): Storage[] {
  try {
    return [localStorage, sessionStorage];
  } catch {
    return [];
  }
}

function restore(): Session | null {
  for (const store of storages()) {
    try {
      const raw = store.getItem(KEY);
      if (!raw) continue;
      const s = JSON.parse(raw) as Session;
      if (s?.token && new Date(s.expiresAt) > new Date()) return s;
      store.removeItem(KEY);
    } catch {
      /* ignore corrupt or legacy entries */
    }
  }
  return null;
}

function isRemembered(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

function persist(s: Session, remember: boolean): void {
  try {
    (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s));
    (remember ? sessionStorage : localStorage).removeItem(KEY);
  } catch {
    /* storage unavailable — session lives in memory only */
  }
}
