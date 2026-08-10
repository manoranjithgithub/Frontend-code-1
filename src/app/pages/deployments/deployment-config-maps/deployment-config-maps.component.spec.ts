import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserModule, By } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { DeploymentConfigMapsComponent } from './deployment-config-maps.component';
import { CardBodyComponent, CardComponent, CardGroupComponent, AccordionComponent, AccordionItemComponent, AccordionButtonDirective, TemplateIdDirective } from '@coreui/angular';
import { FormsModule } from '@angular/forms';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of, Subject } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { DeploymentsService } from '../deployment.service';
import { PermissionService } from '../../../shared/services/permission.service';

describe('DeploymentConfigMapsComponent', () => {
  let component: DeploymentConfigMapsComponent;
  let fixture: ComponentFixture<DeploymentConfigMapsComponent>;

  beforeEach(async () => {
    const queryParams$ = new Subject<any>();
    const deploymentsSpy = jasmine.createSpyObj('DeploymentsService', ['getDeploymentById', 'updateDeployment']);
    deploymentsSpy.getDeploymentById.and.returnValue(of({ data: { config: { path: '', name: '' } } }));
    deploymentsSpy.updateDeployment.and.returnValue(of({ status: 'success' }));

    const permissionSpy = jasmine.createSpyObj('PermissionService', ['canWriteGlobal', 'canAdminGlobal', 'canDeleteForCurrentUser']);
    permissionSpy.canWriteGlobal.and.returnValue(true);
    permissionSpy.canAdminGlobal.and.returnValue(false);
    permissionSpy.canDeleteForCurrentUser.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [DeploymentConfigMapsComponent,BrowserModule, BrowserAnimationsModule,
        CardBodyComponent,
        CardComponent,
        CardGroupComponent,
        AccordionComponent,
        AccordionItemComponent,
        AccordionButtonDirective,
        TemplateIdDirective, FormsModule,
        HttpClientTestingModule
      ],
      providers: [{
        provide: ActivatedRoute, useValue: {
            snapshot: { paramMap: { get: () => 'deployment123' } },
            queryParams: queryParams$
          }
      },
      { provide: ToastrService, useValue: { error: jasmine.createSpy('error'), success: jasmine.createSpy('success') } },
      { provide: DeploymentsService, useValue: deploymentsSpy },
      { provide: PermissionService, useValue: permissionSpy }
    ],
    })
    TestBed.overrideProvider(DeploymentsService, { useValue: deploymentsSpy });
    await TestBed.compileComponents();
    
    fixture = TestBed.createComponent(DeploymentConfigMapsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the "No config maps to display" message in the first card', () => {
    const message = fixture.debugElement.query(By.css('c-card p')).nativeElement;
    expect(message.textContent).toContain('No config maps to display for this deployment.');
  });

  it('should display the file input field with the correct label', () => {
    const label = fixture.debugElement.query(By.css('label[for="fileInput"]')).nativeElement;
    expect(label.textContent).toContain('Select a file to upload');

    const fileInput = fixture.debugElement.query(By.css('input[type="file"]')).nativeElement;
    expect(fileInput).toBeTruthy();
  });

  it('should display the correct content inside the accordion body', () => {
    const accordionBody = fixture.debugElement.query(By.css('div.accordion-body')).nativeElement;
    expect(accordionBody.textContent).toContain('File Path');
  });

  it('ngOnInit should disable form when currentStatus is Building', () => {
    component.currentStatus = 'Building';
    component.ngOnInit();
    expect(component.freezeAddNewData).toBeTrue();
    expect(component.fileUploadForm.disabled).toBeTrue();
  });

  it('should call getDeploymentById when queryParams contains id and populate form', () => {
    const deployments = TestBed.inject(DeploymentsService) as any;
    const route = TestBed.inject(ActivatedRoute) as any;
    if (route.queryParams && (route.queryParams as Subject<any>).next) {
      (route.queryParams as Subject<any>).next({ id: 'dep-1' });
    }
    expect(deployments.getDeploymentById).toHaveBeenCalled();
  });

  it('onFileSelect should set parsedConfigData and add required validator for text files', (done) => {
    const original = (window as any).FileReader;
    (window as any).FileReader = class {
      result: any;
      onload: any;
      readAsText(_file: any) { this.result = 'key: value'; if (this.onload) this.onload({}); }
    } as any;

    const input = document.createElement('input');
    const file = new File(['key: value'], 'cfg.yaml', { type: 'text/yaml' });
    Object.defineProperty(input, 'files', { value: [file] });
    const evt = { target: input } as unknown as Event;

    component.onFileSelect(evt);
    setTimeout(() => {
      expect(component.parsedConfigData).toBeTruthy();
      const filePath = component.fileUploadForm.get('filePath');
      expect(filePath?.validator).toBeTruthy();
      (window as any).FileReader = original;
      done();
    }, 0);
  });

  it('fileValidator should return invalidFileType and fileSizeExceeded appropriately', () => {
    const control1: any = { value: 'file.txt' };
    const validator = component.fileValidator(['zip']);
    expect(validator(control1)).toEqual({ invalidFileType: true });

    const control2: any = { value: { split: () => ['file', 'zip'], size: 200_000_001 } };
    const validator2 = component.fileValidator(['zip']);
    expect(validator2(control2)).toEqual({ fileSizeExceeded: true });
  });

  it('updateConfigFile should call updateDeployment and show toast on success', () => {
    const deployments = TestBed.inject(DeploymentsService) as any;
    const toaster = TestBed.inject(ToastrService) as any;
    component.deploymentdetails = { id: 'd1' } as any;
    component.fileUploadForm.get('filePath')?.setValue('/path');
    component.fileUploadForm.get('fileName')?.setValue('cfg');
    component.selectedFileName = 'cfg';
    component.parsedConfigData = 'DATA';
    component.fileUploadForm.markAsDirty();

    deployments.updateDeployment.and.returnValue(of({ status: 'success', data: { config: { path: '/path', name: 'cfg' } } }));

    component.updateConfigFile();

    expect(deployments.updateDeployment).toHaveBeenCalledWith('d1', jasmine.any(Object));
    expect(toaster.success).toHaveBeenCalledWith('Configuration updated successfully.');
  });

  it('updateConfigFile should show info toast when form is pristine', () => {
    const toaster = TestBed.inject(ToastrService) as any;
    component.fileUploadForm.markAsPristine();
    component.updateConfigFile();
    expect(toaster.info).toHaveBeenCalledWith('No changes detected.');
  });

  it('clearFile should reset form, clear DOM input, and stop event propagation without making API calls', () => {
    const deployments = TestBed.inject(DeploymentsService) as any;
    const input = document.createElement('input');
    input.id = 'fileInput';
    input.value = '';
    document.body.appendChild(input);

    component.fileUploadForm.get('fileInput')?.setValue(null);
    component.fileUploadForm.get('fileName')?.setValue('y');
    component.fileName = 'y';

    const fakeEvent = jasmine.createSpyObj('Event', ['preventDefault', 'stopPropagation']);
    component.clearFile(fakeEvent);

    expect(fakeEvent.preventDefault).toHaveBeenCalled();
    expect(fakeEvent.stopPropagation).toHaveBeenCalled();
    expect(component.fileUploadForm.get('fileInput')?.value).toBeNull();
    expect(component.fileUploadForm.get('fileName')?.value).toBeNull();
    expect(component.fileName).toBeNull();
    expect((document.getElementById('fileInput') as HTMLInputElement).value).toBe('');
    expect(deployments.updateDeployment).not.toHaveBeenCalled();
    document.body.removeChild(input);
  });

  it('should display "Upload" button text when no file is selected and "Update" when file is selected', () => {
    component.selectedFileName = '';
    fixture.detectChanges();
    let button = fixture.debugElement.query(By.css('[data-testid="btn-upload-config"]')).nativeElement;
    expect(button.textContent).toContain('Upload');

    component.selectedFileName = 'config';
    fixture.detectChanges();
    button = fixture.debugElement.query(By.css('[data-testid="btn-upload-config"]')).nativeElement;
    expect(button.textContent).toContain('Update');
  });

  it('should return correct tooltip for cancelled or failed build status', () => {
    component.lastReleaseStatus = 'Cancelled';
    expect(component.disabledTooltip).toBe('No successful build found. Please redeploy the application first.');

    component.lastReleaseStatus = 'Failed';
    expect(component.disabledTooltip).toBe('No successful build found. Please redeploy the application first.');

    component.lastReleaseStatus = 'DeployFailed';
    expect(component.disabledTooltip).toBe('An issue occurred during deployment. We’ll get back to you shortly. Please try redeploying after some time.');
  });
});
