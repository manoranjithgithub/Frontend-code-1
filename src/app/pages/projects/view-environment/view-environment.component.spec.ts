import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ViewEnvironmentComponent } from './view-environment.component';
import { ProjectsService } from '../projects.service';
import { SharedService } from '../../../shared/services/shared.service';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute } from '@angular/router';
import { LayoutActionService } from '../../../shared/services/layout-action.service';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { PermissionService } from '../../../shared/services/permission.service';
import { FormBuilder, Validators } from '@angular/forms';
import { of, Subject } from 'rxjs';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

describe('ViewEnvironmentComponent', () => {
  let component: ViewEnvironmentComponent;
  let fixture: ComponentFixture<ViewEnvironmentComponent>;

  let projectSpy: jasmine.SpyObj<ProjectsService>;
  let sharedSpy: jasmine.SpyObj<SharedService>;
  let toastrSpy: jasmine.SpyObj<ToastrService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let modalSpy: jasmine.SpyObj<NgbModal>;
  let layoutSpy: jasmine.SpyObj<LayoutActionService>;

  const queryParams$ = new Subject<any>();

  beforeEach(async () => {
    projectSpy = jasmine.createSpyObj('ProjectsService', [
      'getEnvironmentById',
      'updateEnvironment',
      'deleteEnvironment'
    ]);

    sharedSpy = jasmine.createSpyObj(
      'SharedService',
      ['isValidName'],
      { user$: of({ owner: 'nimbuz' }) }
    );

    (sharedSpy.isValidName as jasmine.Spy).and.returnValue(() => null);

    toastrSpy = jasmine.createSpyObj('ToastrService', ['success']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    layoutSpy = jasmine.createSpyObj(
      'LayoutActionService',
      ['setExtraTitle', 'clearExtraTitle'],
      { actionClick$: of() }
    );

    modalSpy = jasmine.createSpyObj('NgbModal', ['open']);

    projectSpy.getEnvironmentById.and.returnValue(
      of({
        status: 'Success',
        data: {
          name: 'Env-1',
          cpuMaxPlatformLimit: '10',
          cpuMaxUserLimit: '5',
          memoryMaxPlatformLimit: '20Gi',
          memoryMaxUserLimit: '10Gi',
          ephemeralStorageMaxPlatformLimit: '50Gi',
          ephemeralStorageMaxUserLimit: '25Gi',
          pvcStorageMaxPlatformLimit: '100Gi',
          pvcStorageMaxUserLimit: '50Gi',
          resourceQuotas: {
            allocatedLimits: {
              cpu: "10",
              "ephemeral-storage": "50Gi",
              memory: "20Gi",
              storage: "100Gi"
            },
            usedResources: {
              cpu: "625m",
              "ephemeral-storage": "4Gi",
              memory: "5Gi",
              storage: "2Gi"
            }
          }
        }
      })
    );
    TestBed.overrideProvider(ProjectsService, { useValue: projectSpy });

    await TestBed.configureTestingModule({
      imports: [ViewEnvironmentComponent, HttpClientTestingModule, BrowserAnimationsModule],
      providers: [
        FormBuilder,
        { provide: ProjectsService, useValue: projectSpy },
        { provide: SharedService, useValue: sharedSpy },
        { provide: ToastrService, useValue: toastrSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: { queryParams: queryParams$.asObservable() }
        },
        { provide: LayoutActionService, useValue: layoutSpy },
        { provide: NgbModal, useValue: modalSpy },
        { provide: PermissionService, useValue: {} }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ViewEnvironmentComponent);
    component = fixture.componentInstance;

    localStorage.setItem(
      'project',
      JSON.stringify({ id: 'p1', name: 'Project One' })
    );
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize forms and values on ngOnInit', () => {
    component.ngOnInit();

    queryParams$.next({
      envName: 'TestEnv',
      region: 'ap-south-1',
      envId: 'e1',
      projectId: 'p1'
    });

    expect(component.environmentForm).toBeTruthy();
    expect(component.emailIDForm).toBeTruthy();
    expect(component.preferencesForm).toBeTruthy();
    expect(component.userForm).toBeTruthy();
    expect(component.resourceQuotaForm).toBeTruthy();
  });

  it('should calculate currentUsageTotal correctly', () => {
    component.currentUsageData = [
      { totalCost: '10' },
      { totalCost: '20.5' }
    ];

    expect(component.currentUsageTotal).toBe('30.50');
  });

  it('should calculate estimatedUsageTotal correctly', () => {
    component.estimatedUsageData = [
      { totalCost: '5' },
      { totalCost: '7.5' }
    ];

    expect(component.estimatedUsageTotal).toBe('12.50');
  });

  it('should toggle general edit mode', () => {
    component.resourceQuotaForm = new FormBuilder().group({
      cpuMaxUserLimit: ['']
    });

    component.toggleGeneralEditMode();
    expect(component.isGeneralEditMode).toBeTrue();

    component.toggleGeneralEditMode();
    expect(component.isGeneralEditMode).toBeFalse();
  });

  it('should add and remove email rule', () => {
    component.ngOnInit();

    const initialLength = component.rulesFormArray.length;
    component.addEmail();

    expect(component.rulesFormArray.length).toBe(initialLength + 1);

    component.removeEmail(0);
    expect(component.rulesFormArray.length).toBe(initialLength);
  });

  it('should save environment changes', () => {
    projectSpy.updateEnvironment.and.returnValue(of({ status: 'Success', message: 'Updated Successfully' }));

    component.envId = 'e1';
    component.projectId = 'p1';
    component.environmentForm = new FormBuilder().group({
      name: ['UpdatedEnv']
    });
    component.resourceQuotaForm = new FormBuilder().group({
      cpuMaxUserLimit: ['1'],
      memoryMaxUserLimit: ['2'],
      ephemeralStorageMaxUserLimit: ['3'],
      pvcStorageMaxUserLimit: ['4']
    });

    component.saveEnvChanges();

    expect(projectSpy.updateEnvironment).toHaveBeenCalled();
    expect(toastrSpy.success).toHaveBeenCalledWith('Updated Successfully');
  });

  it('should delete environment after confirmation', async () => {
    const modalRef = {
      componentInstance: {},
      result: Promise.resolve(true)
    };

    modalSpy.open.and.returnValue(modalRef as any);
    projectSpy.deleteEnvironment.and.returnValue(
      of({ status: 'Success', message: 'Deleted' })
    );

    component.projectId = 'p1';
    component.envId = 'e1';

    await component.onLayoutButtonClick();

    expect(projectSpy.deleteEnvironment).toHaveBeenCalled();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/projects']);
  });

  it('should clean up subscriptions on destroy', () => {
    component.ngOnDestroy();
    expect(layoutSpy.clearExtraTitle).toHaveBeenCalled();
  });

  it('should compute usage percent and bar color correctly', () => {
    const itemLow = { current_usage: 1, max_limit: 10 };
    const itemMid = { current_usage: 7, max_limit: 10 };
    const itemHigh = { current_usage: 9, max_limit: 10 };

    expect(component.getUsagePercent(itemLow)).toBeCloseTo(10);
    expect(component.getBarColor(itemLow)).toBe('#198754');

    expect(component.getUsagePercent(itemMid)).toBeCloseTo(70);
    expect(component.getBarColor(itemMid)).toBe('#ffc107');

    expect(component.getUsagePercent(itemHigh)).toBeCloseTo(90);
    expect(component.getBarColor(itemHigh)).toBe('#dc3545');
  });

  it('should add user only when form valid', () => {
    component.userForm = new FormBuilder().group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      role: ['', Validators.required]
    });

    const initialLength = component.userList.length;

    component.userForm.setValue({ name: '', email: 'bad', role: '' });
    component.addUser();
    expect(component.userList.length).toBe(initialLength);

    component.userForm.setValue({ name: 'User', email: 'u@x.com', role: 'admin' });
    component.addUser();
    expect(component.userList.length).toBe(initialLength + 1);
  });

  it('should not call deleteEnvironment when modal canceled', async () => {
    const modalRef = {
      componentInstance: {},
      result: Promise.resolve(false)
    };
    modalSpy.open.and.returnValue(modalRef as any);
    projectSpy.deleteEnvironment.and.returnValue(of({ status: 'Success' }));

    component.projectId = 'p1';
    component.envId = 'e1';

    await component.onLayoutButtonClick();

    expect(projectSpy.deleteEnvironment).not.toHaveBeenCalled();
  });

  it('cancel() should set isOpen to false and navigate to /project', () => {
    component.isOpen = true;
    component.cancel();

    expect(component.isOpen).toBeFalse();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/project']);
  });

  it('goBack() should navigate to /project', () => {
    component.goBack();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/project']);
  });

  it('toggleDropdown should set and unset activeEnv', () => {
    component.ngOnInit();
    const env = { id: 'env1', name: 'Env 1' };

    component.toggleDropdown(env);
    expect(component.activeEnv).toBe(env);

    component.toggleDropdown(env);
    expect(component.activeEnv).toBeNull();
  });

  it('cancelAddUser should reset userForm and hide the add-user form', () => {
    component.ngOnInit();
    component.userForm.setValue({ name: 'Alice', email: 'a@x.com', role: 'admin' });
    component.showAddUserForm = true;

    component.cancelAddUser();

    expect(component.showAddUserForm).toBeFalse();
    expect(component.userForm.value).toEqual({ name: null, email: null, role: null });
  });

  describe('Resource Quota validation and parser helpers', () => {
    it('should parse to millicores correctly', () => {
      expect(component.parseToMillicores('625m')).toBe(625);
      expect(component.parseToMillicores('1.5')).toBe(1500);
      expect(component.parseToMillicores(2)).toBe(2000);
      expect(component.parseToMillicores(null)).toBe(0);
    });

    it('should parse to Gi correctly', () => {
      expect(component.parseToGi('10Gi')).toBe(10);
      expect(component.parseToGi('512Mi')).toBe(0.5);
      expect(component.parseToGi('1048576Ki')).toBe(1);
      expect(component.parseToGi(10)).toBe(10);
      expect(component.parseToGi(null)).toBe(0);
    });

    it('should extract correct UI units', () => {
      component.apiResourceQuotas = {
        allocatedLimits: {
          cpu: '10',
          memory: '20Gi',
          'ephemeral-storage': '50Gi',
          storage: '100Gi'
        }
      };
      expect(component.getCPUUnit()).toBe('vCPU');
      expect(component.getMemoryUnit()).toBe('Gi');
      expect(component.getEphemeralStorageUnit()).toBe('Gi');
      expect(component.getPersistentStorageUnit()).toBe('Gi');

      component.apiResourceQuotas = {
        allocatedLimits: {
          cpu: '1000m',
          memory: '2048Mi',
          'ephemeral-storage': '1024Mi',
          storage: '4096Mi'
        }
      };
      expect(component.getCPUUnit()).toBe('vCPU');
      expect(component.getMemoryUnit()).toBe('Mi');
      expect(component.getEphemeralStorageUnit()).toBe('Mi');
      expect(component.getPersistentStorageUnit()).toBe('Mi');
    });

    it('should convert units to display units correctly', () => {
      expect(component.toDisplayUnit('Gi')).toBe('GB');
      expect(component.toDisplayUnit('G')).toBe('GB');
      expect(component.toDisplayUnit('Mi')).toBe('MB');
      expect(component.toDisplayUnit('M')).toBe('MB');
      expect(component.toDisplayUnit('Ki')).toBe('KB');
      expect(component.toDisplayUnit('vCPU')).toBe('vCPU');
      expect(component.toDisplayUnit(null)).toBe('');
    });

    it('should return display units for resources', () => {
      component.apiResourceQuotas = {
        allocatedLimits: {
          cpu: '10',
          memory: '20Gi',
          'ephemeral-storage': '50Mi',
          storage: '100Gi'
        }
      };
      expect(component.getMemoryDisplayUnit()).toBe('GB');
      expect(component.getEphemeralStorageDisplayUnit()).toBe('MB');
      expect(component.getPersistentStorageDisplayUnit()).toBe('GB');
    });

    it('should validate minimum CPU quota limit', () => {
      component.apiResourceQuotas = {
        usedResources: { cpu: '625m' },
        allocatedLimits: { cpu: '10' } // vCPU
      };
      const control = { value: 1.0 } as any; // 1 vCPU
      const validator = component.minResourceQuotaValidator('cpu');
      
      // Minimum allowed = 625m + (625m * 1.1) = 1312.5m = 1.3125 vCPU
      let result = validator(control);
      expect(result).not.toBeNull();
      expect(result!['minQuota'].required).toBe(1.3125);
      expect(result!['minQuota'].current).toBe(0.625);
      expect(result!['minQuota'].unit).toBe('vCPU');

      control.value = 1.5;
      result = validator(control);
      expect(result).toBeNull();
    });

    it('should validate minimum memory quota limit', () => {
      component.apiResourceQuotas = {
        usedResources: { memory: '5Gi' },
        allocatedLimits: { memory: '20Gi' } // Gi
      };
      const control = { value: 10 } as any; // 10 Gi
      const validator = component.minResourceQuotaValidator('memory');

      // Minimum allowed = 5 + (5 * 1.1) = 10.5 Gi -> display unit is GB
      let result = validator(control);
      expect(result).not.toBeNull();
      expect(result!['minQuota'].required).toBe(10.5);
      expect(result!['minQuota'].current).toBe(5);
      expect(result!['minQuota'].unit).toBe('GB');

      control.value = 11;
      result = validator(control);
      expect(result).toBeNull();
    });

    it('should validate minimum persistent storage quota limit', () => {
      component.apiResourceQuotas = {
        usedResources: { storage: '10Gi' },
        allocatedLimits: { storage: '100Gi' }
      };
      const control = { value: 20 } as any;
      const validator = component.minResourceQuotaValidator('pvcStorage');

      // Minimum allowed = 10 + (10 * 1.1) = 21 Gi -> display unit is GB
      let result = validator(control);
      expect(result).not.toBeNull();
      expect(result!['minQuota'].required).toBe(21);
      expect(result!['minQuota'].current).toBe(10);
      expect(result!['minQuota'].unit).toBe('GB');

      control.value = 22;
      result = validator(control);
      expect(result).toBeNull();
    });

    it('should return correct current usage formatted strings', () => {
      component.apiResourceQuotas = {
        usedResources: {
          cpu: '625m',
          memory: '5Gi',
          storage: '10Gi'
        },
        allocatedLimits: {
          cpu: '10',
          memory: '20Gi',
          storage: '100Gi'
        }
      };

      expect(component.getCurrentCPUUsage()).toBe('0.63 vCPU');
      expect(component.getCurrentRAMUsage()).toBe('5 GB');
      expect(component.getCurrentPersistentStorageUsage()).toBe('10 GB');
    });

    it('should return correct Current Usage + Buffer formatted strings', () => {
      component.apiResourceQuotas = {
        usedResources: {
          cpu: '625m',
          memory: '5Gi',
          storage: '10Gi'
        },
        allocatedLimits: {
          cpu: '10',
          memory: '20Gi',
          storage: '100Gi'
        }
      };

      expect(component.getCPUBufferValue()).toBe('0.69 vCPU');
      expect(component.getRAMBufferValue()).toBe('5.5 GB');
      expect(component.getPersistentStorageBufferValue()).toBe('11 GB');
    });

    it('should return fallback "0 <unit>" when current usage is not present', () => {
      component.apiResourceQuotas = {
        usedResources: {},
        allocatedLimits: {
          cpu: '10',
          memory: '20Gi',
          storage: '100Gi'
        }
      };

      expect(component.getCurrentCPUUsage()).toBe('0 vCPU');
      expect(component.getCurrentRAMUsage()).toBe('0 GB');
      expect(component.getCurrentPersistentStorageUsage()).toBe('0 GB');
      expect(component.getCPUBufferValue()).toBe('0 vCPU');
      expect(component.getRAMBufferValue()).toBe('0 GB');
      expect(component.getPersistentStorageBufferValue()).toBe('0 GB');
    });

    it('should calculate correct percentages for markers', () => {
      component.resourceQuotaForm = new FormBuilder().group({
        cpuMaxPlatformLimit: ['10'],
        memoryMaxPlatformLimit: ['20'],
        pvcStorageMaxPlatformLimit: ['100']
      });

      component.apiResourceQuotas = {
        usedResources: {
          cpu: '1000m', // 1 vCPU out of 10 = 10%
          memory: '2Gi',  // 2 Gi out of 20 = 10%
          storage: '10Gi' // 10 Gi out of 100 = 10%
        },
        allocatedLimits: {
          cpu: '10',
          memory: '20Gi',
          storage: '100Gi'
        }
      };

      expect(component.getCurrentUsagePercent('cpu')).toBeCloseTo(10, 2);
      expect(component.getCurrentUsagePercent('memory')).toBeCloseTo(10, 2);
      expect(component.getCurrentUsagePercent('pvcStorage')).toBeCloseTo(10, 2);

      // min allowed = 1 + 1.1 = 2.1 vCPU out of 10 = 21%
      expect(component.getMinAllowedLimitPercent('cpu')).toBeCloseTo(21, 2);
      expect(component.getMinAllowedLimitPercent('memory')).toBeCloseTo(21, 2);
      expect(component.getMinAllowedLimitPercent('pvcStorage')).toBeCloseTo(21, 2);
    });

    it('should calculate correct minimum allowed limit values in UI units', () => {
      component.apiResourceQuotas = {
        usedResources: {
          cpu: '1000m', // 1 vCPU
          memory: '2Gi',  // 2 Gi
          storage: '10Gi' // 10 Gi
        },
        allocatedLimits: {
          cpu: '10',
          memory: '20Gi',
          storage: '100Gi'
        }
      };

      // min allowed = used + (used * 1.1)
      // CPU: 1 + 1.1 = 2.1 vCPU
      // Memory: 2 + 2.2 = 4.2 Gi
      // PVC: 10 + 11 = 21 Gi
      expect(component.getMinAllowedLimitValue('cpu')).toBeCloseTo(2.1, 2);
      expect(component.getMinAllowedLimitValue('memory')).toBeCloseTo(4.2, 2);
      expect(component.getMinAllowedLimitValue('pvcStorage')).toBeCloseTo(21, 2);
    });

    it('should clamp values below minimum and set minLimitViolated flag', () => {
      component.apiResourceQuotas = {
        usedResources: {
          cpu: '1000m', // 1 vCPU -> min allowed = 2.1
          memory: '2Gi',  // 2 Gi -> min allowed = 4.2
          storage: '10Gi' // 10 Gi -> min allowed = 21
        },
        allocatedLimits: {
          cpu: '10',
          memory: '20Gi',
          storage: '100Gi'
        }
      };

      component.setupResourceLimitClamping();

      // Attempt setting value below minimum allowed
      component.resourceQuotaForm.get('cpuMaxUserLimit')?.setValue(1.0);
      expect(component.minLimitViolated['cpu']).toBeTrue();
      expect(component.resourceQuotaForm.get('cpuMaxUserLimit')?.value).toBe(2.5);

      // Attempt setting value above minimum allowed
      component.resourceQuotaForm.get('cpuMaxUserLimit')?.setValue(5.0);
      expect(component.minLimitViolated['cpu']).toBeFalse();
    });
  });
});
