import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDividerModule } from '@angular/material/divider';
import { InventoryService } from '../../../core/services/inventory.service';
import { StockReceiptResponse, StockReceiptItemResponse } from '../../../core/models/admin.models';
import { printStockReceipt } from '../../../core/utils/receipt-print.util';

@Component({
  selector: 'app-receipt-history',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatDividerModule,
  ],
  template: `
    <div class="ims-page">
      <div class="ims-header">
        <div>
          <h1>Stock Receipt History</h1>
          <p>Audit trail of all incoming stock receipts, deliveries and supplier records.</p>
        </div>
        <div class="ims-header-actions">
          <button mat-raised-button color="primary" routerLink="/inventory/receive">
            <mat-icon>move_to_inbox</mat-icon> Receive Stock
          </button>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" class="mb-3"></mat-progress-bar>
      }

      @if (errorMessage()) {
        <div class="ims-banner error">
          <mat-icon>error_outline</mat-icon>
          <span>{{ errorMessage() }}</span>
        </div>
      }

      <mat-card class="ims-card ims-card-pad">
        <!-- Date Filters Bar -->
        <div class="ims-toolbar">
          <div class="ims-filters">
            <mat-form-field appearance="outline" density="compact">
              <mat-label>Start Date</mat-label>
              <input matInput type="date" [(ngModel)]="startDate" />
            </mat-form-field>

            <mat-form-field appearance="outline" density="compact">
              <mat-label>End Date</mat-label>
              <input matInput type="date" [(ngModel)]="endDate" />
            </mat-form-field>

            <button mat-flat-button color="primary" (click)="applyFilters()">
              <mat-icon>filter_list</mat-icon> Apply Filter
            </button>

            <button mat-stroked-button (click)="resetFilters()" [disabled]="!startDate && !endDate">
              <mat-icon>clear</mat-icon> Reset
            </button>
          </div>

          <button mat-icon-button (click)="loadReceipts(currentPage())" title="Refresh">
            <mat-icon>refresh</mat-icon>
          </button>
        </div>

        <!-- History Table -->
        <div class="ims-table-wrap">
          <table class="ims-table">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Date &amp; Time</th>
                <th>Supplier</th>
                <th>Received By</th>
                <th class="text-right">Total Units</th>
                <th>Notes</th>
                <th class="text-center" style="width: 120px;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @if (receipts().length === 0 && !loading()) {
                <tr>
                  <td colspan="7">
                    <div class="ims-empty">
                      <mat-icon>receipt_long</mat-icon>
                      No stock receipt records found.
                    </div>
                  </td>
                </tr>
              }
              @for (receipt of receipts(); track receipt.id) {
                <tr>
                  <td><code>{{ receipt.receiptReference }}</code></td>
                  <td>{{ receipt.receivedDate | date:'medium' }}</td>
                  <td><strong>{{ receipt.supplierName }}</strong></td>
                  <td>{{ receipt.receivedByUsername }}</td>
                  <td class="text-right">
                    <span class="ims-badge info">{{ receipt.totalQuantityReceived }} units</span>
                  </td>
                  <td class="notes-col">{{ receipt.notes || '—' }}</td>
                  <td class="text-center">
                    <button mat-icon-button color="primary" (click)="viewDetails(receipt)" title="View Details">
                      <mat-icon>visibility</mat-icon>
                    </button>
                    <button mat-icon-button color="accent" (click)="downloadPdf(receipt)" title="Download PDF">
                      <mat-icon>download</mat-icon>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        @if (totalPages() > 0) {
          <div class="ims-pagination">
            <span>Page {{ currentPage() + 1 }} of {{ totalPages() }} ({{ totalElements() }} total receipts)</span>
            <div class="ims-page-actions">
              <button mat-stroked-button [disabled]="currentPage() === 0" (click)="goToPage(currentPage() - 1)">
                <mat-icon>chevron_left</mat-icon> Previous
              </button>
              <button mat-stroked-button [disabled]="currentPage() >= totalPages() - 1" (click)="goToPage(currentPage() + 1)">
                Next <mat-icon>chevron_right</mat-icon>
              </button>
            </div>
          </div>
        }
      </mat-card>

      <!-- DETAIL VIEW MODAL -->
      @if (selectedReceipt(); as receipt) {
        <div class="ims-modal-backdrop" (click)="closeDetails()">
          <div class="ims-modal lg" (click)="$event.stopPropagation()">
            <div class="ims-modal-header">
              <div>
                <h2>Stock Receipt Details</h2>
                <code>{{ receipt.receiptReference }}</code>
              </div>
              <button mat-icon-button (click)="closeDetails()">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="info-grid">
              <div>
                <span class="info-label">Supplier</span>
                <strong>{{ receipt.supplierName }}</strong>
              </div>
              <div>
                <span class="info-label">Received Date</span>
                <strong>{{ receipt.receivedDate | date:'medium' }}</strong>
              </div>
              <div>
                <span class="info-label">Received By</span>
                <strong>{{ receipt.receivedByUsername }}</strong>
              </div>
              <div>
                <span class="info-label">Total Quantity</span>
                <strong>{{ receipt.totalQuantityReceived }} units</strong>
              </div>
              @if (receipt.notes) {
                <div class="span-2">
                  <span class="info-label">Notes</span>
                  <span>{{ receipt.notes }}</span>
                </div>
              }
            </div>

            <h3 class="sub-heading">Received Line Items</h3>
            <div class="ims-table-wrap">
              <table class="ims-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th class="text-right">Quantity</th>
                    <th class="text-right">Unit Cost</th>
                    <th class="text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of receipt.items; track item.id) {
                    <tr>
                      <td><strong>{{ item.productName }}</strong></td>
                      <td><code>{{ item.productSku }}</code></td>
                      <td class="text-right"><strong>+{{ item.quantityReceived }}</strong></td>
                      <td class="text-right">&#8377;{{ item.unitCost | number:'1.2-2' }}</td>
                      <td class="text-right">
                        <strong>&#8377;{{ (item.quantityReceived * item.unitCost) | number:'1.2-2' }}</strong>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="ims-modal-footer">
              <button mat-flat-button color="primary" (click)="downloadPdf(receipt)">
                <mat-icon>download</mat-icon> Download PDF
              </button>
              <button mat-stroked-button (click)="closeDetails()">Close</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .notes-col { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ims-text-secondary); }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem 1rem;
      font-size: 0.875rem;
      margin-bottom: 1.25rem;
      background: var(--ims-surface-muted);
      border: 1px solid var(--ims-border);
      border-radius: var(--ims-radius-md);
      padding: 1rem;
    }
    .info-grid > div { display: flex; flex-direction: column; gap: 2px; }
    .info-label { font-size: 0.72rem; text-transform: uppercase; font-weight: 600; color: var(--ims-text-muted); }
    .span-2 { grid-column: span 2; }
    .sub-heading { font-size: 0.95rem; font-weight: 700; margin: 0 0 0.625rem; }
  `],
})
export class ReceiptHistoryComponent implements OnInit {
  private readonly inventoryService = inject(InventoryService);
  private readonly datePipe = inject(DatePipe);
  private readonly decimalPipe = inject(DecimalPipe);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly receipts = signal<StockReceiptResponse[]>([]);
  readonly selectedReceipt = signal<StockReceiptResponse | null>(null);

  readonly currentPage = signal(0);
  readonly totalPages = signal(0);
  readonly totalElements = signal(0);

  startDate = '';
  endDate = '';

  ngOnInit(): void {
    this.loadReceipts(0);
  }

  loadReceipts(page: number): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    const startIso = this.startDate ? new Date(this.startDate + 'T00:00:00').toISOString() : undefined;
    const endIso = this.endDate ? new Date(this.endDate + 'T23:59:59').toISOString() : undefined;

    this.inventoryService.getReceiptHistory(startIso, endIso, page, 15).subscribe({
      next: (res) => {
        this.receipts.set(res.content ?? []);
        this.currentPage.set(res.number ?? page);
        this.totalPages.set(res.totalPages ?? 0);
        this.totalElements.set(res.totalElements ?? 0);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.message || 'Failed to load stock receipt history. Please try again.');
      },
    });
  }

  applyFilters(): void {
    this.loadReceipts(0);
  }

  resetFilters(): void {
    this.startDate = '';
    this.endDate = '';
    this.loadReceipts(0);
  }

  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages()) {
      this.loadReceipts(page);
    }
  }

  viewDetails(receipt: StockReceiptResponse): void {
    this.selectedReceipt.set(receipt);
  }

  closeDetails(): void {
    this.selectedReceipt.set(null);
  }

  downloadPdf(receipt: StockReceiptResponse): void {
    printStockReceipt(receipt, this.datePipe, this.decimalPipe);
  }
}
