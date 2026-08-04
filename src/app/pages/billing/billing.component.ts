import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Component, OnInit, ViewChild } from '@angular/core';
import { BillsComponent } from './bills/bills.component';
import { SharedService } from '../../shared/services/shared.service';
import { PricingsService } from './pricing.service';
import { InvoiceRow } from '../../core/models/company-billing-info.model';
import { PaymentsComponent } from './payments/payments.component';
import { UsageLimitsComponent } from './usage-limits/usage-limits.component';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

type TopSection = 'bill' | 'payments' | 'usage-limits';

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, FormsModule, BillsComponent, PaymentsComponent, UsageLimitsComponent],
  templateUrl: './billing.component.html',
  styleUrl: './billing.component.scss',
  providers: [PricingsService]
})
export class BillingComponent implements OnInit {
  @ViewChild(BillsComponent) billsComponent!: BillsComponent;
  @ViewChild(UsageLimitsComponent) usageLimitsComponent!: UsageLimitsComponent;

  activeTopSection: TopSection = 'bill';
  tableData: InvoiceRow[] = [];
  availableCreditsData: any = null;
  availableCredit = 0;

  dailyUsageLimit = 0;
  monthlyUsageLimit = 0;
  currentDailyUsage = 0;
  currentMonthlyUsage = 0;

  constructor(private sharedService: SharedService, private http: PricingsService) {}

  ngOnInit(): void {
    this.getInvoiceList();
    this.getAvailableCredits();
    this.getAccountUsageLimits();
  }

  get duePayments(): InvoiceRow[] {
    return this.tableData.filter((invoice) => this.isDuePayment(invoice));
  }

  get overdueDays(): number {
    if (!this.duePayments.length) {
      return 0;
    }
   const oldestInvoice = this.duePayments.reduce((oldest, current) => {
      const oldestDate = this.getInvoiceDate(oldest);
      const currentDate = this.getInvoiceDate(current);
      if (!oldestDate) return current;
      if (!currentDate) return oldest;
      return currentDate > oldestDate ? current : oldest;
    });
    const invoiceDate = this.getInvoiceDate(oldestInvoice);
    if (!invoiceDate) {
      return 0;
    }

    const today = new Date();
    const differenceInTime = today.getTime() - invoiceDate.getTime();
    const differenceInDays = Math.floor(differenceInTime / (1000 * 3600 * 24));
    return Math.max(0, differenceInDays);
  }

  get totalOutstandingBalance(): number {
    return this.duePayments.reduce((sum, invoice) => sum + this.getAmount(invoice.total), 0);
  }

  switchTopSection(section: TopSection): void {
    this.activeTopSection = section;
  }

  reviewDueInvoices(): void {
    this.activeTopSection = 'payments';
    setTimeout(() => {
      const duePanel = document.getElementById('payments-due-panel');
      duePanel?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  }

  get selectedMonthLabel(): string {
    return this.billsComponent?.selectedMonthLabel || '';
  }

  get monthPickerOpen(): boolean {
    return this.billsComponent?.monthPickerOpen ?? false;
  }

  get monthPickerMonth(): number {
    return this.billsComponent?.monthPickerMonth ?? new Date().getMonth() +1;
  }

  set monthPickerMonth(value: number) {
    if (this.billsComponent) {
      this.billsComponent.monthPickerMonth = value;
    }
  }

  get monthPickerYear(): number {
    return this.billsComponent?.monthPickerYear ?? new Date().getFullYear();
  }

  set monthPickerYear(value: number) {
    if (this.billsComponent) {
      this.billsComponent.monthPickerYear = value;
    }
  }

  get monthOptions(): any[] {
    return this.billsComponent?.monthOptions ?? [];
  }

  get yearOptions(): any[] {
    return this.billsComponent?.yearOptions ?? [];
  }

  toggleMonthPicker(event: Event): void {
    this.billsComponent?.toggleMonthPicker(event as MouseEvent);
  }

  isMonthDisabled(month: number): boolean {
    return this.billsComponent?.isMonthDisabled(month) ?? false;
  }

  onMonthPickerMonthChange(month: number): void {
    this.billsComponent?.onMonthPickerMonthChange(String(month));
  }

  onMonthPickerYearChange(year: number): void {
    this.billsComponent?.onMonthPickerYearChange(String(year));
  }

  onCancelMonthPicker(event: Event): void {
    this.billsComponent?.onCancelMonthPicker(event as MouseEvent);
  }

  onApplyMonthPicker(event: Event): void {
    this.billsComponent?.onApplyMonthPicker(event as MouseEvent);
  }

  refreshBills(): void {
    this.billsComponent?.refreshBills();
  }

  refresh(): void {
    if (this.activeTopSection === 'bill') {
      this.billsComponent?.refreshBills();
      this.getAvailableCredits();
    } else if (this.activeTopSection === 'payments') {
      this.refreshPaymentsData();
    } else if (this.activeTopSection === 'usage-limits') {
      this.usageLimitsComponent?.refresh();
      this.getAccountUsageLimits();
    }
  }

  refreshPaymentsData(): void {
    this.getInvoiceList();
    this.getAvailableCredits();
  }
  formatMoney(amount: number | undefined | null, currencyFrom?: string): string {
    return this.sharedService.formatMoney(amount, currencyFrom);
  }

  private getInvoiceList(): void {
    const accountId = localStorage.getItem('accountId');
    if (accountId) {
      this.http.getInvoiceList(accountId, 100, 0).subscribe({
        next: (data: any) => {
          if (data.success) {
            const payload = data.data || {};
            this.tableData = [...payload.data];
          }
        },
        error: (error) => {
          console.error('Error fetching invoice data:', error);
        }
      });
    }
  }

  getAvailableCredits(): void {
    const accountId = localStorage.getItem('accountId');
    if (!accountId) {
      this.availableCreditsData = null;
      this.availableCredit = 0;
      return;
    }

    this.http.getAvailableCredits(accountId).subscribe({
      next: (response: any) => {
        this.availableCreditsData = response?.data || null;
        this.availableCredit = this.getAmount(
          response?.data?.credits?.availableCredit ?? response?.data?.total_available_credit
        );
      },
      error: (error) => {
        console.error('Error fetching available credit:', error);
        this.availableCreditsData = null;
        this.availableCredit = 0;
      }
    });
  }

  private isDuePayment(invoice: InvoiceRow): boolean {
    const status = (invoice.status || '').toLowerCase();
    return (status === 'draft' || status === 'unpaid') && this.getAmount(invoice.total || invoice.subtotal) > 0;
  }

  private getAmount(value: any): number {
    const amount = Number(value || 0);
    return Number.isFinite(amount) ? amount : 0;
  }

  private getInvoiceDate(row: InvoiceRow): Date | null {
    const value = row.created_at || row.period;
    if (!value) {
      return null;
    }
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  getAccountUsageLimits(): void {
    const accountId = localStorage.getItem('accountId');
    if (accountId) {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const date = now.getDate();

      const dailyStart = new Date(Date.UTC(year, month, date, 0, 0, 0, 0));
      const dailyEnd = new Date(Date.UTC(year, month, date, 23, 59, 59, 999));
      const dailyFrom = this.formatDateAsUtcTimestamp(dailyStart);
      const dailyTo = this.formatDateAsUtcTimestamp(dailyEnd);

      const monthlyStart = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
      const monthlyEnd = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999));
      const monthlyFrom = this.formatDateAsUtcTimestamp(monthlyStart);
      const monthlyTo = this.formatDateAsUtcTimestamp(monthlyEnd);

      forkJoin([
        this.http.getAccountUsageLimits(accountId).pipe(
          catchError((err) => {
            console.error('Error loading account limits:', err);
            return of({ success: false, data: null });
          })
        ),
        this.http.getCostByService(accountId, dailyFrom, dailyTo).pipe(
          catchError((err) => {
            console.error('Error loading daily cost:', err);
            return of({ data: { totalCost: 0 } });
          })
        ),
        this.http.getCostByService(accountId, monthlyFrom, monthlyTo).pipe(
          catchError((err) => {
            console.error('Error loading monthly cost:', err);
            return of({ data: { totalCost: 0 } });
          })
        )
      ]).subscribe({
        next: ([limitsRes, dailyCostRes, monthlyCostRes]: [any, any, any]) => {
          if (limitsRes && limitsRes.success && limitsRes.data) {
            this.dailyUsageLimit = limitsRes.data.dailyUsageLimit;
            this.monthlyUsageLimit = limitsRes.data.monthlyUsageLimit;
          }
          this.currentDailyUsage = dailyCostRes?.data?.totalCost ?? dailyCostRes?.totalCost ?? 0;
          this.currentMonthlyUsage = monthlyCostRes?.data?.totalCost ?? monthlyCostRes?.totalCost ?? 0;
        },
        error: (err) => console.error('Error in forkJoin subscription:', err)
      });
    }
  }

  private formatDateAsUtcTimestamp(date: Date): string {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    const hours = String(date.getUTCHours()).padStart(2, '0');
    const minutes = String(date.getUTCMinutes()).padStart(2, '0');
    const seconds = String(date.getUTCSeconds()).padStart(2, '0');
    const milliseconds = String(date.getUTCMilliseconds()).padStart(3, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${milliseconds}Z`;
  }

  switchToUsageLimits(): void {
    this.activeTopSection = 'usage-limits';
  }

  get usageLimitExceeded(): boolean {
    return this.monthlyUsageExceeded || this.dailyUsageExceeded;
  }

  get monthlyUsageExceeded(): boolean {
    return this.currentMonthlyUsage > this.monthlyUsageLimit;
  }

  get dailyUsageExceeded(): boolean {
    return this.currentDailyUsage > this.dailyUsageLimit;
  }
}
