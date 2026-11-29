import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDividerModule } from '@angular/material/divider';
import { InventoryService, StockReceiptRequest, StockReceiptItemRequest } from '../../../core/services/inventory.service';
import { Product, Supplier, StockReceiptResponse } from '../../../core/models/admin.models';

interface ReceiptDraftItem {
  productId: number | null;
  quantityReceived: number;
  unitCost: number;
}

@Component({
  selector: 'app-receive-stock',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatDividerModule,
  ],
  template: `
    <div class="ims-page-narrow">
      <div class="ims-header">
        <div>
          <h1>Receive Incoming Stock</h1>
          <p>Record shipment deliveries from suppliers and automatically update inventory balances.</p>
        </div>
        <div class="ims-header-actions">
          <button mat-stroked-button routerLink="/inventory/receipts">
            <mat-icon>history</mat-icon> Receipt History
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

      <!-- RECEIPT ENTRY FORM -->
      <mat-card class="ims-card ims-card-pad">
        <form (ngSubmit)="submitReceipt()">
          <!-- Supplier Selection & General Details -->
          <div class="ims-form-row">
            <mat-form-field appearance="outline" class="flex-2">
              <mat-label>Supplier *</mat-label>
              <mat-select [(ngModel)]="selectedSupplierId" name="supplierId" required>
                <mat-option [value]="null">Select a supplier</mat-option>
                @for (s of suppliers(); track s.id) {
                  <mat-option [value]="s.id">
                    {{ s.name }}
                    @if (s.contactPerson) {
                      ({{ s.contactPerson }})
                    }
                  </mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="flex-1">
              <mat-label>Received Date *</mat-label>
              <input matInput type="date" [(ngModel)]="receivedDate" name="receivedDate" required />
            </mat-form-field>

            <mat-form-field appearance="outline" class="flex-3">
              <mat-label>Delivery / Invoice Notes (Optional)</mat-label>
              <input
                matInput
                [(ngModel)]="notes"
                name="notes"
                placeholder="e.g. PO-8492, Delivered by carrier ABC"
                maxlength="255"
              />
            </mat-form-field>
          </div>

          <mat-divider class="my-3"></mat-divider>

          <!-- Items Table Section -->
          <div class="items-section-header">
            <h3>Shipment Items</h3>
            <button type="button" mat-stroked-button color="primary" (click)="addItem()">
              <mat-icon>add</mat-icon> Add Another Product
            </button>
          </div>

          <div class="ims-table-wrap mb-3">
            <table class="ims-table items-table">
              <thead>
                <tr>
                  <th style="width: 40%;">Product *</th>
                  <th class="text-right" style="width: 20%;">Quantity Received *</th>
                  <th class="text-right" style="width: 20%;">Unit Cost (₹) *</th>
                  <th class="text-right" style="width: 15%;">Line Total</th>
                  <th class="text-center" style="width: 5%;"></th>
                </tr>
              </thead>
              <tbody>
                @for (item of items; track $index) {
                  <tr>
                    <td>
                      <mat-form-field appearance="outline" density="compact" class="w-100">
                        <mat-select [(ngModel)]="item.productId" [name]="'prod_' + $index" required>
                          <mat-option [value]="null">Select product</mat-option>
                          @for (p of products(); track p.id) {
                            <mat-option [value]="p.id">
                              {{ p.name }} ({{ p.sku }}) &mdash; Current: {{ p.currentStock }}
                            </mat-option>
                          }
                        </mat-select>
                      </mat-form-field>
                    </td>
                    <td>
                      <mat-form-field appearance="outline" density="compact" class="w-100 text-right-input">
                        <input
                          matInput
                          type="number"
                          [(ngModel)]="item.quantityReceived"
                          [name]="'qty_' + $index"
                          min="1"
                          required
                        />
                      </mat-form-field>
                    </td>
                    <td>
                      <mat-form-field appearance="outline" density="compact" class="w-100 text-right-input">
                        <input
                          matInput
                          type="number"
                          step="0.01"
                          [(ngModel)]="item.unitCost"
                          [name]="'cost_' + $index"
                          min="0.01"
                          required
                        />
                      </mat-form-field>
                    </td>
                    <td class="text-right">
                      <strong>₹{{ (item.quantityReceived * item.unitCost) | number:'1.2-2' }}</strong>
                    </td>
                    <td class="text-center">
                      <button
                        type="button"
                        mat-icon-button
                        color="warn"
                        (click)="removeItem($index)"
                        [disabled]="items.length <= 1"
                        title="Remove item"
                      >
                        <mat-icon>delete_outline</mat-icon>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Total Summary & Submit -->
          <div class="summary-and-actions">
            <div class="totals-box">
              <div class="totals-row">
                <span>Total Items</span>
                <strong>{{ items.length }}</strong>
              </div>
              <div class="totals-row">
                <span>Total Quantity</span>
                <strong>{{ calculateTotalQuantity() }}</strong>
              </div>
              <div class="totals-row total-amount">
                <span>Total Value</span>
                <strong>₹{{ calculateTotalCost() | number:'1.2-2' }}</strong>
              </div>
            </div>

            <div class="actions-row">
              <button type="button" mat-stroked-button routerLink="/inventory/dashboard">Cancel</button>
              <button
                type="submit"
                mat-raised-button
                color="primary"
                [disabled]="submitting() || !isFormValid()"
                class="submit-btn"
              >
                <mat-icon>check_circle</mat-icon> Confirm &amp; Receive Stock
              </button>
            </div>
          </div>
        </form>
      </mat-card>

      <!-- RECEIPT CONFIRMATION MODAL -->
      @if (confirmedReceipt(); as receipt) {
        <div class="ims-modal-backdrop">
          <div class="ims-modal lg">
            <div class="ims-modal-header">
              <div class="dialog-header">
                <div class="ims-kpi-icon green"><mat-icon>check_circle</mat-icon></div>
                <div>
                  <h2>Stock Receipt Confirmed</h2>
                  <p>Shipment successfully recorded and product stock levels updated.</p>
                </div>
              </div>
            </div>

            <div class="receipt-highlight">
              <span class="ref-label">Generated Receipt Number</span>
              <span class="ref-number">{{ receipt.receiptReference }}</span>
            </div>

            <div class="detail-grid">
              <div>
                <span class="detail-label">Supplier</span>
                <strong>{{ receipt.supplierName }}</strong>
              </div>
              <div>
                <span class="detail-label">Received Date</span>
                <strong>{{ receipt.receivedDate | date:'medium' }}</strong>
              </div>
              <div>
                <span class="detail-label">Received By</span>
                <strong>{{ receipt.receivedByUsername }}</strong>
              </div>
              <div>
                <span class="detail-label">Total Quantity</span>
                <strong>{{ receipt.totalQuantityReceived }} units</strong>
              </div>
              @if (receipt.notes) {
                <div class="grid-span-2">
                  <span class="detail-label">Notes</span>
                  <span>{{ receipt.notes }}</span>
                </div>
              }
            </div>

            <h4 class="sub-heading">Received Line Items</h4>
            <div class="ims-table-wrap">
              <table class="ims-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th class="text-right">Quantity</th>
                    <th class="text-right">Unit Cost</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of receipt.items; track item.id) {
                    <tr>
                      <td><strong>{{ item.productName }}</strong></td>
                      <td><code>{{ item.productSku }}</code></td>
                      <td class="text-right"><strong>+{{ item.quantityReceived }}</strong></td>
                      <td class="text-right">₹{{ item.unitCost | number:'1.2-2' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="ims-modal-footer">
              <button mat-stroked-button (click)="closeConfirmationAndReset()">
                <mat-icon>add_box</mat-icon> Receive Another Delivery
              </button>
              <button mat-raised-button color="primary" routerLink="/inventory/receipts">
                <mat-icon>receipt_long</mat-icon> View Receipt History
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .flex-1 { flex: 1 !important; min-width: 170px; }
    .flex-2 { flex: 2 !important; min-width: 240px; }
    .flex-3 { flex: 3 !important; min-width: 260px; }
    .my-3 { margin: 1rem 0; }
    .w-100 { width: 100%; }
    .text-right-input input { text-align: right; }
    .items-section-header { display: flex; justify-content: space-between; align-items: center; margin: 0.75rem 0; }
    .items-section-header h3 { margin: 0; font-size: 1.05rem; font-weight: 700; }
    .items-table td { padding: 8px 10px; }
    .summary-and-actions {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 1.5rem;
      margin-top: 1.25rem;
      padding-top: 1rem;
      border-top: 1px solid var(--ims-border);
    }
    .totals-box {
      background: var(--ims-surface-muted);
      border: 1px solid var(--ims-border);
      padding: 1rem 1.25rem;
      border-radius: var(--ims-radius-md);
      min-width: 250px;
    }
    .totals-row { display: flex; justify-content: space-between; gap: 1.5rem; margin-bottom: 5px; font-size: 0.875rem; color: var(--ims-text-secondary); }
    .total-amount { font-size: 1.05rem; font-weight: 700; color: var(--ims-primary); border-top: 1px dashed var(--ims-border-strong); padding-top: 8px; margin-top: 8px; margin-bottom: 0; }
    .actions-row { display: flex; gap: 0.75rem; align-items: center; }
    .submit-btn { height: 44px; padding: 0 1.25rem !important; }
    .dialog-header { display: flex; align-items: center; gap: 0.875rem; }
    .receipt-highlight {
      background: var(--ims-primary-soft);
      border: 1px solid var(--ims-primary-border);
      border-radius: var(--ims-radius-md);
      padding: 1rem;
      text-align: center;
      margin-bottom: 1.25rem;
    }
    .ref-label { display: block; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ims-primary); font-weight: 700; margin-bottom: 4px; }
    .ref-number { font-size: 1.35rem; font-weight: 700; color: var(--ims-navy-900); font-family: var(--ims-font-mono); }
    .detail-grid {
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
    .detail-grid > div { display: flex; flex-direction: column; gap: 2px; }
    .grid-span-2 { grid-column: span 2; }
    .detail-label { font-size: 0.72rem; text-transform: uppercase; font-weight: 600; color: var(--ims-text-muted); }
    .sub-heading { margin: 0 0 0.5rem; font-size: 0.95rem; font-weight: 700; }
  `],
})
export class ReceiveStockComponent implements OnInit {
  private readonly inventoryService = inject(InventoryService);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  readonly suppliers = signal<Supplier[]>([]);
  readonly products = signal<Product[]>([]);
  readonly confirmedReceipt = signal<StockReceiptResponse | null>(null);

  selectedSupplierId: number | null = null;
  receivedDate: string = new Date().toISOString().split('T')[0];
  notes = '';
  items: ReceiptDraftItem[] = [
    { productId: null, quantityReceived: 1, unitCost: 10.0 },
  ];

  ngOnInit(): void {
    this.loadSuppliers();
    this.loadProducts();

    // Check optional query param
    this.route.queryParams.subscribe((params) => {
      if (params['productId']) {
        const pId = Number(params['productId']);
        if (pId && !isNaN(pId)) {
          this.items[0].productId = pId;
        }
      }
    });
  }

  loadSuppliers(): void {
    this.inventoryService.getActiveSuppliers().subscribe({
      next: (res) => this.suppliers.set(res.content ?? []),
      error: () => this.errorMessage.set('Failed to load active suppliers.'),
    });
  }

  loadProducts(): void {
    this.inventoryService.getActiveProducts().subscribe({
      next: (res) => this.products.set(res.content ?? []),
      error: () => this.errorMessage.set('Failed to load products list.'),
    });
  }

  addItem(): void {
    this.items.push({ productId: null, quantityReceived: 1, unitCost: 10.0 });
  }

  removeItem(index: number): void {
    if (this.items.length > 1) {
      this.items.splice(index, 1);
    }
  }

  calculateTotalQuantity(): number {
    return this.items.reduce((sum, item) => sum + (Number(item.quantityReceived) || 0), 0);
  }

  calculateTotalCost(): number {
    return this.items.reduce(
      (sum, item) => sum + (Number(item.quantityReceived) || 0) * (Number(item.unitCost) || 0),
      0
    );
  }

  isFormValid(): boolean {
    if (!this.selectedSupplierId) return false;
    if (this.items.length === 0) return false;
    return this.items.every(
      (i) => i.productId !== null && i.quantityReceived > 0 && i.unitCost > 0
    );
  }

  submitReceipt(): void {
    if (!this.isFormValid()) return;

    this.submitting.set(true);
    this.errorMessage.set('');

    const payload: StockReceiptRequest = {
      supplierId: this.selectedSupplierId!,
      receivedDate: this.receivedDate ? new Date(this.receivedDate + 'T00:00:00').toISOString() : undefined,
      notes: this.notes.trim() || undefined,
      items: this.items.map((i) => ({
        productId: i.productId!,
        quantityReceived: Number(i.quantityReceived),
        unitCost: Number(i.unitCost),
      })),
    };

    this.inventoryService.recordIncomingStock(payload).subscribe({
      next: (response) => {
        this.submitting.set(false);
        this.confirmedReceipt.set(response);
      },
      error: (err) => {
        this.submitting.set(false);
        const msg =
          err?.error?.message ??
          err?.error?.detail ??
          'Failed to record stock receipt. Please verify input.';
        this.errorMessage.set(msg);
      },
    });
  }

  closeConfirmationAndReset(): void {
    this.confirmedReceipt.set(null);
    this.selectedSupplierId = null;
    this.notes = '';
    this.items = [{ productId: null, quantityReceived: 1, unitCost: 10.0 }];
    this.errorMessage.set('');
  }
}
