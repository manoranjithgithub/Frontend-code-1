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
      'getAccountBudget',
      'getCostByService'
    ]);

    mockPricingService.getInvoiceList.and.returnValue(of({ success: true, data: { data: [] } }));
    mockPricingService.getAvailableCredits.and.returnValue(of({ data: { credits: { availableCredit: 100 } } }));
    mockPricingService.getAccountBudget.and.returnValue(of({ data: { id: 'budget-123', dailyBudget: 50, monthlyBudget: 500 } }));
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

    expect(mockPricingService.getAccountBudget).toHaveBeenCalledWith('acc-123');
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

  it('should render daily budget alert when dailyUsageExceeded is true', () => {
    component.dailyUsageLimit = 50;
    component.currentDailyUsage = 75;
    component.monthlyUsageLimit = 500;
    component.currentMonthlyUsage = 100;
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const alertTitles = Array.from(compiled.querySelectorAll('.overdue-alert-title')).map(el => el.textContent?.trim());
    const alertTexts = Array.from(compiled.querySelectorAll('.overdue-alert-text')).map(el => el.textContent?.trim());
    expect(component.dailyUsageExceeded).toBeTrue();
    expect(component.monthlyUsageExceeded).toBeFalse();
    expect(alertTitles).toContain('Daily Budget Exceeded');
    expect(alertTitles).not.toContain('Monthly Budget Exceeded');
    expect(alertTexts.some(text => text?.includes('Your daily usage ($75) has exceeded the configured budget ($50)'))).toBeTrue();
  });

  it('should render monthly budget alert when monthlyUsageExceeded is true', () => {
    component.dailyUsageLimit = 50;
    component.currentDailyUsage = 25;
    component.monthlyUsageLimit = 500;
    component.currentMonthlyUsage = 600;
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const alertTitles = Array.from(compiled.querySelectorAll('.overdue-alert-title')).map(el => el.textContent?.trim());
    const alertTexts = Array.from(compiled.querySelectorAll('.overdue-alert-text')).map(el => el.textContent?.trim());
    expect(component.dailyUsageExceeded).toBeFalse();
    expect(component.monthlyUsageExceeded).toBeTrue();
    expect(alertTitles).toContain('Monthly Budget Exceeded');
    expect(alertTitles).not.toContain('Daily Budget Exceeded');
    expect(alertTexts.some(text => text?.includes('Your monthly usage ($600) has exceeded the configured budget ($500)'))).toBeTrue();
  });

  it('should render both alerts when both daily and monthly limits are exceeded', () => {
    component.dailyUsageLimit = 50;
    component.currentDailyUsage = 80;
    component.monthlyUsageLimit = 500;
    component.currentMonthlyUsage = 650;
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const alertTitles = Array.from(compiled.querySelectorAll('.overdue-alert-title')).map(el => el.textContent?.trim());
    const alertTexts = Array.from(compiled.querySelectorAll('.overdue-alert-text')).map(el => el.textContent?.trim());
    expect(component.dailyUsageExceeded).toBeTrue();
    expect(component.monthlyUsageExceeded).toBeTrue();
    expect(alertTitles).toContain('Daily Budget Exceeded');
    expect(alertTitles).toContain('Monthly Budget Exceeded');
    expect(alertTexts.some(text => text?.includes('Your daily usage ($80) has exceeded the configured budget ($50)'))).toBeTrue();
    expect(alertTexts.some(text => text?.includes('Your monthly usage ($650) has exceeded the configured budget ($500)'))).toBeTrue();
  });
});

