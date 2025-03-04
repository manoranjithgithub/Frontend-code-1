import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AccountSettingsComponent } from './account-settings.component';

describe('AccountSettingsComponent', () => {
  let component: AccountSettingsComponent;
  let fixture: ComponentFixture<AccountSettingsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccountSettingsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AccountSettingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize form with empty values', () => {
    expect(component.accountForm.value).toEqual({
      name: '',
      email: '',
      username: '',
      avatar: ''
    });
  });

  it('should mark form as invalid if required fields are empty', () => {
    component.onSubmit();
    expect(component.accountForm.invalid).toBeTrue();
  });

  it('should mark form as valid if all required fields are filled', () => {
    component.accountForm.setValue({
      name: 'Test Name',
      email: 'test@example.com',
      username: 'testuser',
      avatar: 'avatar.png'
    });
    expect(component.accountForm.valid).toBeTrue();
  });

  it('should check if a form control is invalid', () => {
    const controlName = 'email';
    component.accountForm.controls[controlName].markAsTouched();
    expect(component.isInvalid(controlName)).toBeTrue();
  });

});
