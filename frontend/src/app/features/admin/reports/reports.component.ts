import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { AdminService } from '../../../core/services/admin.service';
import {
  SalesSummaryResponse,
  SaleResponse,
  TopProductResponse,
  InventoryReportResponse,
  StockReceiptResponse,
  StockAdjustmentResponse,
  StaffUser,
  Supplier,
} from '../../../core/models/admin.models';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatChipsModule,
    MatButtonToggleModule,
  ],
  template: `
    <div class="ims-page">
      <div class="ims-header">
        <div>
          <h1>Analytics &amp; Operational Reports</h1>
          <p>Comprehensive sales summaries, inventory health and stock movement logs.</p>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" class="mb-3"></mat-progress-bar>
      }

      <mat-card class="ims-card">
        <mat-tab-group animationDuration="0ms" (selectedTabChange)="onTabChange($event.index)">
          <!-- TAB 1: SALES TRANSACTIONS & SUMMARY -->
          <mat-tab label="Sales Summary & Receipts">
            <div class="tab-body">
              <!-- Summary KPI Cards -->
              <div class="ims-kpi-grid">
                <div class="ims-kpi-card">
                  <div class="ims-kpi-icon teal"><mat-icon>payments</mat-icon></div>
                  <div class="ims-kpi-body">
                    <span class="ims-kpi-label">Total Sales Volume</span>
                    <span class="ims-kpi-value">₹{{ (salesSummary()?.totalSalesAmount ?? 0) | number:'1.2-2' }}</span>
                  </div>
                </div>
                <div class="ims-kpi-card">
                  <div class="ims-kpi-icon blue"><mat-icon>receipt_long</mat-icon></div>
                  <div class="ims-kpi-body">
                    <span class="ims-kpi-label">Completed Transactions</span>
                    <span class="ims-kpi-value">{{ salesSummary()?.numberOfSales ?? 0 }}</span>
                  </div>
                </div>
                <div class="ims-kpi-card">
                  <div class="ims-kpi-icon purple"><mat-icon>shopping_bag</mat-icon></div>
                  <div class="ims-kpi-body">
                    <span class="ims-kpi-label">Total Units Sold</span>
                    <span class="ims-kpi-value">{{ salesSummary()?.totalItemsSold ?? 0 }}</span>
                  </div>
                </div>
                <div class="ims-kpi-card" [class.alert-active]="(salesSummary()?.lowStockProductsCount ?? 0) > 0">
                  <div class="ims-kpi-icon amber"><mat-icon>warning_amber</mat-icon></div>
                  <div class="ims-kpi-body">
                    <span class="ims-kpi-label">Low-Stock Products</span>
                    <span class="ims-kpi-value" [class.warn]="(salesSummary()?.lowStockProductsCount ?? 0) > 0">{{ salesSummary()?.lowStockProductsCount ?? 0 }}</span>
                  </div>
                </div>
              </div>

              <!-- Date, Cashier & Receipt Filters -->
              <div class="ims-toolbar">
                <div class="ims-filters">
                  <mat-form-field appearance="outline" density="compact">
                    <mat-label>Start Date</mat-label>
                    <input matInput type="date" [(ngModel)]="salesStartDate" />
                  </mat-form-field>

                  <mat-form-field appearance="outline" density="compact">
                    <mat-label>End Date</mat-label>
                    <input matInput type="date" [(ngModel)]="salesEndDate" />
                  </mat-form-field>

                  <mat-form-field appearance="outline" density="compact">
                    <mat-label>Cashier</mat-label>
                    <mat-select [(ngModel)]="selectedCashierId">
                      <mat-option [value]="null">All Cashiers</mat-option>
                      @for (c of cashiers(); track c.id) {
                        <mat-option [value]="c.id">{{ c.fullName }} ({{ c.username }})</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>

                  <mat-form-field appearance="outline" density="compact">
                    <mat-label>Receipt #</mat-label>
                    <input matInput [(ngModel)]="receiptNumberFilter" placeholder="e.g. SALE-..." (keyup.enter)="loadSalesData()" />
                  </mat-form-field>

                  <button mat-flat-button color="primary" (click)="loadSalesData()">
                    <mat-icon>filter_list</mat-icon> Filter Sales
                  </button>
                  <button mat-stroked-button (click)="resetSalesFilter()">Reset</button>
                </div>
              </div>

              <!-- Transactions Table -->
              <div class="ims-table-wrap">
                <table class="ims-table">
                  <thead>
                    <tr>
                      <th>Receipt #</th>
                      <th>Date</th>
                      <th>Cashier</th>
                      <th class="text-center">Items Count</th>
                      <th class="text-right">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    @if (sales().length === 0) {
                      <tr>
                        <td colspan="5">
                          <div class="ims-empty">
                            <mat-icon>receipt_long</mat-icon>
                            No sales records found for this period.
                          </div>
                        </td>
                      </tr>
                    }
                    @for (s of sales(); track s.id) {
                      <tr>
                        <td><code>{{ s.receiptNumber }}</code></td>
                        <td>{{ s.saleDate | date:'medium' }}</td>
                        <td>{{ s.cashierFullName }} ({{ s.cashierUsername }})</td>
                        <td class="text-center">{{ s.items.length }} item(s)</td>
                        <td class="text-right"><strong>₹{{ s.totalAmount | number:'1.2-2' }}</strong></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </mat-tab>

          <!-- TAB 2: TOP PRODUCTS -->
          <mat-tab label="Top Selling Products">
            <div class="tab-body">
              <div class="ims-table-wrap">
                <table class="ims-table">
                  <thead>
                    <tr>
                      <th style="width: 70px;">Rank</th>
                      <th>Product SKU</th>
                      <th>Product Name</th>
                      <th style="width: 240px;">Volume Share</th>
                      <th class="text-right">Units Sold</th>
                    </tr>
                  </thead>
                  <tbody>
                    @if (topProducts().length === 0) {
                      <tr>
                        <td colspan="5">
                          <div class="ims-empty">
                            <mat-icon>trending_up</mat-icon>
                            No sales data available.
                          </div>
                        </td>
                      </tr>
                    }
                    @for (item of topProducts(); track item.productId; let i = $index) {
                      <tr>
                        <td><span class="rank-badge" [class.top]="i < 3">{{ i + 1 }}</span></td>
                        <td><code>{{ item.productSku }}</code></td>
                        <td><strong>{{ item.productName }}</strong></td>
                        <td>
                          <div class="bar-track">
                            <div
                              class="bar-fill"
                              [style.width.%]="(topProducts()[0].totalQuantitySold || 1) > 0 ? (item.totalQuantitySold / (topProducts()[0].totalQuantitySold || 1)) * 100 : 0"
                            ></div>
                          </div>
                        </td>
                        <td class="text-right"><span class="ims-badge success">{{ item.totalQuantitySold }}</span></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </mat-tab>

          <!-- TAB 3: INVENTORY HEALTH -->
          <mat-tab label="Inventory Stock Report">
            <div class="tab-body">
              <div class="ims-table-wrap">
                <table class="ims-table">
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Product</th>
                      <th class="text-right">Unit Price</th>
                      <th class="text-right">Current Stock</th>
                      <th class="text-right">Reorder Level</th>
                      <th class="text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    @if (inventoryReport().length === 0) {
                      <tr>
                        <td colspan="6">
                          <div class="ims-empty">
                            <mat-icon>inventory_2</mat-icon>
                            No inventory data available.
                          </div>
                        </td>
                      </tr>
                    }
                    @for (item of inventoryReport(); track item.productId) {
                      <tr [class.alert-row]="item.isLowStock">
                        <td><code>{{ item.sku }}</code></td>
                        <td><strong>{{ item.name }}</strong></td>
                        <td class="text-right">₹{{ item.price | number:'1.2-2' }}</td>
                        <td class="text-right">
                          <span class="ims-badge" [class.danger]="item.isLowStock" [class.success]="!item.isLowStock">
                            {{ item.currentStock }}
                          </span>
                        </td>
                        <td class="text-right">{{ item.reorderLevel }}</td>
                        <td class="text-center">
                          @if (item.isLowStock) {
                            <span class="ims-badge danger">Low Stock Alert</span>
                          } @else {
                            <span class="ims-badge success">Adequate</span>
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </mat-tab>

          <!-- TAB 4: STOCK MOVEMENTS -->
          <mat-tab label="Stock Movements">
            <div class="tab-body">
              <div class="ims-toolbar">
                <mat-button-toggle-group [ngModel]="movementType" (ngModelChange)="onMovementTypeChange($event)">
                  <mat-button-toggle value="RECEIPTS">Incoming Receipts</mat-button-toggle>
                  <mat-button-toggle value="ADJUSTMENTS">Stock Adjustments</mat-button-toggle>
                </mat-button-toggle-group>

                @if (movementType === 'RECEIPTS') {
                  <mat-form-field appearance="outline" density="compact" style="min-width:220px;">
                    <mat-label>Filter by Supplier</mat-label>
                    <mat-select [(ngModel)]="selectedSupplierId" (selectionChange)="loadMovements()">
                      <mat-option [value]="null">All Suppliers</mat-option>
                      @for (sup of suppliers(); track sup.id) {
                        <mat-option [value]="sup.id">{{ sup.name }}</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                }
              </div>

              <!-- Receipts Table -->
              @if (movementType === 'RECEIPTS') {
                <div class="ims-table-wrap">
                  <table class="ims-table">
                    <thead>
                      <tr>
                        <th>Receipt Ref</th>
                        <th>Supplier</th>
                        <th>Received By</th>
                        <th>Date</th>
                        <th class="text-right">Total Qty</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      @if (receipts().length === 0) {
                        <tr>
                          <td colspan="6">
                            <div class="ims-empty">No stock receipts recorded.</div>
                          </td>
                        </tr>
                      }
                      @for (r of receipts(); track r.id) {
                        <tr>
                          <td><code>{{ r.receiptReference }}</code></td>
                          <td><strong>{{ r.supplierName }}</strong></td>
                          <td>{{ r.receivedByUsername }}</td>
                          <td>{{ r.receivedDate | date:'mediumDate' }}</td>
                          <td class="text-right"><span class="ims-badge info">{{ r.totalQuantityReceived }}</span></td>
                          <td>{{ r.notes ?? '—' }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }

              <!-- Adjustments Table -->
              @if (movementType === 'ADJUSTMENTS') {
                <div class="ims-table-wrap">
                  <table class="ims-table">
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Product</th>
                        <th>Adjusted By</th>
                        <th>Date</th>
                        <th class="text-right">Previous</th>
                        <th class="text-right">Change</th>
                        <th class="text-right">New Stock</th>
                        <th>Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      @if (adjustments().length === 0) {
                        <tr>
                          <td colspan="8">
                            <div class="ims-empty">No stock adjustments recorded.</div>
                          </td>
                        </tr>
                      }
                      @for (a of adjustments(); track a.id) {
                        <tr>
                          <td><code>{{ a.productSku }}</code></td>
                          <td><strong>{{ a.productName }}</strong></td>
                          <td>{{ a.performedByUsername }}</td>
                          <td>{{ a.adjustmentDate | date:'medium' }}</td>
                          <td class="text-right">{{ a.previousStock }}</td>
                          <td class="text-right">
                            <span class="ims-badge" [class.danger]="a.quantityChange < 0" [class.success]="a.quantityChange > 0">
                              {{ a.quantityChange > 0 ? '+' : '' }}{{ a.quantityChange }}
                            </span>
                          </td>
                          <td class="text-right"><strong>{{ a.newStock }}</strong></td>
                          <td>{{ a.reason }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </mat-tab>
        </mat-tab-group>
      </mat-card>
    </div>
  `,
  styles: [`
    .tab-body { padding: 1.5rem; }
    .rank-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: #f1f5f9;
      border: 1px solid var(--ims-border);
      font-weight: 700;
      font-size: 0.78rem;
      color: var(--ims-navy-700);
    }
    .rank-badge.top {
      background: var(--ims-primary-soft);
      border-color: var(--ims-primary-border);
      color: var(--ims-primary);
    }
    .bar-track {
      width: 100%;
      height: 8px;
      background: #f1f5f9;
      border-radius: 9999px;
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      background: var(--ims-primary);
      border-radius: 9999px;
      transition: width 0.3s ease;
    }
  `],
})
export class ReportsComponent implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly loading = signal(false);

  // Sales
  readonly salesSummary = signal<SalesSummaryResponse | null>(null);
  readonly sales = signal<SaleResponse[]>([]);
  readonly cashiers = signal<StaffUser[]>([]);
  salesStartDate = '';
  salesEndDate = '';
  selectedCashierId: number | null = null;
  receiptNumberFilter = '';

  // Top Products
  readonly topProducts = signal<TopProductResponse[]>([]);

  // Inventory
  readonly inventoryReport = signal<InventoryReportResponse[]>([]);

  // Movements
  movementType: 'RECEIPTS' | 'ADJUSTMENTS' = 'RECEIPTS';
  readonly receipts = signal<StockReceiptResponse[]>([]);
  readonly adjustments = signal<StockAdjustmentResponse[]>([]);
  readonly suppliers = signal<Supplier[]>([]);
  selectedSupplierId: number | null = null;

  ngOnInit(): void {
    this.loadSalesData();
    this.loadFilterOptions();
  }

  private loadFilterOptions(): void {
    this.adminService.getStaffUsers(0, 100).subscribe({
      next: (res) => {
        const users = res.content ?? [];
        this.cashiers.set(users.filter((u) => u.role === 'ROLE_CASHIER' || u.role === 'ROLE_ADMIN'));
      },
      error: () => {},
    });
    this.adminService.getSuppliers({ page: 0, size: 200 }).subscribe({
      next: (res) => this.suppliers.set(res.content ?? []),
      error: () => {},
    });
  }

  onTabChange(index: number): void {
    switch (index) {
      case 0: this.loadSalesData(); break;
      case 1: this.loadTopProducts(); break;
      case 2: this.loadInventory(); break;
      case 3: this.loadMovements(); break;
    }
  }

  loadSalesData(): void {
    this.loading.set(true);
    const start = this.salesStartDate.trim()
      ? new Date(this.salesStartDate.trim() + 'T00:00:00').toISOString()
      : undefined;
    const end = this.salesEndDate.trim()
      ? new Date(this.salesEndDate.trim() + 'T23:59:59').toISOString()
      : undefined;

    this.adminService.getSalesSummary(start, end).subscribe({
      next: (summary) => this.salesSummary.set(summary),
      error: () => {},
    });

    this.adminService
      .getSalesReport({
        startDate: start,
        endDate: end,
        cashierId: this.selectedCashierId ?? undefined,
        receiptNumber: this.receiptNumberFilter.trim() || undefined,
        page: 0,
        size: 50,
      })
      .subscribe({
        next: (res) => {
          this.sales.set(res.content ?? []);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  resetSalesFilter(): void {
    this.salesStartDate = '';
    this.salesEndDate = '';
    this.selectedCashierId = null;
    this.receiptNumberFilter = '';
    this.loadSalesData();
  }

  loadTopProducts(): void {
    this.loading.set(true);
    this.adminService.getTopProducts(0, 20).subscribe({
      next: (res) => {
        this.topProducts.set(res.content ?? []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  loadInventory(): void {
    this.loading.set(true);
    this.adminService.getInventoryReport(0, 100).subscribe({
      next: (res) => {
        this.inventoryReport.set(res.content ?? []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onMovementTypeChange(type: 'RECEIPTS' | 'ADJUSTMENTS'): void {
    this.movementType = type;
    this.loadMovements();
  }

  loadMovements(): void {
    this.loading.set(true);
    this.adminService
      .getStockMovements(this.movementType, {
        supplierId: this.movementType === 'RECEIPTS' ? (this.selectedSupplierId ?? undefined) : undefined,
        page: 0,
        size: 50,
      })
      .subscribe({
      next: (res) => {
        if (this.movementType === 'RECEIPTS') {
          this.receipts.set((res.content as StockReceiptResponse[]) ?? []);
        } else {
          this.adjustments.set((res.content as StockAdjustmentResponse[]) ?? []);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
