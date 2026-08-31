import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { UsageLimitsComponent } from './usage-limits.component';
import { PricingsService } from '../pricing.service';
import { SharedService } from '../../../shared/services/shared.service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormBuilder } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

describe('UsageLimitsComponent', () => {
  let component: UsageLimitsComponent;
  let fixture: ComponentFixture<UsageLimitsComponent>;
  let mockPricingService: jasmine.SpyObj<PricingsService>;
  let mockSharedService: any;
  let mockToastr: jasmine.SpyObj<ToastrService>;
  let mockModalService: jasmine.SpyObj<NgbModal>;

  beforeEach(async () => {
    mockPricingService = jasmine.createSpyObj('PricingsService', [
      'getAccountBudget',
      'createAccountBudget',
      'updateAccountBudget',
      'deleteAccountBudget',
      'getCostByService',
      'getCostForecast',
      'getNotificationRecipients',
      'addNotificationRecipient',
      'updateNotificationRecipient',
      'deleteNotificationRecipient'
    ]);

    mockSharedService = {
      user$: of({ owner: 'nimbuz' }),
      formatMoney: (amount: number) => `$${Number(amount || 0).toFixed(2)}`
    };

    mockToastr = jasmine.createSpyObj('ToastrService', ['success', 'error']);
    mockModalService = jasmine.createSpyObj('NgbModal', ['open']);

    await TestBed.configureTestingModule({
      imports: [UsageLimitsComponent, HttpClientTestingModule],
      providers: [
        FormBuilder,
        { provide: PricingsService, useValue: mockPricingService },
        { provide: SharedService, useValue: mockSharedService },
        { provide: ToastrService, useValue: mockToastr },
        { provide: NgbModal, useValue: mockModalService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UsageLimitsComponent);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should load data including Cost Explorer usage, Forecast and Account Limits on loadData', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    mockPricingService.getAccountBudget.and.returnValue(of({
      data: { id: 'budget-123', dailyBudget: 100, monthlyBudget: 1000 }
    }));
    mockPricingService.getCostByService.and.returnValues(
      of({ data: { totalCost: 25.5 } }),
      of({ data: { totalCost: 350.75 } })
    );
    mockPricingService.getNotificationRecipients.and.returnValue(of({
      data: [{ id: '1', email: 'test@example.com' }]
    }));
    mockPricingService.getCostForecast.and.returnValue(of({
      data: {
        projection_mtd_rich: [
          {
            projected_total: {
              blended: 7.563421
            }
          }
        ]
      }
    }));

    component.loadData();
    tick();

    expect(component.hasExistingLimits).toBeTrue();
    expect(component.dailyLimitLoaded).toBe(100);
    expect(component.monthlyLimitLoaded).toBe(1000);
    expect(component.currentDailyUsage).toBe(25.5);
    expect(component.currentMonthlyUsage).toBe(350.75);
    expect(component.projectedMonthlySpend).toBe(7.563421);
    expect(component.formatMoney(component.projectedMonthlySpend)).toBe('$7.56');
    expect(component.recipients.length).toBe(1);
    expect(component.loading).toBeFalse();
  }));

  it('should show "Budget not set" when budget is not configured even with forecast spend', () => {
    component.hasExistingLimits = false;
    component.projectedMonthlySpend = 7.563421;
    component.limitsForm.patchValue({ dailyLimit: 0, monthlyLimit: 0 });

    expect(component.forecastPillText).toBe('Budget not set');
    expect(component.forecastPillClass).toBe('pill-unset');
    expect(component.forecastPillIcon).toBe('bi bi-info-circle');
  });

  it('should show "Exceeds budget" when budget exists and forecast exceeds monthly budget', () => {
    component.hasExistingLimits = true;
    component.monthlyLimitLoaded = 5.00;
    component.limitsForm.patchValue({ dailyLimit: 1, monthlyLimit: 5.00 });
    component.projectedMonthlySpend = 7.563421;

    expect(component.forecastPillText).toBe('Exceeds budget');
    expect(component.forecastPillClass).toBe('pill-exceeded');
    expect(component.forecastPillIcon).toBe('bi bi-exclamation-triangle-fill');
  });

  it('should show "Within budget" when budget exists and forecast is within monthly budget', () => {
    component.hasExistingLimits = true;
    component.monthlyLimitLoaded = 10.00;
    component.limitsForm.patchValue({ dailyLimit: 1, monthlyLimit: 10.00 });
    component.projectedMonthlySpend = 7.563421;

    expect(component.forecastPillText).toBe('Within budget');
    expect(component.forecastPillClass).toBe('pill-within');
    expect(component.forecastPillIcon).toBe('bi bi-check-circle');
  });

  describe('canSaveBudget button state logic', () => {
    beforeEach(() => {
      component.dailyLimitLoaded = 20;
      component.monthlyLimitLoaded = 10;
      component.hasExistingLimits = true;
      component.limitsForm.setValue({ dailyLimit: 20, monthlyLimit: 10 });
    });

    it('should be disabled when input values match currently saved values even if edit mode is active', () => {
      component.enableEdit('daily');
      expect(component.limitsForm.getRawValue()).toEqual({ dailyLimit: 20, monthlyLimit: 10 });
      expect(component.canSaveBudget).toBeFalse();
    });

    it('should be enabled when daily budget input value is changed from saved value', () => {
      component.enableEdit('daily');
      component.limitsForm.patchValue({ dailyLimit: 25 });
      expect(component.canSaveBudget).toBeTrue();
    });

    it('should become disabled again when input value is changed back to the original saved value', () => {
      component.enableEdit('daily');
      component.limitsForm.patchValue({ dailyLimit: 25 });
      expect(component.canSaveBudget).toBeTrue();

      component.limitsForm.patchValue({ dailyLimit: 20 });
      expect(component.canSaveBudget).toBeFalse();
    });

    it('should be disabled when input value is cleared (empty)', () => {
      component.enableEdit('daily');
      component.limitsForm.patchValue({ dailyLimit: null });
      expect(component.canSaveBudget).toBeFalse();
    });

    it('should be disabled when input value is invalid (negative number)', () => {
      component.enableEdit('daily');
      component.limitsForm.patchValue({ dailyLimit: -5 });
      expect(component.canSaveBudget).toBeFalse();
    });
  });

  it('should call createAccountBudget when saving limits if no existing limits exist', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    component.hasExistingLimits = false;
    component.limitsForm.enable();
    component.limitsForm.patchValue({ dailyLimit: 50, monthlyLimit: 500 });
    mockPricingService.createAccountBudget.and.returnValue(of({ success: true, data: { dailyBudget: 50, monthlyBudget: 500 } }));

    component.onSaveLimits();
    tick();

    expect(mockPricingService.createAccountBudget).toHaveBeenCalledWith('acc-123', 50, 500);
    expect(mockToastr.success).toHaveBeenCalled();
    expect(component.hasExistingLimits).toBeTrue();
  }));

  it('should call updateAccountBudget when saving limits if existing limits exist', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    component.hasExistingLimits = true;
    component.limitsForm.enable();
    component.limitsForm.patchValue({ dailyLimit: 200, monthlyLimit: 2000 });
    mockPricingService.updateAccountBudget.and.returnValue(of({ success: true, data: { dailyBudget: 200, monthlyBudget: 2000 } }));

    component.onSaveLimits();
    tick();

    expect(mockPricingService.updateAccountBudget).toHaveBeenCalledWith('acc-123', 200, 2000);
    expect(mockToastr.success).toHaveBeenCalled();
  }));

  it('should call deleteAccountBudget and clear budget state when deletion is confirmed', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    component.hasExistingLimits = true;
    component.dailyLimitLoaded = 100;
    component.monthlyLimitLoaded = 1000;
    component.limitsForm.patchValue({ dailyLimit: 100, monthlyLimit: 1000 });

    const modalRefMock = {
      componentInstance: { selectedItem: '', message: '' },
      result: Promise.resolve(true)
    };
    mockModalService.open.and.returnValue(modalRefMock as any);
    mockPricingService.deleteAccountBudget.and.returnValue(of({ status: 'success', message: 'Budget deleted successfully' }));

    component.onDeleteBudget();
    tick();

    expect(mockModalService.open).toHaveBeenCalled();
    expect(mockPricingService.deleteAccountBudget).toHaveBeenCalledWith('acc-123');
    expect(mockToastr.success).toHaveBeenCalledWith('Budget deleted successfully');
    expect(component.hasExistingLimits).toBeFalse();
    expect(component.dailyLimitLoaded).toBe(0);
    expect(component.monthlyLimitLoaded).toBe(0);
    expect(component.limitsForm.getRawValue()).toEqual({ dailyLimit: 0, monthlyLimit: 0 });
    expect(component.deletingBudget).toBeFalse();
  }));

  it('should not call deleteAccountBudget when confirmation modal is cancelled', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    component.hasExistingLimits = true;
    component.dailyLimitLoaded = 100;
    component.monthlyLimitLoaded = 1000;

    const modalRefMock = {
      componentInstance: { selectedItem: '', message: '' },
      result: Promise.resolve(false)
    };
    mockModalService.open.and.returnValue(modalRefMock as any);

    component.onDeleteBudget();
    tick();

    expect(mockModalService.open).toHaveBeenCalled();
    expect(mockPricingService.deleteAccountBudget).not.toHaveBeenCalled();
    expect(component.hasExistingLimits).toBeTrue();
    expect(component.dailyLimitLoaded).toBe(100);
  }));

  it('should handle error when deleteAccountBudget fails', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    component.hasExistingLimits = true;
    component.dailyLimitLoaded = 100;
    component.monthlyLimitLoaded = 1000;

    const modalRefMock = {
      componentInstance: { selectedItem: '', message: '' },
      result: Promise.resolve(true)
    };
    mockModalService.open.and.returnValue(modalRefMock as any);
    mockPricingService.deleteAccountBudget.and.returnValue(throwError(() => new Error('Delete failed')));

    component.onDeleteBudget();
    tick();

    expect(mockPricingService.deleteAccountBudget).toHaveBeenCalledWith('acc-123');
    expect(mockToastr.error).toHaveBeenCalledWith('Delete failed');
    expect(component.hasExistingLimits).toBeTrue();
    expect(component.dailyLimitLoaded).toBe(100);
    expect(component.deletingBudget).toBeFalse();
  }));

  it('isDailyExceeded and isMonthlyExceeded should return false when limits are 0 or unconfigured', () => {
    component.hasExistingLimits = false;
    component.limitsForm.patchValue({ dailyLimit: 0, monthlyLimit: 0 });
    component.currentDailyUsage = 100;
    component.currentMonthlyUsage = 1500;

    expect(component.isDailyExceeded).toBeFalse();
    expect(component.isMonthlyExceeded).toBeFalse();
  });

  it('isDailyExceeded and isMonthlyExceeded should return true only when limits > 0 and usage exceeds limits', () => {
    component.hasExistingLimits = true;
    component.limitsForm.patchValue({ dailyLimit: 50, monthlyLimit: 1000 });
    component.currentDailyUsage = 100;
    component.currentMonthlyUsage = 1500;

    expect(component.isDailyExceeded).toBeTrue();
    expect(component.isMonthlyExceeded).toBeTrue();
  });

  it('should call addNotificationRecipient when adding a new recipient', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    mockPricingService.addNotificationRecipient.and.returnValue(of({ status: 'success' }));
    mockPricingService.getNotificationRecipients.and.returnValue(of({
      data: [{ id: '1', email: 'new@example.com' }]
    }));

    component.recipientForm.patchValue({ newEmail: 'new@example.com' });
    component.onSaveRecipient();
    tick();

    expect(mockPricingService.addNotificationRecipient).toHaveBeenCalledWith('acc-123', 'new@example.com');
    expect(mockToastr.success).toHaveBeenCalledWith('Recipient added successfully');
    expect(mockPricingService.getNotificationRecipients).toHaveBeenCalledWith('acc-123');
  }));

  it('should call updateNotificationRecipient when updating an existing recipient', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    component.editingRecipient = { id: 'rec-1', email: 'old@example.com' };
    mockPricingService.updateNotificationRecipient.and.returnValue(of({ status: 'success' }));
    mockPricingService.getNotificationRecipients.and.returnValue(of({
      data: [{ id: 'rec-1', email: 'updated@example.com' }]
    }));

    component.recipientForm.patchValue({ newEmail: 'updated@example.com' });
    component.onSaveRecipient();
    tick();

    expect(mockPricingService.updateNotificationRecipient).toHaveBeenCalledWith('rec-1', 'updated@example.com');
    expect(mockToastr.success).toHaveBeenCalledWith('Recipient updated successfully');
    expect(mockPricingService.getNotificationRecipients).toHaveBeenCalledWith('acc-123');
  }));

  it('should call deleteNotificationRecipient when removing a recipient', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    component.recipients = [{ id: 'rec-1', email: 'delete@example.com' }];
    mockPricingService.deleteNotificationRecipient.and.returnValue(of({ status: 'success' }));
    mockPricingService.getNotificationRecipients.and.returnValue(of({ data: [] }));

    component.onDeleteRecipient('delete@example.com');
    tick();

    expect(mockPricingService.deleteNotificationRecipient).toHaveBeenCalledWith('rec-1');
    expect(mockToastr.success).toHaveBeenCalledWith('Recipient removed successfully');
    expect(mockPricingService.getNotificationRecipients).toHaveBeenCalledWith('acc-123');
  }));
});
