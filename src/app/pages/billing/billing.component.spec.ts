import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { BillingComponent } from './billing.component';
import { PricingsService } from './pricing.service';
import { SharedService } from '../../shared/services/shared.service';
import { of } from 'rxjs';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';

describe('BillingComponent', () => {
  let component: BillingComponent;
  let fixture: ComponentFixture<BillingComponent>;
  let mockPricingService: jasmine.SpyObj<PricingsService>;
  let mockSharedService: any;

  beforeEach(async () => {
    mockPricingService = jasmine.createSpyObj('PricingsService', [
      'getInvoiceList',
      'getAvailableCredits',
      'getAccountUsageLimits',
      'getCostByService'
    ]);

    mockPricingService.getInvoiceList.and.returnValue(of({ success: true, data: { data: [] } }));
    mockPricingService.getAvailableCredits.and.returnValue(of({ data: { credits: { availableCredit: 100 } } }));
    mockPricingService.getAccountUsageLimits.and.returnValue(of({ data: { dailyUsageLimit: 50, monthlyUsageLimit: 500 } }));
    mockPricingService.getCostByService.and.returnValues(
      of({ data: { totalCost: 10 } }),
      of({ data: { totalCost: 100 } })
    );

    mockSharedService = {
      formatMoney: (amount: number) => `$${amount}`
    };

    await TestBed.configureTestingModule({
      imports: [BillingComponent, HttpClientTestingModule],
      providers: [
        { provide: PricingsService, useValue: mockPricingService },
        { provide: SharedService, useValue: mockSharedService }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(BillingComponent);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('getAccountUsageLimits should fetch limits and daily/monthly cost from Cost Explorer', fakeAsync(() => {
    localStorage.setItem('accountId', 'acc-123');
    component.getAccountUsageLimits();
    tick();

    expect(mockPricingService.getAccountUsageLimits).toHaveBeenCalledWith('acc-123');
    expect(mockPricingService.getCostByService).toHaveBeenCalledTimes(2);
    expect(component.dailyUsageLimit).toBe(50);
    expect(component.monthlyUsageLimit).toBe(500);
    expect(component.currentDailyUsage).toBe(10);
    expect(component.currentMonthlyUsage).toBe(100);
  }));

  it('usageLimitExceeded should be false when limits are unconfigured (0)', () => {
    component.dailyUsageLimit = 0;
    component.monthlyUsageLimit = 0;
    component.currentDailyUsage = 25;
    component.currentMonthlyUsage = 300;

    expect(component.dailyUsageExceeded).toBeFalse();
    expect(component.monthlyUsageExceeded).toBeFalse();
    expect(component.usageLimitExceeded).toBeFalse();
  });

  it('usageLimitExceeded should be true when limits > 0 and usage exceeds limits', () => {
    component.dailyUsageLimit = 20;
    component.monthlyUsageLimit = 200;
    component.currentDailyUsage = 25;
    component.currentMonthlyUsage = 300;

    expect(component.dailyUsageExceeded).toBeTrue();
    expect(component.monthlyUsageExceeded).toBeTrue();
    expect(component.usageLimitExceeded).toBeTrue();
  });
});
