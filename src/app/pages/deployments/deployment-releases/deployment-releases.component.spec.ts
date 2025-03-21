import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DeploymentReleasesComponent } from './deployment-releases.component';

describe('DeploymentReleasesComponent', () => {
  let component: DeploymentReleasesComponent;
  let fixture: ComponentFixture<DeploymentReleasesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeploymentReleasesComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(DeploymentReleasesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
