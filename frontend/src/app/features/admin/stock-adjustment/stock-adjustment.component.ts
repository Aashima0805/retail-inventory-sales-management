import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDividerModule } from '@angular/material/divider';
import { InventoryService } from '../../../core/services/inventory.service';
import { AdminService } from '../../../core/services/admin.service';
import { Product, StockAdjustmentRequest, StockAdjustmentResponse } from '../../../core/models/admin.models';

@Component({
  selector: 'app-stock-adjustment',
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
          <h1>Stock Adjustment</h1>
          <p>Manually correct inventory levels due to damage, theft, audit discrepancies, or other reasons.</p>
        </div>
        <div class="ims-header-actions">
          <button mat-stroked-button routerLink="/inventory/stock">
            <mat-icon>inventory_2</mat-icon> View Stock Levels
          </button>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" class="mb-3"></mat-progress-bar>
      }

      <mat-card class="ims-card ims-card-pad mb-4">
        <div class="ims-section-header">
          <h2><mat-icon class="heading-icon">tune</mat-icon> New Stock Adjustment</h2>
        </div>

        @if (errorMessage()) {
          <div class="ims-banner error">
            <mat-icon>error_outline</mat-icon>
            <span>{{ errorMessage() }}</span>
          </div>
        }

        <form (ngSubmit)="submitAdjustment()">
          <div class="ims-form-row">
            <mat-form-field appearance="outline" class="flex-3">
              <mat-label>Product *</mat-label>
              <mat-select [(ngModel)]="selectedProductId" name="productId" required (selectionChange)="onProductChange()">
                <mat-option [value]="null">Select a product</mat-option>
                @for (p of products(); track p.id) {
                  <mat-option [value]="p.id">
                    {{ p.name }} ({{ p.sku }}) &mdash; Stock: {{ p.currentStock }}
                  </mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="flex-1">
              <mat-label>Adjustment Type *</mat-label>
              <mat-select [(ngModel)]="adjustmentType" name="adjustmentType" required>
                <mat-option value="add">Add Stock (+)</mat-option>
                <mat-option value="remove">Remove Stock (&minus;)</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="flex-1">
              <mat-label>Quantity *</mat-label>
              <input
                matInput
                type="number"
                [(ngModel)]="adjustmentQty"
                name="quantity"
                min="1"
                required
              />
            </mat-form-field>
          </div>

          <!-- Current Stock Preview -->
          @if (selectedProduct()) {
            <div class="stock-preview">
              <div class="preview-item">
                <span class="preview-label">Current Stock</span>
                <strong class="preview-val">{{ selectedProduct()!.currentStock }}</strong>
              </div>
              <mat-icon class="preview-arrow">arrow_forward</mat-icon>
              <div class="preview-item">
                <span class="preview-label">After Adjustment</span>
                <strong class="preview-val" [class.text-danger]="getNewStock() < 0" [class.text-success]="getNewStock() >= 0">
                  {{ getNewStock() }}
                </strong>
              </div>
              @if (getNewStock() < 0) {
                <span class="ims-badge danger">
                  <mat-icon style="font-size:14px;width:14px;height:14px;">warning</mat-icon>
                  Cannot go below 0
                </span>
              }
            </div>
          }

          <mat-form-field appearance="outline" class="full-width mt-2">
            <mat-label>Reason / Notes *</mat-label>
            <textarea
              matInput
              [(ngModel)]="reason"
              name="reason"
              rows="2"
              required
              maxlength="500"
              placeholder="e.g. Physical count discrepancy, damaged goods, theft, audit correction"
            ></textarea>
          </mat-form-field>

          <div class="ims-form-actions">
            <button type="button" mat-stroked-button routerLink="/admin/dashboard">Cancel</button>
            <button
              type="submit"
              mat-raised-button
              color="primary"
              [disabled]="submitting() || !isFormValid()"
            >
              <mat-icon>check_circle</mat-icon> Apply Adjustment
            </button>
          </div>
        </form>
      </mat-card>

      <!-- RECENT ADJUSTMENTS -->
      @if (recentAdjustments().length > 0) {
        <mat-card class="ims-card ims-card-pad">
          <div class="ims-section-header">
            <h2><mat-icon class="heading-icon">history</mat-icon> Recent Adjustments (This Session)</h2>
          </div>
          <div class="ims-table-wrap">
            <table class="ims-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th class="text-right">Change</th>
                  <th class="text-right">Before</th>
                  <th class="text-right">After</th>
                  <th>Reason</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                @for (adj of recentAdjustments(); track adj.id) {
                  <tr>
                    <td><strong>{{ adj.productName }}</strong></td>
                    <td><code>{{ adj.productSku }}</code></td>
                    <td class="text-right">
                      <span class="ims-badge" [class.success]="adj.quantityChange > 0" [class.danger]="adj.quantityChange < 0">
                        {{ adj.quantityChange > 0 ? '+' : '' }}{{ adj.quantityChange }}
                      </span>
                    </td>
                    <td class="text-right">{{ adj.previousStock }}</td>
                    <td class="text-right"><strong>{{ adj.newStock }}</strong></td>
                    <td class="reason-col">{{ adj.reason }}</td>
                    <td>{{ adj.performedByUsername }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </mat-card>
      }
    </div>

    <!-- SUCCESS MODAL -->
    @if (lastResult()) {
      <div class="ims-modal-backdrop">
        <div class="ims-modal sm text-center">
          <div class="success-icon-wrap">
            <mat-icon>check_circle</mat-icon>
          </div>
          <h2 class="modal-title">Adjustment Applied</h2>
          <p class="modal-sub">Stock level for <strong>{{ lastResult()!.productName }}</strong> has been updated.</p>

          <div class="result-grid">
            <div>
              <span class="result-label">SKU</span>
              <code>{{ lastResult()!.productSku }}</code>
            </div>
            <div>
              <span class="result-label">Change</span>
              <strong [class]="lastResult()!.quantityChange > 0 ? 'text-success' : 'text-danger'">
                {{ lastResult()!.quantityChange > 0 ? '+' : '' }}{{ lastResult()!.quantityChange }}
              </strong>
            </div>
            <div>
              <span class="result-label">Before</span>
              <strong>{{ lastResult()!.previousStock }}</strong>
            </div>
            <div>
              <span class="result-label">After</span>
              <strong>{{ lastResult()!.newStock }}</strong>
            </div>
          </div>

          <button mat-raised-button color="primary" (click)="closeModal()">
            <mat-icon>add</mat-icon> Make Another Adjustment
          </button>
        </div>
      </div>
    }
  `,
  styles: [`
    .heading-icon { color: var(--ims-primary); font-size: 20px; width: 20px; height: 20px; }
    .flex-1 { flex: 1 !important; min-width: 160px; }
    .flex-3 { flex: 3 !important; min-width: 260px; }
    .full-width { width: 100%; }
    .mt-2 { margin-top: 0.5rem; }
    .stock-preview {
      background: var(--ims-surface-muted);
      border: 1px solid var(--ims-border);
      border-radius: var(--ims-radius-md);
      padding: 0.875rem 1.25rem;
      margin: 0.5rem 0 1rem;
      display: flex;
      align-items: center;
      gap: 1.5rem;
      flex-wrap: wrap;
    }
    .preview-item { display: flex; flex-direction: column; }
    .preview-label { font-size: 0.72rem; text-transform: uppercase; font-weight: 600; color: var(--ims-text-muted); letter-spacing: 0.04em; }
    .preview-val { font-family: var(--ims-font-display); font-size: 1.25rem; font-weight: 700; color: var(--ims-navy-900); }
    .preview-arrow { color: #94a3b8; }
    .text-success { color: var(--ims-success) !important; }
    .text-danger { color: var(--ims-danger) !important; }
    .reason-col { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ims-text-secondary); }
    .success-icon-wrap {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: var(--ims-success-soft);
      color: var(--ims-success);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 0.75rem;
    }
    .success-icon-wrap mat-icon { font-size: 32px; width: 32px; height: 32px; }
    .modal-title { margin: 0 0 0.25rem; font-size: 1.3rem; }
    .modal-sub { margin: 0 0 1.25rem; font-size: 0.875rem; color: var(--ims-text-muted); }
    .result-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem 1rem;
      text-align: left;
      background: var(--ims-surface-muted);
      border: 1px solid var(--ims-border);
      border-radius: var(--ims-radius-md);
      padding: 1rem;
      margin-bottom: 1.5rem;
      font-size: 0.875rem;
    }
    .result-grid > div { display: flex; flex-direction: column; gap: 2px; }
    .result-label { font-size: 0.72rem; text-transform: uppercase; font-weight: 600; color: var(--ims-text-muted); }
  `],
})
export class StockAdjustmentComponent implements OnInit {
  private readonly inventoryService = inject(InventoryService);
  private readonly adminService = inject(AdminService);

  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  readonly products = signal<Product[]>([]);
  readonly selectedProduct = signal<Product | null>(null);
  readonly lastResult = signal<StockAdjustmentResponse | null>(null);
  readonly recentAdjustments = signal<StockAdjustmentResponse[]>([]);

  selectedProductId: number | null = null;
  adjustmentType: 'add' | 'remove' = 'add';
  adjustmentQty = 1;
  reason = '';

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    this.adminService.getProducts({ isActive: true, page: 0, size: 500 }).subscribe({
      next: (res) => {
        this.products.set(res.content ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.errorMessage.set('Failed to load products.');
      },
    });
  }

  onProductChange(): void {
    const p = this.products().find((x) => x.id === this.selectedProductId) ?? null;
    this.selectedProduct.set(p);
  }

  getNewStock(): number {
    const p = this.selectedProduct();
    if (!p) return 0;
    const delta = Number(this.adjustmentQty) || 0;
    return this.adjustmentType === 'add' ? p.currentStock + delta : p.currentStock - delta;
  }

  isFormValid(): boolean {
    return (
      !!this.selectedProductId &&
      !!this.adjustmentType &&
      Number(this.adjustmentQty) > 0 &&
      this.reason.trim().length > 2 &&
      this.getNewStock() >= 0
    );
  }

  submitAdjustment(): void {
    if (!this.isFormValid()) return;

    this.submitting.set(true);
    this.errorMessage.set('');

    const delta = Number(this.adjustmentQty);
    const quantityChange = this.adjustmentType === 'add' ? delta : -delta;

    const payload: StockAdjustmentRequest = {
      productId: this.selectedProductId!,
      quantityChange,
      reason: this.reason.trim(),
    };

    this.inventoryService.adjustStock(payload).subscribe({
      next: (result) => {
        this.submitting.set(false);
        this.lastResult.set(result);
        this.recentAdjustments.update((list) => [result, ...list]);
        // Update local product stock
        this.products.update((list) =>
          list.map((p) => (p.id === result.productId ? { ...p, currentStock: result.newStock } : p))
        );
        // Reset form
        this.selectedProductId = null;
        this.selectedProduct.set(null);
        this.adjustmentQty = 1;
        this.adjustmentType = 'add';
        this.reason = '';
      },
      error: (err) => {
        this.submitting.set(false);
        const msg =
          err?.error?.message ??
          err?.error?.detail ??
          'Failed to apply stock adjustment. Please try again.';
        this.errorMessage.set(msg);
      },
    });
  }

  closeModal(): void {
    this.lastResult.set(null);
  }
}
