import { Component, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { ProjectsService } from '../projects.service';
import { SharedService } from '../../../shared/services/shared.service';
import {
  CardGroupComponent, CardComponent, CardBodyComponent, AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective,
  TooltipDirective
} from '@coreui/angular';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterModule } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Preferencedata } from '../../../core/constants/preference-data.constant';
import { Integrations } from '../../../core/constants/integrations.constant';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { LayoutActionService } from '../../../shared/services/layout-action.service';
import { ConfirmationModalComponent } from '../../../shared/components/modal/confirmation-modal/confirmation-modal.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { PermissionService } from '../../../shared/services/permission.service';
import { currentUsageFields, ENVIRONMENT_RESOURCE_TOOLTIPS, estimatedUsageFields, RegionOptions, userList } from '../../../core/constants/app.constants';

@Component({
  selector: 'app-view-environment',
  standalone: true,
  imports: [RouterModule, ReactiveFormsModule, CommonModule, CardGroupComponent, CardComponent, CardBodyComponent,
    AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective, TooltipDirective, RouterLink],
  providers: [ProjectsService],
  templateUrl: './view-environment.component.html',
  styleUrl: './view-environment.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  encapsulation: ViewEncapsulation.None
})
export class ViewEnvironmentComponent implements OnInit, OnDestroy {
  environmentForm!: FormGroup;
  tableTheme = 'ag-theme-alpine';
  isOpen: boolean = false;
  projectName: string = '';
  projectId: string = '';
  envId: string = '';
  regionOptions = RegionOptions;
  envName: string = '';
  region: string = '';

  generalSettingForm!: FormGroup;
  emailIDForm!: FormGroup;
  usageForm!: FormGroup;
  preferencesForm!: FormGroup;
  userForm!: FormGroup;
  resourceQuotaForm !: FormGroup;

  isGeneralEditMode = false;
  isResourceEditMode = false;
  showAddUserForm = false;
  activeEnv: any = null;

  minRAMAllowed = 0;
  minCPUAllowed = 0;
  minTempStorageAllowed = 0;
  minPVCStorageAllowed = 0;

  currentRAMUsage = 0;
  currentCPUUsage = 0;
  currentTempStorageUsage = 0;
  currentPVCStorageUsage = 0;

  currentUsageFields = currentUsageFields;
  estimatedUsageFields = estimatedUsageFields;
  environmentResourceTooltips = ENVIRONMENT_RESOURCE_TOOLTIPS;
  userList = userList;
  integrations = Integrations;
  environments = [{ name: '', resourceLimit: '', members: 1 }];
  preferenceData = Preferencedata;
  newUser = { name: '', email: '' };

  currentUsageData: any = [];

  estimatedUsageData: any = [];

  get currentUsageTotal(): string {
    const total = this.currentUsageData.reduce((sum: number, item: any) => {
      const cost = parseFloat(item.totalCost ?? 0);
      return sum + (isNaN(cost) ? 0 : cost);
    }, 0);

    return total.toFixed(2);
  }

  get estimatedUsageTotal() {
    const total = this.estimatedUsageData.reduce((sum: number, item: any) => {
      const cost = parseFloat(item.totalCost ?? 0);
      return sum + (isNaN(cost) ? 0 : cost);
    }, 0);

    return total.toFixed(2);
  }
  private destroy$ = new Subject<void>();
  isBusiness: boolean = false;

  resourceQuotas: any[] = [];

  constructor(
    private fb: FormBuilder, private project: ProjectsService, private shared: SharedService,
    private toaster: ToastrService, private router: Router, private route: ActivatedRoute,
    private layoutActionService: LayoutActionService, private modalService: NgbModal,
    public permissionService: PermissionService) {

    //this.tableTheme = this.shared.getCookie('theme');
    this.tableTheme = localStorage.getItem('theme-default') || 'ag-theme-alpine';
    this.isOpen = true;
    //const storedValue = this.shared.getCookie('project');
    const storedValue = localStorage.getItem('project');
    if (storedValue) {
      this.projectName = JSON.parse(storedValue).name;
      this.projectId = JSON.parse(storedValue).id;
    }
    this.resourceQuotas = JSON.parse(localStorage.getItem('resourceUsage') || '[]');
  }

  ngOnInit(): void {

    this.shared.user$.subscribe((user: any) => {
      this.isBusiness = user?.owner !== 'nimbuz';
    });

    this.route.queryParams.subscribe(params => {
      const envName = params['envName'] || 'default';
      const region = params['region'] || this.regionOptions[0].name;
      const envId = params['envId'] || '';
      const projectId = params['projectId'] || '';

      this.envName = envName;
      this.region = region;
      this.envId = envId;
      this.projectId = projectId;

      this.environmentForm = this.fb.group({
        project: [{ value: this.projectName, disabled: true }],
        name: [envName, [this.shared.isValidName(), Validators.maxLength(50)]],
        region: [region]
      });
    });

    this.emailIDForm = this.fb.group({
      rules: this.fb.array([]),
    });
    this.addEmail();

    this.preferencesForm = this.fb.group({
      usage: [this.preferenceData.usage],
      billing: [this.preferenceData.billing],
      deployments: [this.preferenceData.deployments],
      errors: [this.preferenceData.errors]
    });

    this.userForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      role: ['', Validators.required]
    });

    this.resourceQuotaForm = this.fb.group({
      cpuMaxPlatformLimit: [''],
      cpuMaxUserLimit: [''],
      ephemeralStorageMaxPlatformLimit: [''],
      ephemeralStorageMaxUserLimit: [''],
      memoryMaxPlatformLimit: [''],
      memoryMaxUserLimit: [''],
      pvcStorageMaxPlatformLimit: [''],
      pvcStorageMaxUserLimit: [''],
    });

    const now = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);

    // const req = {
    //   fromTimestamp: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0)).toISOString(),
    //   toTimestamp: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999)).toISOString(),
    //   userId: localStorage.getItem('userId')
    // };
    // if (req) {
    //   this.project.getUsageCost(req).subscribe((res: any) => {
    //     this.currentUsageData = (res.data?.usage || []).map((item: any) => {
    //       const hours = parseFloat(item.usageHours) || 0;
    //       const cost = parseFloat(item.totalCost) || 0;

    //       return {
    //         ...item,
    //         hoursFormatted: `${hours.toFixed(2)} hours`,
    //         costFormatted: `$${cost.toFixed(2)}`
    //       };
    //     });
    //     this.estimatedUsageData = (res.data?.estimatedUsage || []).map((item: any) => {
    //       const hours = parseFloat(item.usageHours) || 0;
    //       const cost = parseFloat(item.estimatedCost) || 0;

    //       return {
    //         ...item,
    //         hoursFormatted: `${hours.toFixed(2)} hours`,
    //         costFormatted: `$${cost.toFixed(2)}`
    //       };
    //     });
    //   })
    // }
    this.project.getEnvironmentById(this.projectId, this.envId).subscribe((res: any) => {
      if (res.status === 'Success') {
        // this.envName = res.data.name;
        this.layoutActionService.setExtraTitle(res.data.name);
        this.resourceQuotaForm.patchValue(res.data);
        this.resourceQuotaForm.disable();
        // this.getPlanLimits(res.data);
        this.loadResourceUsage();
      }
    });

    this.layoutActionService.actionClick$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.onLayoutButtonClick();
      });

    // this.getPlanLimits();
  }

  cancel() {
    this.isOpen = false;
    this.router.navigate(['/project']);
  }
  goBack() {
    this.router.navigate(['/project']);
  }

  saveEnvChanges() {
    this.envName = this.environmentForm.get('name')?.value || '';
    const reqBody = {
      name: this.envName,
      id: this.envId,
      projectId: this.projectId,
      cpuMaxUserLimit: this.resourceQuotaForm.value.cpuMaxUserLimit,
      memoryMaxUserLimit: this.resourceQuotaForm.value.memoryMaxUserLimit,
      ephemeralStorageMaxUserLimit: this.resourceQuotaForm.value.ephemeralStorageMaxUserLimit,
      pvcStorageMaxUserLimit: this.resourceQuotaForm.value.pvcStorageMaxUserLimit
    };
    this.project.updateEnvironment(reqBody).subscribe((res: any) => {
      if (res.status.toLowerCase() === 'success') {
        this.toaster.success(res.message);
      } else {
        this.toaster.success(res.message);
        this.layoutActionService.setExtraTitle(res.data.name);
      }
    });
    this.isGeneralEditMode = false;
  }

  saveResourceChanges() {
    this.resourceQuotaForm.markAllAsTouched();
    if (this.resourceQuotaForm.invalid) {
      return;
    }
    const reqBody = {
      name: this.envName,
      id: this.envId,
      projectId: this.projectId,
      cpuMaxUserLimit: this.resourceQuotaForm.value.cpuMaxUserLimit,
      memoryMaxUserLimit: this.resourceQuotaForm.value.memoryMaxUserLimit,
      ephemeralStorageMaxUserLimit: this.resourceQuotaForm.value.ephemeralStorageMaxUserLimit,
      pvcStorageMaxUserLimit: this.resourceQuotaForm.value.pvcStorageMaxUserLimit
    };
    this.project.updateEnvironment(reqBody).subscribe((res: any) => {
      if (res.status.toLowerCase() === 'success') {
        this.toaster.success('Resource limits updated successfully');
      } else {
        this.toaster.error(res.message);
      }
    });
    this.isResourceEditMode = false;
    this.resourceQuotaForm.disable();
  }

  toggleGeneralEditMode() {
    this.isGeneralEditMode = !this.isGeneralEditMode;
  }

  toggleResourceEditMode() {
    this.isResourceEditMode = !this.isResourceEditMode;

    if (this.isResourceEditMode) {
      this.resourceQuotaForm.enable();
    } else {
      this.resourceQuotaForm.disable();
    }
  }

  toggleAddUserForm() {
    this.showAddUserForm = !this.showAddUserForm;
  }


  get rulesFormArray(): FormArray {
    return this.emailIDForm.get('rules') as FormArray;
  }

  createRule(): FormGroup {
    return this.fb.group({
      emailID: ['', Validators.required]
    });
  }

  addUser() {
    if (this.userForm.valid) {
      this.userList.push({ ...this.userForm.value });
      this.userForm.reset();
      this.showAddUserForm = false;
    } else {
      this.userForm.markAllAsTouched();
    }
  }

  toggleDropdown(env: any) {
    this.activeEnv = this.activeEnv === env ? null : env;
  }

  cancelAddUser() {
    this.userForm.reset();
    this.showAddUserForm = false;
  }

  addEmail(): void {
    this.rulesFormArray.push(this.createRule());
  }

  removeEmail(index: number): void {
    this.rulesFormArray.removeAt(index);
  }

  onLayoutButtonClick() {
    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.selectedItem = 'Environment';
    modalRef.componentInstance.message = 'Are you sure you want to proceed?';

    modalRef.componentInstance.requireConfirmation = true;
    modalRef.componentInstance.confirmationWord = this.envName || '';

    modalRef.result.then(
      (result) => {
        if (result) {
          this.project.deleteEnvironment(this.projectId, this.envId).subscribe((res: any) => {
            if (res.status === 'Success') {
              this.toaster.success(res.message);
              localStorage.removeItem('environment');
              this.router.navigate(['/projects']);
            }
          });
        } else {
          console.log('Cancelled delete environment!');
        }
      });
  }

  // getPlanLimits(data: any) {
  //   this.resourceQuotaForm.get('cpu.current_cpu')?.setValue(cpu.default_limit);
  //     this.resourceQuotaForm.get('cpu.min_cpu')?.setValue(0);
  //     this.resourceQuotaForm.get('cpu.max_cpu')?.setValue(data.cpuMaxPlatformLimit);
  //     this.resourceQuotaForm.get('cpu.unit')?.setValue(cpu.unit);
  //     this.resourceQuotaForm.get('ram.current_ram')?.setValue(ram.default_limit);
  //     this.resourceQuotaForm.get('ram.min_ram')?.setValue(0);
  //     this.resourceQuotaForm.get('ram.max_ram')?.setValue(ram.max_limit);
  //     this.resourceQuotaForm.get('ram.unit')?.setValue(ram.unit);
  //     this.resourceQuotaForm.get('storage.current_storage')?.patchValue(ephemeralStorage.default_limit);
  //     this.resourceQuotaForm.get('storage.min_storage')?.patchValue(0);
  //     this.resourceQuotaForm.get('storage.max_storage')?.patchValue(data.ephemeralStorageMaxPlatformLimit);
  //     this.resourceQuotaForm.get('storage.unit')?.setValue(ephemeralStorage.unit);
  // }

  getUsagePercent(item: any): number {
    return Math.min((item.current_usage / item.max_limit) * 100, 100);
  }

  getBarColor(item: any): string {
    const percent = this.getUsagePercent(item);
    if (percent < 60) return '#198754';
    if (percent < 85) return '#ffc107';
    return '#dc3545';
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.layoutActionService.clearExtraTitle();
  }
  getCurrentUsage(resourceType: string): number {
    const quota = this.resourceQuotas?.find(
      (r: any) => r.resource_type.toLowerCase() === resourceType.toLowerCase() ||
        (resourceType === 'ephemeral_storage' && r.resource_type === 'ephemeral storage') ||
        (resourceType === 'pvc_storage' && (r.resource_type === 'pvc' || r.resource_type === 'pvc_storage' || r.resource_type === 'persistent_storage'))
    );
    if (!quota) return 0;
    const value = quota.current_usage !== undefined ? quota.current_usage : (quota.used !== undefined ? quota.used : 0);
    // If the resource is RAM and the unit is MB or mb or MiB, divide by 1024 to convert to GB
    if (resourceType === 'ram' && (value > 100 || (quota.unit && (quota.unit.toLowerCase() === 'mb' || quota.unit.toLowerCase() === 'mib')))) {
      return value / 1024;
    }
    return value;
  }

  onSliderInput(controlName: string, event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const value = parseFloat(inputElement.value);
    const control = this.resourceQuotaForm.get(controlName);
    if (control) {
      control.setValue(value);
      control.markAsDirty();
      control.markAsTouched();
    }
  }

  getResourceUnit(resourceName: string): string {
    if (resourceName === 'CPU') return 'vCPU';
    return 'GB';
  }

  loadResourceUsage(): void {
    if (!this.envId) return;
    this.project.getResourceUsage(this.envId).subscribe({
      next: (res: any) => {
        if (res && res.data) {
          this.resourceQuotas = res.data;
          localStorage.setItem('resourceUsage', JSON.stringify(res.data));
        } else {
          this.resourceQuotas = JSON.parse(localStorage.getItem('resourceUsage') || '[]');
        }
        this.calculateMinAllowedQuotas();
      },
      error: () => {
        this.resourceQuotas = JSON.parse(localStorage.getItem('resourceUsage') || '[]');
        this.calculateMinAllowedQuotas();
      }
    });
  }

  minQuotaValidator(minLimitGetter: () => number, resourceName: string): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (control.value === null || control.value === undefined || control.value === '') {
        return null;
      }
      const val = parseFloat(control.value);
      const minVal = minLimitGetter();
      if (val < minVal) {
        return {
          minQuota: {
            required: minVal,
            actual: val,
            message: `The quota cannot be reduced below the minimum required value (${minVal} ${this.getResourceUnit(resourceName)}) to ensure sufficient capacity for rolling upgrades.`
          }
        };
      }
      return null;
    };
  }

  calculateMinAllowedQuotas(): void {
    this.currentRAMUsage = this.getCurrentUsage('RAM');
    this.currentCPUUsage = this.getCurrentUsage('CPU');
    this.currentTempStorageUsage = this.getCurrentUsage('ephemeral_storage');
    this.currentPVCStorageUsage = this.getCurrentUsage('pvc_storage');

    this.minRAMAllowed = parseFloat((this.currentRAMUsage * 1.1).toFixed(2));
    this.minCPUAllowed = parseFloat((this.currentCPUUsage * 1.1).toFixed(2));
    this.minTempStorageAllowed = parseFloat((this.currentTempStorageUsage * 1.1).toFixed(2));
    this.minPVCStorageAllowed = parseFloat((this.currentPVCStorageUsage * 1.1).toFixed(2));

    this.updateValidators();
  }

  updateValidators(): void {
    const memoryControl = this.resourceQuotaForm.get('memoryMaxUserLimit');
    const cpuControl = this.resourceQuotaForm.get('cpuMaxUserLimit');
    const ephemeralControl = this.resourceQuotaForm.get('ephemeralStorageMaxUserLimit');
    const pvcControl = this.resourceQuotaForm.get('pvcStorageMaxUserLimit');

    if (memoryControl) {
      memoryControl.setValidators([this.minQuotaValidator(() => this.minRAMAllowed, 'RAM')]);
      memoryControl.updateValueAndValidity({ emitEvent: false });
    }
    if (cpuControl) {
      cpuControl.setValidators([this.minQuotaValidator(() => this.minCPUAllowed, 'CPU')]);
      cpuControl.updateValueAndValidity({ emitEvent: false });
    }
    if (ephemeralControl) {
      ephemeralControl.setValidators([this.minQuotaValidator(() => this.minTempStorageAllowed, 'Temporary Storage')]);
      ephemeralControl.updateValueAndValidity({ emitEvent: false });
    }
    if (pvcControl) {
      pvcControl.setValidators([this.minQuotaValidator(() => this.minPVCStorageAllowed, 'Persistent Storage')]);
      pvcControl.updateValueAndValidity({ emitEvent: false });
    }
  }

  cancelGeneralEdit() {
    this.isGeneralEditMode = false;
    this.environmentForm.patchValue({
      name: this.envName,
      region: this.region,
    });
  }

  cancelResourceEdit() {
    this.isResourceEditMode = false;
    this.resourceQuotaForm.disable();
    // Reset form to original values
    this.project.getEnvironmentById(this.projectId, this.envId).subscribe((res: any) => {
      if (res.status === 'Success') {
        this.resourceQuotaForm.patchValue(res.data);
        this.loadResourceUsage();
      }
    });
  }
}
