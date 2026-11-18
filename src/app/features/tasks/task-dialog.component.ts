import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Task, TASK_COLUMNS, TaskStatus } from '../../core/models';
import { ReferenceService } from '../../core/services/reference.service';
import { toIsoDate } from '../../core/utils';
import { TaskInput } from '../../core/services/task.service';

export interface TaskDialogData {
  task?: Task;
  status?: TaskStatus;
}

export type TaskDialogResult = { action: 'save'; value: TaskInput } | { action: 'delete' };

@Component({
  selector: 'app-task-dialog',
  imports: [
    ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatDatepickerModule, MatChipsModule, MatButtonModule, MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.task ? 'Edit task' : 'New task' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <mat-dialog-content>
        <div class="row g-3 pt-1">
          <div class="col-12">
            <mat-form-field class="w-100">
              <mat-label>Title</mat-label>
              <input matInput formControlName="title" cdkFocusInitial />
              <mat-error>Title is required</mat-error>
            </mat-form-field>
          </div>
          <div class="col-12">
            <mat-form-field class="w-100">
              <mat-label>Description</mat-label>
              <textarea matInput rows="3" formControlName="description"></textarea>
            </mat-form-field>
          </div>
          <div class="col-6">
            <mat-form-field class="w-100">
              <mat-label>Status</mat-label>
              <mat-select formControlName="status">
                @for (c of columns; track c.status) { <mat-option [value]="c.status">{{ c.label }}</mat-option> }
              </mat-select>
            </mat-form-field>
          </div>
          <div class="col-6">
            <mat-form-field class="w-100">
              <mat-label>Priority</mat-label>
              <mat-select formControlName="priority">
                <mat-option value="low">Low</mat-option>
                <mat-option value="medium">Medium</mat-option>
                <mat-option value="high">High</mat-option>
              </mat-select>
            </mat-form-field>
          </div>
          <div class="col-6">
            <mat-form-field class="w-100">
              <mat-label>Assignee</mat-label>
              <mat-select formControlName="assignee">
                @for (m of team(); track m) { <mat-option [value]="m">{{ m }}</mat-option> }
              </mat-select>
            </mat-form-field>
          </div>
          <div class="col-6">
            <mat-form-field class="w-100">
              <mat-label>Due date</mat-label>
              <input matInput [matDatepicker]="picker" formControlName="dueDate" />
              <mat-datepicker-toggle matIconSuffix [for]="picker" />
              <mat-datepicker #picker />
            </mat-form-field>
          </div>
          <div class="col-12">
            <mat-form-field class="w-100">
              <mat-label>Tags</mat-label>
              <mat-chip-grid #chipGrid aria-label="Tags">
                @for (t of tags(); track t) {
                  <mat-chip-row (removed)="removeTag(t)">
                    {{ t }}
                    <button matChipRemove [attr.aria-label]="'Remove ' + t"><mat-icon>cancel</mat-icon></button>
                  </mat-chip-row>
                }
                <input placeholder="Add tag…" [matChipInputFor]="chipGrid" [matChipInputSeparatorKeyCodes]="separators" (matChipInputTokenEnd)="addTag($event)" />
              </mat-chip-grid>
            </mat-form-field>
          </div>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions class="d-flex">
        @if (data.task) {
          <button mat-button type="button" class="tw-text-error" (click)="remove()"><mat-icon>delete</mat-icon> Delete</button>
        }
        <span class="tw-flex-1"></span>
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button type="submit">{{ data.task ? 'Save' : 'Create task' }}</button>
      </mat-dialog-actions>
    </form>
  `,
})
export class TaskDialogComponent {
  protected readonly data = inject<TaskDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<TaskDialogComponent, TaskDialogResult>);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly columns = TASK_COLUMNS;
  private readonly reference = inject(ReferenceService);
  protected readonly team = computed(() => ReferenceService.withCurrent(this.reference.team(), this.data.task?.assignee));
  protected readonly separators = [ENTER, COMMA];
  protected readonly tags = signal<string[]>(this.data.task?.tags ?? []);

  protected readonly form = this.fb.group({
    title: [this.data.task?.title ?? '', Validators.required],
    description: [this.data.task?.description ?? ''],
    status: [this.data.task?.status ?? this.data.status ?? ('todo' as TaskStatus)],
    priority: [this.data.task?.priority ?? ('medium' as Task['priority'])],
    assignee: [this.data.task?.assignee ?? this.reference.team()[0] ?? ''],
    dueDate: [this.data.task?.dueDate ? new Date(this.data.task.dueDate) : (null as Date | null)],
  });

  protected addTag(e: MatChipInputEvent): void {
    const v = (e.value || '').trim().toLowerCase();
    if (v && !this.tags().includes(v)) this.tags.update((t) => [...t, v]);
    e.chipInput.clear();
  }

  protected removeTag(tag: string): void {
    this.tags.update((t) => t.filter((x) => x !== tag));
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.ref.close({
      action: 'save',
      value: { ...v, dueDate: v.dueDate ? toIsoDate(new Date(v.dueDate)) : null, tags: this.tags() },
    });
  }

  protected remove(): void {
    this.ref.close({ action: 'delete' });
  }
}
