import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../../core/services/auth.service';
import { PosService } from '../../../core/services/pos.service';
import { SaleResponse } from '../../../core/models/admin.models';
import { printSaleReceipt } from '../../../core/utils/receipt-print.util';

@Component({
  selector: 'app-cashier-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule,
  ],
  template: `
    <div class="ims-page">
      <div class="ims-header no-print">
        <div>
          <h1>Cashier Dashboard</h1>
          <p>Welcome, <strong>{{ currentUser()?.fullName }}</strong>. Store checkout register and shift summary.</p>
        </div>
        <div class="ims-header-actions">
          <button mat-raised-button color="primary" routerLink="/cashier/pos" class="pos-action-btn">
            <mat-icon>point_of_sale</mat-icon> Open Register / POS
          </button>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" class="mb-4 no-print"></mat-progress-bar>
      }

      <!-- Shift KPI Summary -->
      <div class="ims-kpi-grid no-print">
        <div class="ims-kpi-card">
          <div class="ims-kpi-icon green">
            <mat-icon>payments</mat-icon>
          </div>
          <div class="ims-kpi-body">
            <span class="ims-kpi-label">Today's Sales Total</span>
            <span class="ims-kpi-value">₹{{ todayTotal() | number:'1.2-2' }}</span>
          </div>
        </div>

        <div class="ims-kpi-card">
          <div class="ims-kpi-icon blue">
            <mat-icon>receipt_long</mat-icon>
          </div>
          <div class="ims-kpi-body">
            <span class="ims-kpi-label">Transactions Today</span>
            <span class="ims-kpi-value">{{ todayCount() }}</span>
          </div>
        </div>

        <div class="ims-kpi-card">
          <div class="ims-kpi-icon teal">
            <mat-icon>badge</mat-icon>
          </div>
          <div class="ims-kpi-body">
            <span class="ims-kpi-label">Active Cashier</span>
            <span class="ims-kpi-value sm">{{ currentUser()?.fullName }}</span>
          </div>
        </div>
      </div>

      <!-- Quick Navigation Modules -->
      <div class="ims-section-header no-print">
        <h2>Quick Actions</h2>
      </div>
      <div class="card-grid no-print">
        <div class="action-tile highlight" routerLink="/cashier/pos">
          <div class="action-icon teal"><mat-icon>point_of_sale</mat-icon></div>
          <div class="action-body">
            <h3>New Sale (POS)</h3>
            <p>Scan items, calculate totals &amp; complete checkout</p>
          </div>
          <mat-icon class="action-arrow">chevron_right</mat-icon>
        </div>

        <div class="action-tile" routerLink="/cashier/history">
          <div class="action-icon blue"><mat-icon>receipt_long</mat-icon></div>
          <div class="action-body">
            <h3>My Sales History</h3>
            <p>Review previous receipts and reprint orders</p>
          </div>
          <mat-icon class="action-arrow">chevron_right</mat-icon>
        </div>
      </div>

      <!-- Recent Sales Table -->
      <div class="ims-section-header no-print">
        <h2>Your Recent Sales</h2>
        <a routerLink="/cashier/history" class="ims-link">View All History &rarr;</a>
      </div>

      <mat-card class="ims-card ims-card-pad no-print">
        <div class="ims-table-wrap">
          <table class="ims-table">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Time</th>
                <th>Items Sold</th>
                <th class="text-right">Total Amount</th>
                <th class="text-center" style="width: 100px;">Receipt</th>
              </tr>
            </thead>
            <tbody>
              @if (recentSales().length === 0 && !loading()) {
                <tr>
                  <td colspan="5">
                    <div class="ims-empty">
                      <mat-icon>point_of_sale</mat-icon>
                      No recent sales records for today.
                    </div>
                  </td>
                </tr>
              }
              @for (sale of recentSales(); track sale.id) {
                <tr>
                  <td><code>{{ sale.receiptNumber }}</code></td>
                  <td>{{ sale.saleDate | date:'shortTime' }}</td>
                  <td>{{ sale.items.length || 0 }} item(s)</td>
                  <td class="text-right"><strong>₹{{ sale.totalAmount | number:'1.2-2' }}</strong></td>
                  <td class="text-center">
                    <button mat-icon-button color="primary" (click)="viewReceipt(sale)" title="View Receipt">
                      <mat-icon>receipt</mat-icon>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </mat-card>
    </div>

    <!-- RECEIPT MODAL -->
    @if (selectedSale()) {
      <div class="ims-modal-backdrop no-print" (click)="closeReceipt()">
        <div class="ims-modal sm receipt-modal" (click)="$event.stopPropagation()">
          <div class="dialog-actions-top no-print">
            <button mat-icon-button (click)="closeReceipt()">
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <!-- Printable Area -->
          <div class="printable-receipt receipt-paper">
            <div class="store-header">
              <h2>RETAIL STORE IMS</h2>
              <p>Official Sales Receipt</p>
              <div class="receipt-meta">
                <div><strong>Receipt #:</strong> {{ selectedSale()?.receiptNumber }}</div>
                <div><strong>Date:</strong> {{ selectedSale()?.saleDate | date:'medium' }}</div>
                <div><strong>Cashier:</strong> {{ selectedSale()?.cashierFullName }} ({{ selectedSale()?.cashierUsername }})</div>
              </div>
            </div>

            <table class="receipt-table">
              <thead>
                <tr>
                  <th>Item / SKU</th>
                  <th style="text-align: center;">Qty</th>
                  <th style="text-align: right;">Price</th>
                  <th style="text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                @for (item of selectedSale()?.items; track item.id) {
                  <tr>
                    <td>
                      <div><strong>{{ item.productName }}</strong></div>
                      <small><code>{{ item.productSku }}</code></small>
                    </td>
                    <td style="text-align: center;">{{ item.quantity }}</td>
                    <td style="text-align: right;">₹{{ item.unitPrice | number:'1.2-2' }}</td>
                    <td style="text-align: right;">₹{{ item.lineTotal | number:'1.2-2' }}</td>
                  </tr>
                }
              </tbody>
            </table>

            <div class="receipt-totals">
              <div class="receipt-total-row">
                <span>Items Count:</span>
                <strong>{{ selectedSale()?.items?.length ?? 0 }}</strong>
              </div>
              <div class="receipt-total-row grand">
                <span>Total Amount:</span>
                <strong>₹{{ selectedSale()?.totalAmount | number:'1.2-2' }}</strong>
              </div>
            </div>

            <div class="receipt-footer">
              <p>Thank you for shopping with us!</p>
              <small>Please retain this receipt for returns or exchanges.</small>
            </div>
          </div>

          <div class="ims-modal-footer no-print">
            <button mat-flat-button color="primary" (click)="printReceipt()">
              <mat-icon>print</mat-icon> Print Receipt
            </button>
            <button mat-raised-button color="accent" (click)="downloadPdf()">
              <mat-icon>picture_as_pdf</mat-icon> Download PDF
            </button>
            <button mat-stroked-button (click)="closeReceipt()">Close</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .pos-action-btn { height: 44px; padding: 0 1.25rem !important; }
    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1rem;
      margin-bottom: 1.75rem;
    }
    .action-tile {
      background: var(--ims-surface);
      border: 1px solid var(--ims-border);
      border-radius: var(--ims-radius-md);
      padding: 1.125rem 1.25rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      cursor: pointer;
      transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
    }
    .action-tile:hover {
      transform: translateY(-2px);
      box-shadow: var(--ims-shadow-md);
      border-color: var(--ims-primary-border);
    }
    .action-tile.highlight {
      border-left: 4px solid var(--ims-primary);
    }
    .action-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .action-icon.teal { background: var(--ims-primary-soft); color: var(--ims-primary); }
    .action-icon.blue { background: #eff6ff; color: #1d4ed8; }
    .action-body { flex: 1; }
    .action-body h3 { margin: 0 0 2px; font-size: 1rem; font-weight: 700; }
    .action-body p { margin: 0; font-size: 0.825rem; color: var(--ims-text-muted); }
    .action-arrow { color: #94a3b8; }
    .dialog-actions-top { display: flex; justify-content: flex-end; }
    .receipt-paper { font-family: var(--ims-font-mono); padding: 0.5rem 0.75rem; background: #fff; }
    .store-header { text-align: center; margin-bottom: 1rem; border-bottom: 1px dashed #94a3b8; padding-bottom: 0.75rem; }
    .store-header h2 { margin: 0; font-size: 1.2rem; }
    .store-header p { margin: 2px 0 8px; color: var(--ims-text-muted); font-size: 0.8rem; }
    .receipt-meta { font-size: 0.78rem; text-align: left; line-height: 1.5; }
    .receipt-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; margin: 1rem 0; }
    .receipt-table th { text-align: left; border-bottom: 1px solid #cbd5e1; padding: 4px; }
    .receipt-table td { padding: 6px 4px; border-bottom: 1px dashed #e2e8f0; }
    .receipt-totals { border-top: 1px solid #cbd5e1; padding-top: 8px; margin-top: 8px; }
    .receipt-total-row { display: flex; justify-content: space-between; font-size: 0.875rem; margin-bottom: 4px; }
    .receipt-total-row.grand { font-size: 1.15rem; margin-top: 6px; padding-top: 6px; border-top: 1px solid #0f172a; }
    .receipt-footer { text-align: center; margin-top: 1.25rem; border-top: 1px dashed #94a3b8; padding-top: 0.75rem; font-size: 0.78rem; color: var(--ims-text-muted); }
  `],
})
export class CashierDashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly posService = inject(PosService);
  private readonly datePipe = inject(DatePipe);
  private readonly decimalPipe = inject(DecimalPipe);

  readonly currentUser = this.authService.currentUser;
  readonly loading = signal(false);

  readonly todayTotal = signal(0);
  readonly todayCount = signal(0);
  readonly recentSales = signal<SaleResponse[]>([]);
  readonly selectedSale = signal<SaleResponse | null>(null);

  ngOnInit(): void {
    this.loadTodaySummary();
  }

  loadTodaySummary(): void {
    this.loading.set(true);
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const startDate = `${todayStr}T00:00:00Z`;
    const endDate = `${todayStr}T23:59:59Z`;

    this.posService.getMySales(startDate, endDate, 0, 50).subscribe({
      next: (res) => {
        const sales = res.content ?? [];
        this.recentSales.set(sales.slice(0, 5));
        this.todayCount.set(res.totalElements ?? sales.length);
        const total = sales.reduce((sum, s) => sum + s.totalAmount, 0);
        this.todayTotal.set(Math.round(total * 100) / 100);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  viewReceipt(sale: SaleResponse): void {
    this.selectedSale.set(sale);
  }

  printReceipt(): void {
    const sale = this.selectedSale();
    if (!sale) return;
    printSaleReceipt(sale, this.datePipe, this.decimalPipe);
  }

  downloadPdf(): void {
    this.printReceipt();
  }

  closeReceipt(): void {
    this.selectedSale.set(null);
  }
}
