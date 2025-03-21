import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DeploymentConfigMapsComponent } from './deployment-config-maps.component';

describe('DeploymentConfigMapsComponent', () => {
  let component: DeploymentConfigMapsComponent;
  let fixture: ComponentFixture<DeploymentConfigMapsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeploymentConfigMapsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(DeploymentConfigMapsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
