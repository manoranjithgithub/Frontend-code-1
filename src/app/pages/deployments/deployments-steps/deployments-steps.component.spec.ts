import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DeploymentsStepsComponent } from './deployments-steps.component';

describe('DeploymentsStepsComponent', () => {
  let component: DeploymentsStepsComponent;
  let fixture: ComponentFixture<DeploymentsStepsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeploymentsStepsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(DeploymentsStepsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
