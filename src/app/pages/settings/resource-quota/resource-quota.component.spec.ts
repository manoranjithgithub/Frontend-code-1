import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResourceQuotaComponent } from './resource-quota.component';

describe('ResourceQuotaComponent', () => {
  let component: ResourceQuotaComponent;
  let fixture: ComponentFixture<ResourceQuotaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResourceQuotaComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ResourceQuotaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
