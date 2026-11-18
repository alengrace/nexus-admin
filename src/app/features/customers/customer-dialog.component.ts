import { Component, computed, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Customer } from '../../core/models';
import { ReferenceService } from '../../core/services/reference.service';
import { CustomerInput } from '../../core/services/customer.service';

@Component({
  selector: 'app-customer-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Edit customer' : 'New customer' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <mat-dialog-content>
        <div class="row g-3 pt-1">
          <div class="col-12 col-sm-6">
            <mat-form-field class="w-100">
              <mat-label>Full name</mat-label>
              <input matInput formControlName="name" cdkFocusInitial />
              @if (form.controls.name.invalid) { <mat-error>Name is required</mat-error> }
            </mat-form-field>
          </div>
          <div class="col-12 col-sm-6">
            <mat-form-field class="w-100">
              <mat-label>Company</mat-label>
              <input matInput formControlName="company" />
              @if (form.controls.company.invalid) { <mat-error>Company is required</mat-error> }
            </mat-form-field>
          </div>
          <div class="col-12 col-sm-6">
            <mat-form-field class="w-100">
              <mat-label>Email</mat-label>
              <input matInput type="email" formControlName="email" />
              <mat-icon matSuffix>mail</mat-icon>
              @if (form.controls.email.hasError('required')) { <mat-error>Email is required</mat-error> }
              @else if (form.controls.email.hasError('email')) { <mat-error>Enter a valid email</mat-error> }
            </mat-form-field>
          </div>
          <div class="col-12 col-sm-6">
            <mat-form-field class="w-100">
              <mat-label>Phone</mat-label>
              <input matInput type="tel" formControlName="phone" />
              <mat-icon matSuffix>call</mat-icon>
            </mat-form-field>
          </div>
          <div class="col-12 col-sm-6">
            <mat-form-field class="w-100">
              <mat-label>Country</mat-label>
              <mat-select formControlName="country">
                @for (c of countries(); track c) { <mat-option [value]="c">{{ c }}</mat-option> }
              </mat-select>
            </mat-form-field>
          </div>
          <div class="col-12 col-sm-6">
            <mat-form-field class="w-100">
              <mat-label>Status</mat-label>
              <mat-select formControlName="status">
                <mat-option value="active">Active</mat-option>
                <mat-option value="lead">Lead</mat-option>
                <mat-option value="inactive">Inactive</mat-option>
              </mat-select>
            </mat-form-field>
          </div>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button type="submit">{{ data ? 'Save changes' : 'Create customer' }}</button>
      </mat-dialog-actions>
    </form>
  `,
})
export class CustomerDialogComponent {
  protected readonly data = inject<Customer | null>(MAT_DIALOG_DATA, { optional: true });
  private readonly ref = inject(MatDialogRef<CustomerDialogComponent, CustomerInput>);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly reference = inject(ReferenceService);
  protected readonly countries = computed(() => ReferenceService.withCurrent(this.reference.countries(), this.data?.country));

  protected readonly form = this.fb.group({
    name: [this.data?.name ?? '', Validators.required],
    company: [this.data?.company ?? '', Validators.required],
    email: [this.data?.email ?? '', [Validators.required, Validators.email]],
    phone: [this.data?.phone ?? ''],
    country: [this.data?.country ?? this.reference.countries()[0] ?? ''],
    status: [this.data?.status ?? ('lead' as Customer['status'])],
  });

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.ref.close(this.form.getRawValue());
  }
}
