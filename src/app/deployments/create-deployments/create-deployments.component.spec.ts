import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateDeploymentsComponent } from './create-deployments.component';

describe('CreateDeploymentsComponent', () => {
  let component: CreateDeploymentsComponent;
  let fixture: ComponentFixture<CreateDeploymentsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateDeploymentsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CreateDeploymentsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
