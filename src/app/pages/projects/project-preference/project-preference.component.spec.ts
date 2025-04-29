import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProjectPreferenceComponent } from './project-preference.component';

describe('ProjectPreferenceComponent', () => {
  let component: ProjectPreferenceComponent;
  let fixture: ComponentFixture<ProjectPreferenceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectPreferenceComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ProjectPreferenceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
