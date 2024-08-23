import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SecretsTableComponent } from './secrets-table.component';

describe('SecretsTableComponent', () => {
  let component: SecretsTableComponent;
  let fixture: ComponentFixture<SecretsTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SecretsTableComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SecretsTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
