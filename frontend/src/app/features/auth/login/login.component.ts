import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="login-page">
      <div class="login-wrapper">
        <div class="brand-header">
          <div class="brand-badge">
            <mat-icon>storefront</mat-icon>
          </div>
          <h1>Retail IMS</h1>
          <p>Inventory &amp; Sales Management System</p>
        </div>

        <mat-card class="login-card">
          <div class="card-top">
            <h2>Sign in to your account</h2>
            <p>Enter your staff credentials to access your workspace.</p>
          </div>

          @if (errorMessage()) {
            <div class="ims-banner error" role="alert">
              <mat-icon>error_outline</mat-icon>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" novalidate>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Username</mat-label>
              <input
                matInput
                formControlName="username"
                autocomplete="username"
                placeholder="Enter your username"
                [attr.aria-label]="'Username'"
              />
              <mat-icon matPrefix>person_outline</mat-icon>
              @if (loginForm.get('username')?.touched && loginForm.get('username')?.hasError('required')) {
                <mat-error>Username is required</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Password</mat-label>
              <input
                matInput
                [type]="hidePassword() ? 'password' : 'text'"
                formControlName="password"
                autocomplete="current-password"
                placeholder="Enter your password"
                [attr.aria-label]="'Password'"
              />
              <mat-icon matPrefix>lock_outline</mat-icon>
              <button
                mat-icon-button
                matSuffix
                type="button"
                (click)="togglePasswordVisibility()"
                [attr.aria-label]="hidePassword() ? 'Show password' : 'Hide password'"
              >
                <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (loginForm.get('password')?.touched && loginForm.get('password')?.hasError('required')) {
                <mat-error>Password is required</mat-error>
              }
            </mat-form-field>

            <button
              mat-raised-button
              color="primary"
              type="submit"
              class="full-width login-btn"
              [disabled]="loginForm.invalid || loading()"
            >
              @if (loading()) {
                <span class="btn-spinner-wrapper">
                  <mat-spinner diameter="18"></mat-spinner>
                  <span>Signing in…</span>
                </span>
              } @else {
                <span class="btn-spinner-wrapper">
                  <mat-icon>login</mat-icon>
                  <span>Sign In</span>
                </span>
              }
            </button>
          </form>

          <div class="login-footer">
            <span>Role-based access: Admin &bull; Cashier &bull; Inventory Staff</span>
          </div>
        </mat-card>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
      background-color: var(--ims-navy-900);
      background-image: radial-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px);
      background-size: 24px 24px;
    }

    .login-wrapper {
      width: 100%;
      max-width: 420px;
    }

    .brand-header {
      text-align: center;
      margin-bottom: 1.5rem;
    }

    .brand-badge {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      background: var(--ims-primary);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 0.75rem;
      box-shadow: 0 8px 20px rgba(15, 118, 110, 0.35);
    }

    .brand-badge mat-icon {
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    .brand-header h1 {
      margin: 0 0 0.25rem;
      font-size: 1.5rem;
      font-weight: 700;
      color: #ffffff;
    }

    .brand-header p {
      margin: 0;
      font-size: 0.875rem;
      color: #94a3b8;
    }

    .login-card {
      padding: 2rem !important;
      border-radius: 16px !important;
      box-shadow: 0 24px 48px rgba(0, 0, 0, 0.35) !important;
    }

    .card-top {
      margin-bottom: 1.5rem;
    }

    .card-top h2 {
      margin: 0 0 0.25rem;
      font-size: 1.2rem;
      font-weight: 700;
      color: var(--ims-navy-900);
    }

    .card-top p {
      margin: 0;
      font-size: 0.85rem;
      color: var(--ims-text-muted);
    }

    .full-width {
      width: 100%;
    }

    mat-form-field {
      margin-bottom: 0.4rem;
    }

    .login-btn {
      margin-top: 0.75rem;
      height: 46px;
      font-size: 0.95rem;
    }

    .btn-spinner-wrapper {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
    }

    .login-footer {
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--ims-border);
      text-align: center;
      font-size: 0.75rem;
      color: var(--ims-text-muted);
    }
  `],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  readonly loginForm: FormGroup = this.fb.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  readonly errorMessage = signal<string | null>(null);
  readonly hidePassword = signal(true);
  readonly loading = this.authService.loading;

  togglePasswordVisibility(): void {
    this.hidePassword.update((v) => !v);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) return;
    this.errorMessage.set(null);

    const { username, password } = this.loginForm.value as { username: string; password: string };

    this.authService.login({ username, password }).subscribe({
      error: (err: unknown) => {
        const httpErr = err as HttpErrorResponse;
        if (httpErr.status === 401 || httpErr.status === 403) {
          this.errorMessage.set('Invalid username or password. Please try again.');
        } else if (httpErr.status === 0) {
          this.errorMessage.set('Cannot connect to the server. Please check your network.');
        } else {
          const detail = (httpErr.error as { detail?: string })?.detail;
          this.errorMessage.set(detail ?? 'An unexpected error occurred. Please try again.');
        }
      },
    });
  }
}
