import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EndpointTableComponent } from './endpoint-table.component';

describe('EndpointTableComponent', () => {
  let component: EndpointTableComponent;
  let fixture: ComponentFixture<EndpointTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EndpointTableComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(EndpointTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
