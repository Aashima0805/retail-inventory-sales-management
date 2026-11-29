import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { AdminService } from '../../../core/services/admin.service';
import { AuditLogResponse } from '../../../core/models/admin.models';

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatChipsModule,
  ],
  template: `
    <div class="ims-page">
      <div class="ims-header">
        <div>
          <h1>Audit Logs</h1>
          <p>Complete historical trail of administrative, inventory and sales transactions.</p>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" class="mb-3"></mat-progress-bar>
      }

      <mat-card class="ims-card ims-card-pad">
        <!-- Filter Toolbar -->
        <div class="ims-toolbar">
          <div class="ims-filters">
            <mat-form-field appearance="outline" density="compact">
              <mat-label>Event Type</mat-label>
              <mat-select [(ngModel)]="selectedEventType" (selectionChange)="loadLogs(0)">
                <mat-option value="">All Events</mat-option>
                <mat-option value="SALE_COMPLETED">SALE_COMPLETED</mat-option>
                <mat-option value="STOCK_RECEIPT">STOCK_RECEIPT</mat-option>
                <mat-option value="STOCK_ADJUSTMENT">STOCK_ADJUSTMENT</mat-option>
                <mat-option value="PRODUCT_CREATED">PRODUCT_CREATED</mat-option>
                <mat-option value="PRODUCT_UPDATED">PRODUCT_UPDATED</mat-option>
                <mat-option value="PRODUCT_DEACTIVATED">PRODUCT_DEACTIVATED</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" density="compact">
              <mat-label>Start Date (ISO)</mat-label>
              <input matInput [(ngModel)]="startDate" placeholder="2026-01-01T00:00:00Z" />
            </mat-form-field>

            <mat-form-field appearance="outline" density="compact">
              <mat-label>End Date (ISO)</mat-label>
              <input matInput [(ngModel)]="endDate" placeholder="2026-12-31T23:59:59Z" />
            </mat-form-field>

            <button mat-flat-button color="primary" (click)="loadLogs(0)">Filter</button>
            <button mat-stroked-button (click)="resetFilters()">Reset</button>
          </div>
        </div>

        <!-- Logs Table -->
        <div class="ims-table-wrap">
          <table class="ims-table">
            <thead>
              <tr>
                <th style="width: 180px;">Timestamp</th>
                <th>Event Type</th>
                <th>Target Entity</th>
                <th>Entity ID</th>
                <th>Performed By</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              @if (logs().length === 0) {
                <tr>
                  <td colspan="6">
                    <div class="ims-empty">
                      <mat-icon>history</mat-icon>
                      No audit logs matching current criteria.
                    </div>
                  </td>
                </tr>
              }
              @for (log of logs(); track log.id) {
                <tr>
                  <td class="nowrap">{{ log.timestamp | date:'medium' }}</td>
                  <td>
                    <span class="ims-badge"
                      [class.success]="log.eventType.includes('SALE')"
                      [class.warning]="log.eventType.includes('STOCK')"
                      [class.info]="log.eventType.includes('PRODUCT')">
                      {{ log.eventType }}
                    </span>
                  </td>
                  <td>{{ log.entityName }}</td>
                  <td><code>#{{ log.entityId }}</code></td>
                  <td><strong>{{ log.performedByUsername ?? 'SYSTEM' }}</strong></td>
                  <td>{{ log.description }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Pagination Bar -->
        <div class="ims-pagination">
          <span>Page {{ currentPage() + 1 }} of {{ totalPages() > 0 ? totalPages() : 1 }} (Total: {{ totalElements() }} entries)</span>
          <div class="ims-page-actions">
            <button mat-stroked-button [disabled]="currentPage() === 0 || loading()" (click)="loadLogs(currentPage() - 1)">
              <mat-icon>chevron_left</mat-icon> Previous
            </button>
            <button mat-stroked-button [disabled]="currentPage() >= totalPages() - 1 || loading()" (click)="loadLogs(currentPage() + 1)">
              Next <mat-icon>chevron_right</mat-icon>
            </button>
          </div>
        </div>
      </mat-card>
    </div>
  `,
  styles: [`
    .nowrap { white-space: nowrap; }
  `],
})
export class AuditLogsComponent implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly loading = signal(false);
  readonly logs = signal<AuditLogResponse[]>([]);
  readonly currentPage = signal(0);
  readonly totalPages = signal(1);
  readonly totalElements = signal(0);

  selectedEventType = '';
  startDate = '';
  endDate = '';

  ngOnInit(): void {
    this.loadLogs(0);
  }

  loadLogs(page: number): void {
    this.loading.set(true);
    this.currentPage.set(page);

    this.adminService
      .getAuditLogs({
        eventType: this.selectedEventType.trim() || undefined,
        startDate: this.startDate.trim() || undefined,
        endDate: this.endDate.trim() || undefined,
        page,
        size: 15,
      })
      .subscribe({
        next: (res) => {
          this.logs.set(res.content ?? []);
          this.totalPages.set(res.totalPages ?? 1);
          this.totalElements.set(res.totalElements ?? 0);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  resetFilters(): void {
    this.selectedEventType = '';
    this.startDate = '';
    this.endDate = '';
    this.loadLogs(0);
  }
}
