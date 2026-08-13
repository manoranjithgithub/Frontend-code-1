import { Component, ElementRef, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, ValidatorFn, AbstractControl, ValidationErrors } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { PricingsService } from '../pricing.service';
import { SharedService } from '../../../shared/services/shared.service';
import { ToastrService } from 'ngx-toastr';
import {
  Chart,
  LineElement,
  LineController,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
  Title,
  TimeScale,
  Filler
} from 'chart.js';

Chart.register(
  LineElement,
  LineController,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
  Title,
  TimeScale,
  Filler
);

interface Recipient {
  id: string;
  email: string;
}

@Component({
  selector: 'app-usage-limits',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './usage-limits.component.html',
  styleUrl: './usage-limits.component.scss'
})
export class UsageLimitsComponent implements OnInit {
  @Output() limitsSaved = new EventEmitter<void>();
  @ViewChild('forecastChartCanvas') forecastChartCanvas!: ElementRef<HTMLCanvasElement>;

  limitsForm!: FormGroup;
  recipientForm!: FormGroup;

  currentDailyUsage = 0;
  currentMonthlyUsage = 0;
  projectedMonthlySpend = 0;
  rawForecastData: any = null;
  forecastChart!: Chart<any>;

  recipients: Recipient[] = [];
  editingRecipient: Recipient | null = null;

  loading = false;
  savingLimits = false;
  addingRecipient = false;
  savingRecipient = false;
  isBusiness = false;

  isEditingDaily = false;
  isEditingMonthly = false;
  dailyLimitLoaded = 0;
  monthlyLimitLoaded = 0;
  hasExistingLimits = false;
  rawLimitsData: any = null;

  constructor(
    private fb: FormBuilder,
    private http: PricingsService,
    private sharedService: SharedService,
    private toastr: ToastrService
  ) {
    this.initForms();
  }

  ngOnInit(): void {
    this.sharedService.user$.subscribe((user: any) => {
      this.isBusiness = user?.owner !== 'nimbuz';
    });
    this.loadData();
  }

  private initForms(): void {
    this.limitsForm = this.fb.group({
      dailyLimit: [{ value: 0, disabled: true }, [Validators.required, Validators.min(0)]],
      monthlyLimit: [{ value: 0, disabled: true }, [Validators.required, Validators.min(0)]]
    });

    this.recipientForm = this.fb.group({
      newEmail: ['', [Validators.required, Validators.email, this.duplicateEmailValidator()]]
    });
  }

  private getDailyDateRange(): { from: string; to: string } {
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).toISOString();
    const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString();
    return { from, to };
  }

  private getMonthlyDateRange(): { from: string; to: string } {
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).toISOString();
    const to = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).toISOString();
    return { from, to };
  }

  loadData(): void {
    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    const dailyRange = this.getDailyDateRange();
    const monthlyRange = this.getMonthlyDateRange();

    this.loading = true;
    forkJoin([
      this.http.getAccountUsageLimits(accountId).pipe(catchError(() => of(null))),
      this.http.getCostByService(accountId, dailyRange.from, dailyRange.to).pipe(catchError(() => of(null))),
      this.http.getCostByService(accountId, monthlyRange.from, monthlyRange.to).pipe(catchError(() => of(null))),
      this.http.getNotificationRecipients(accountId).pipe(catchError(() => of(null))),
      this.http.getAccountForecast(accountId).pipe(catchError(() => of(null)))
    ]).subscribe({
      next: ([limitsRes, dailyCostRes, monthlyCostRes, recipientsRes, forecastRes]: [any, any, any, any, any]) => {
        const limitsData = limitsRes?.data ?? limitsRes;
        this.rawLimitsData = limitsData;
        if (limitsData && typeof limitsData === 'object' && (
          limitsData.dailyUsageCostLimit !== undefined ||
          limitsData.daily_usage_cost_limit !== undefined ||
          limitsData.monthlyUsageCostLimit !== undefined ||
          limitsData.monthly_usage_cost_limit !== undefined ||
          limitsData.dailyUsageLimit !== undefined ||
          limitsData.daily_limit !== undefined ||
          limitsData.monthlyUsageLimit !== undefined ||
          limitsData.monthly_limit !== undefined
        )) {
          this.hasExistingLimits = true;
          this.dailyLimitLoaded = Number(limitsData.dailyUsageCostLimit ?? limitsData.daily_usage_cost_limit ?? limitsData.dailyUsageLimit ?? limitsData.daily_limit ?? 0) || 0;
          this.monthlyLimitLoaded = Number(limitsData.monthlyUsageCostLimit ?? limitsData.monthly_usage_cost_limit ?? limitsData.monthlyUsageLimit ?? limitsData.monthly_limit ?? 0) || 0;
        } else {
          this.hasExistingLimits = false;
          this.dailyLimitLoaded = 0;
          this.monthlyLimitLoaded = 0;
        }

        this.limitsForm.patchValue({
          dailyLimit: this.dailyLimitLoaded,
          monthlyLimit: this.monthlyLimitLoaded
        });

        const dailyCost = dailyCostRes?.data?.totalCost ?? dailyCostRes?.data?.total_cost ?? dailyCostRes?.totalCost ?? 0;
        const monthlyCost = monthlyCostRes?.data?.totalCost ?? monthlyCostRes?.data?.total_cost ?? monthlyCostRes?.totalCost ?? 0;
        this.currentDailyUsage = Number(dailyCost) || 0;
        this.currentMonthlyUsage = Number(monthlyCost) || 0;

        const recData = recipientsRes?.data ?? recipientsRes;
        if (Array.isArray(recData)) {
          this.recipients = recData;
          this.updateRecipientFormValidators();
        }

        this.rawForecastData = forecastRes?.data ?? forecastRes;
        const estCostSum = forecastRes?.data?.projection_mtd_rich?.reduce(
          (acc: number, item: any) => acc + (Number(item.projected_total?.blended) || 0), 0
        ) ?? Number(forecastRes?.data?.projectedMonthlySpend ?? forecastRes?.projectedMonthlySpend ?? 0);

        if (estCostSum && estCostSum > 0) {
          this.projectedMonthlySpend = estCostSum;
        } else {
          const now = new Date();
          const currentDay = now.getDate();
          const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
          const dailyAvg = currentDay > 0 ? this.currentMonthlyUsage / currentDay : this.currentDailyUsage;
          this.projectedMonthlySpend = Math.round(dailyAvg * totalDays * 100) / 100;
        }

        this.loading = false;
        setTimeout(() => this.renderForecastChart(), 100);
      },
      error: (err) => {
        console.error('Error loading usage limits data:', err);
        this.toastr.error('Failed to load usage limits data');
        this.loading = false;
      }
    });
  }

  onSaveLimits(): void {
    if (this.limitsForm.invalid) return;

    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    this.savingLimits = true;
    const { dailyLimit, monthlyLimit } = this.limitsForm.getRawValue();

    const apiCall = this.hasExistingLimits
      ? this.http.updateAccountUsageLimits(accountId, dailyLimit, monthlyLimit, this.rawLimitsData)
      : this.http.createAccountUsageLimits(accountId, dailyLimit, monthlyLimit, this.rawLimitsData);

    apiCall.subscribe({
      next: (res: any) => {
        if (res?.success || res?.status || res) {
          this.toastr.success('Account budget limits updated successfully');
          this.hasExistingLimits = true;
          this.dailyLimitLoaded = dailyLimit;
          this.monthlyLimitLoaded = monthlyLimit;
          this.isEditingDaily = false;
          this.isEditingMonthly = false;
          this.limitsForm.get('dailyLimit')?.disable();
          this.limitsForm.get('monthlyLimit')?.disable();
          this.limitsSaved.emit();
        }
        this.savingLimits = false;
      },
      error: (err: any) => {
        console.error('Error updating usage limits:', err);
        this.toastr.error(err.message || 'Failed to update usage limits');
        this.savingLimits = false;
      }
    });
  }

  enableEdit(field: 'daily' | 'monthly'): void {
    if (field === 'daily') {
      this.isEditingDaily = true;
      this.limitsForm.get('dailyLimit')?.enable();
      setTimeout(() => {
        const element = document.getElementById('dailyLimit');
        if (element) {
          element.focus();
        }
      }, 50);
    } else {
      this.isEditingMonthly = true;
      this.limitsForm.get('monthlyLimit')?.enable();
      setTimeout(() => {
        const element = document.getElementById('monthlyLimit');
        if (element) {
          element.focus();
        }
      }, 50);
    }
  }

  cancelEdit(field: 'daily' | 'monthly'): void {
    if (field === 'daily') {
      this.isEditingDaily = false;
      this.limitsForm.get('dailyLimit')?.setValue(this.dailyLimitLoaded);
      this.limitsForm.get('dailyLimit')?.disable();
    } else {
      this.isEditingMonthly = false;
      this.limitsForm.get('monthlyLimit')?.setValue(this.monthlyLimitLoaded);
      this.limitsForm.get('monthlyLimit')?.disable();
    }
  }

  onStartEdit(recipient: Recipient): void {
    this.editingRecipient = recipient;
    this.recipientForm.patchValue({
      newEmail: recipient.email
    });
    this.updateRecipientFormValidators();
  }

  onCancelEdit(): void {
    this.editingRecipient = null;
    this.recipientForm.reset();
    this.updateRecipientFormValidators();
  }

  fetchRecipients(accountId: string): void {
    this.http.getNotificationRecipients(accountId).subscribe({
      next: (res: any) => {
        const recData = res?.data ?? res;
        if (Array.isArray(recData)) {
          this.recipients = recData;
        } else if (recData?.data && Array.isArray(recData.data)) {
          this.recipients = recData.data;
        }
        this.updateRecipientFormValidators();
      },
      error: (err) => {
        console.error('Error fetching notification recipients:', err);
      }
    });
  }

  onSaveRecipient(): void {
    if (this.recipientForm.invalid) return;

    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    const email = this.recipientForm.value.newEmail.trim();

    if (this.editingRecipient) {
      this.savingRecipient = true;
      const recipientId = this.editingRecipient.id || (this.editingRecipient as any)._id || email;
      this.http.updateNotificationRecipient(recipientId, email).subscribe({
        next: (res: any) => {
          if (res?.success || res?.status || res) {
            this.toastr.success('Recipient updated successfully');
            this.editingRecipient = null;
            this.recipientForm.reset();
            this.fetchRecipients(accountId);
          }
          this.savingRecipient = false;
        },
        error: (err: any) => {
          console.error('Error updating recipient:', err);
          this.toastr.error(err.message || 'Failed to update recipient');
          this.savingRecipient = false;
        }
      });
    } else {
      this.addingRecipient = true;
      this.http.addNotificationRecipient(accountId, email).subscribe({
        next: (res: any) => {
          if (res?.success || res?.status || res) {
            this.toastr.success('Recipient added successfully');
            this.recipientForm.reset();
            this.fetchRecipients(accountId);
          }
          this.addingRecipient = false;
        },
        error: (err: any) => {
          console.error('Error adding recipient:', err);
          this.toastr.error(err.message || 'Failed to add recipient');
          this.addingRecipient = false;
        }
      });
    }
  }

  onDeleteRecipient(target: string | Recipient): void {
    const accountId = localStorage.getItem('accountId') || '';
    if (!accountId) return;

    let targetId = '';
    let targetEmail = '';

    if (typeof target === 'string') {
      targetEmail = target;
      const found = this.recipients.find((r) => r.email.toLowerCase() === target.toLowerCase() || r.id === target);
      targetId = found?.id || (found as any)?._id || target;
    } else {
      targetId = target.id || (target as any)._id || target.email;
      targetEmail = target.email;
    }

    this.http.deleteNotificationRecipient(targetId).subscribe({
      next: (res: any) => {
        if (res?.success || res?.status || res) {
          if (this.editingRecipient && (this.editingRecipient.id === targetId || this.editingRecipient.email.toLowerCase() === targetEmail.toLowerCase())) {
            this.onCancelEdit();
          }
          this.toastr.success('Recipient removed successfully');
          this.fetchRecipients(accountId);
        }
      },
      error: (err: any) => {
        console.error('Error deleting recipient:', err);
        this.toastr.error(err.message || 'Failed to remove recipient');
      }
    });
  }

  duplicateEmailValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const isDuplicate = this.recipients.some(
        (r) =>
          r.email.toLowerCase() === control.value.toLowerCase() &&
          (!this.editingRecipient || r.id !== this.editingRecipient.id)
      );
      return isDuplicate ? { duplicate: true } : null;
    };
  }

  updateRecipientFormValidators(): void {
    this.recipientForm.get('newEmail')?.setValidators([
      Validators.required,
      Validators.email,
      this.duplicateEmailValidator()
    ]);
    this.recipientForm.get('newEmail')?.updateValueAndValidity();
  }

  get dailyProgressPercent(): number {
    const limit = this.limitsForm.get('dailyLimit')?.value || 0;
    if (limit <= 0) return 0;
    return Math.min(100, (this.currentDailyUsage / limit) * 100);
  }

  get isDailyExceeded(): boolean {
    const limit = this.limitsForm.get('dailyLimit')?.value || 0;
    return limit > 0 && this.currentDailyUsage > limit;
  }

  get monthlyProgressPercent(): number {
    const limit = this.limitsForm.get('monthlyLimit')?.value || 0;
    if (limit <= 0) return 0;
    return Math.min(100, (this.currentMonthlyUsage / limit) * 100);
  }

  get isMonthlyExceeded(): boolean {
    const limit = this.limitsForm.get('monthlyLimit')?.value || 0;
    return limit > 0 && this.currentMonthlyUsage > limit;
  }

  formatMoney(amount: number): string {
    return this.sharedService.formatMoney(amount);
  }

  refresh(): void {
    this.loadData();
  }

  get monthlyBudget(): number {
    return Number(this.limitsForm.get('monthlyLimit')?.value) || 0;
  }

  get remainingBudget(): number {
    if (this.monthlyBudget <= 0) return 0;
    return Math.max(0, this.monthlyBudget - this.projectedMonthlySpend);
  }

  get expectedUsagePercent(): number {
    if (this.monthlyBudget <= 0) return 0;
    return Math.round((this.projectedMonthlySpend / this.monthlyBudget) * 100);
  }

  get forecastStatus(): 'Within Budget' | 'At Risk' | 'Over Budget' | 'Unconfigured' {
    if (this.monthlyBudget <= 0) return 'Unconfigured';
    if (this.projectedMonthlySpend > this.monthlyBudget) return 'Over Budget';
    if (this.projectedMonthlySpend > this.monthlyBudget * 0.9) return 'At Risk';
    return 'Within Budget';
  }

  get forecastStatusClass(): string {
    switch (this.forecastStatus) {
      case 'Over Budget': return 'status-over';
      case 'At Risk': return 'status-risk';
      case 'Within Budget': return 'status-within';
      default: return 'status-unconfigured';
    }
  }

  get forecastStatusIcon(): string {
    switch (this.forecastStatus) {
      case 'Over Budget': return 'bi bi-exclamation-triangle-fill';
      case 'At Risk': return 'bi bi-exclamation-circle-fill';
      case 'Within Budget': return 'bi bi-check-circle-fill';
      default: return 'bi bi-info-circle-fill';
    }
  }

  renderForecastChart(): void {
    if (!this.forecastChartCanvas || !this.forecastChartCanvas.nativeElement) return;

    if (this.forecastChart) {
      this.forecastChart.destroy();
    }

    const now = new Date();
    const currentDay = now.getDate();
    const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const labels: string[] = [];
    const actualData: (number | null)[] = [];
    const forecastData: (number | null)[] = [];
    const budgetData: (number | null)[] = [];

    const dailyAvg = currentDay > 0 ? this.currentMonthlyUsage / currentDay : 0;

    for (let day = 1; day <= totalDays; day++) {
      labels.push(`Day ${day}`);
      const budgetVal = this.monthlyBudget > 0 ? this.monthlyBudget : null;
      budgetData.push(budgetVal);

      if (day <= currentDay) {
        const cumulativeCost = Math.round((dailyAvg * day) * 100) / 100;
        actualData.push(cumulativeCost);
        forecastData.push(day === currentDay ? cumulativeCost : null);
      } else {
        actualData.push(null);
        const projectedCost = Math.round((dailyAvg * day) * 100) / 100;
        forecastData.push(projectedCost);
      }
    }

    this.forecastChart = new Chart(this.forecastChartCanvas.nativeElement, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Actual Spending ($)',
            data: actualData,
            borderColor: '#ff6600',
            backgroundColor: 'rgba(255, 102, 0, 0.08)',
            fill: true,
            tension: 0.3,
            borderWidth: 2.5,
            pointRadius: 3,
            pointBackgroundColor: '#ff6600'
          },
          {
            label: 'Forecasted Spending ($)',
            data: forecastData,
            borderColor: '#ff8c42',
            borderDash: [6, 4],
            fill: false,
            tension: 0.3,
            borderWidth: 2,
            pointRadius: 2,
            pointBackgroundColor: '#ff8c42'
          },
          {
            label: 'Monthly Budget ($)',
            data: budgetData,
            borderColor: '#dc2626',
            borderDash: [4, 4],
            fill: false,
            pointRadius: 0,
            borderWidth: 1.5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            mode: 'index',
            intersect: false,
            callbacks: {
              label: (context) => {
                if (context.raw == null) return '';
                return `${context.dataset.label}: $${Number(context.raw).toFixed(2)}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { size: 10 }, color: '#6c757d', maxRotation: 0 }
          },
          y: {
            beginAtZero: true,
            grid: { color: '#f3f4f6' },
            ticks: {
              font: { size: 10 },
              color: '#6c757d',
              callback: (value) => `$${value}`
            }
          }
        }
      }
    });
  }
}
