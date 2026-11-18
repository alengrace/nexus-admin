import { HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../environments/environment';

/** Base URL of the .NET API — set in src/environments/environment.ts (dev) and environment.prod.ts (prod). */
export const API_URL = environment.apiUrl;

/** Turns an HTTP error (ASP.NET ProblemDetails, network failure, …) into a user-facing sentence. */
export function apiErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Cannot reach the server. Is the API running?';
    const body = err.error as { title?: string; detail?: string; errors?: Record<string, string[]> } | null;
    const firstValidation = body?.errors ? Object.values(body.errors).flat()[0] : undefined;
    return firstValidation ?? body?.detail ?? body?.title ?? `Request failed (${err.status}).`;
  }
  return err instanceof Error ? err.message : 'Something went wrong.';
}
