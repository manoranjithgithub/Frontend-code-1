import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { UsageLimitsComponent } from './usage-limits.component';
import { PricingsService } from '../pricing.service';
import { SharedService } from '../../../shared/services/shared.service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormBuilder } from '@angular/forms';

describe('UsageLimitsComponent', () => {
  let component: UsageLimitsComponent;
  let fixture: ComponentFixture<UsageLimitsComponent>;
  let mockPricingService: jasmine.SpyObj<PricingsService>;
  let mockSharedService: any;
  let mockToastr: jasmine.SpyObj<ToastrService>;

  beforeEach(async () => {
    mockPricingService = jasmine.createSpyObj('PricingsService', [
      'getAccountUsageLimits',
      'createAccountUsageLimits',
      'updateAccountUsageLimits',
      'getCostByService',
      'getNotificationRecipients',
      'addNotificationRecipient',
      'updateNotificationRecipient',
      'deleteNotificationRecipient',
      'getAccountForecast'
    ]);
    mockPricingService.getAccountForecast.and.returnValue(of({ data: { projection_mtd_rich: [{ projected_total: { blended: 850 } }] } }));

    mockSharedService = {
      user$: of({ owner: 'nimbuz' }),
      formatMoney: (amount: number) => `$${amount}`
    };

    mockToastr = jasmine.createSpyObj('ToastrService', ['success', 'error']);

    await TestBed.configureTestingModule({
      imports: [UsageLimitsComponent, HttpClientTestingModule],
      providers: [
        FormBuilder,
        { provide: PricingsService, useValue: mockPricingService },
        { provide: SharedService, useValue: mockSharedService },
        { provide: ToastrService, useValue: mockToastr }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UsageLimitsComponent);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should load data including Cost Explorer usage and Account Limits on loadData', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    mockPricingService.getAccountUsageLimits.and.returnValue(of({
      data: { dailyUsageLimit: 100, monthlyUsageLimit: 1000 }
    }));
    mockPricingService.getCostByService.and.returnValues(
      of({ data: { totalCost: 25.5 } }),
      of({ data: { totalCost: 350.75 } })
    );
    mockPricingService.getNotificationRecipients.and.returnValue(of({
      data: [{ id: '1', email: 'test@example.com' }]
    }));

    component.loadData();
    tick();

    expect(component.hasExistingLimits).toBeTrue();
    expect(component.dailyLimitLoaded).toBe(100);
    expect(component.monthlyLimitLoaded).toBe(1000);
    expect(component.currentDailyUsage).toBe(25.5);
    expect(component.currentMonthlyUsage).toBe(350.75);
    expect(component.recipients.length).toBe(1);
    expect(component.loading).toBeFalse();
  }));

  it('should call createAccountUsageLimits when saving limits if no existing limits exist', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    component.hasExistingLimits = false;
    component.limitsForm.enable();
    component.limitsForm.patchValue({ dailyLimit: 50, monthlyLimit: 500 });
    mockPricingService.createAccountUsageLimits.and.returnValue(of({ success: true }));

    component.onSaveLimits();
    tick();

    expect(mockPricingService.createAccountUsageLimits).toHaveBeenCalledWith('acc-123', 50, 500);
    expect(mockToastr.success).toHaveBeenCalledWith('Account usage limits updated successfully');
    expect(component.hasExistingLimits).toBeTrue();
  }));

  it('should call updateAccountUsageLimits when saving limits if existing limits exist', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    component.hasExistingLimits = true;
    component.limitsForm.enable();
    component.limitsForm.patchValue({ dailyLimit: 200, monthlyLimit: 2000 });
    mockPricingService.updateAccountUsageLimits.and.returnValue(of({ success: true }));

    component.onSaveLimits();
    tick();

    expect(mockPricingService.updateAccountUsageLimits).toHaveBeenCalledWith('acc-123', 200, 2000);
    expect(mockToastr.success).toHaveBeenCalledWith('Account usage limits updated successfully');
  }));

  it('isDailyExceeded and isMonthlyExceeded should return false when limits are 0 or unconfigured', () => {
    component.limitsForm.patchValue({ dailyLimit: 0, monthlyLimit: 0 });
    component.currentDailyUsage = 100;
    component.currentMonthlyUsage = 1500;

    expect(component.isDailyExceeded).toBeFalse();
    expect(component.isMonthlyExceeded).toBeFalse();
  });

  it('isDailyExceeded and isMonthlyExceeded should return true only when limits > 0 and usage exceeds limits', () => {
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
