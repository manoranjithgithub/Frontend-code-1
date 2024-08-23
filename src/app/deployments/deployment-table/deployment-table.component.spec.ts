import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DeploymentTableComponent } from './deployment-table.component';

describe('DeploymentTableComponent', () => {
  let component: DeploymentTableComponent;
  let fixture: ComponentFixture<DeploymentTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeploymentTableComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(DeploymentTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
