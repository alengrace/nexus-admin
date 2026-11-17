import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of, throwError, delay } from 'rxjs';
import { User } from '../models';
import { safeStorage } from '../utils';

const KEY = 'nexus.session';

/** Mock auth: any valid email + a password of 6+ characters signs in. Replace `login` with your API call. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly storage = safeStorage();
  private readonly user = signal<User | null>(this.storage.get<User>(KEY));

  readonly currentUser = this.user.asReadonly();
  readonly isAuthenticated = computed(() => this.user() !== null);

  login(email: string, password: string, remember: boolean): Observable<User> {
    if (!password || password.length < 6) {
      return throwError(() => new Error('Invalid email or password.')).pipe(delay(500));
    }
    const name = email
      .split('@')[0]!
      .split(/[._-]/)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join(' ');
    const user: User = { name: name || 'Admin', email, role: 'Administrator' };
    this.user.set(user);
    if (remember) this.storage.set(KEY, user);
    return of(user).pipe(delay(600));
  }

  updateProfile(changes: Partial<User>): void {
    const u = this.user();
    if (!u) return;
    const next = { ...u, ...changes };
    this.user.set(next);
    this.storage.set(KEY, next);
  }

  logout(): void {
    this.user.set(null);
    this.storage.remove(KEY);
    this.router.navigateByUrl('/login');
  }
}
