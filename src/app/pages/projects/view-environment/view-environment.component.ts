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
import { currentUsageFields, ENVIRONMENT_RESOURCE_TOOLTIPS, estimatedUsageFields, RegionOptions, userList, BUFFER_PERCENT } from '../../../core/constants/app.constants';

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
  BUFFER_PERCENT = BUFFER_PERCENT;
  apiResourceQuotas: any = null;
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
      cpuMaxUserLimit: ['', [Validators.required, this.minResourceQuotaValidator('cpu')]],
      memoryMaxPlatformLimit: [''],
      memoryMaxUserLimit: ['', [Validators.required, this.minResourceQuotaValidator('memory')]],
      pvcStorageMaxPlatformLimit: [''],
      pvcStorageMaxUserLimit: ['', [Validators.required, this.minResourceQuotaValidator('pvcStorage')]],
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
        this.apiResourceQuotas = res.data?.resourceQuotas || res.resourceQuotas;
        this.resourceQuotaForm.patchValue(res.data);
        this.resourceQuotaForm.disable();
        this.resourceQuotaForm.get('cpuMaxUserLimit')?.updateValueAndValidity();
        this.resourceQuotaForm.get('memoryMaxUserLimit')?.updateValueAndValidity();
        this.resourceQuotaForm.get('pvcStorageMaxUserLimit')?.updateValueAndValidity();
        this.setupResourceLimitClamping();
        // this.getPlanLimits(res.data);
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
      pvcStorageMaxUserLimit: this.resourceQuotaForm.value.pvcStorageMaxUserLimit
    };
    this.project.updateEnvironment(reqBody).subscribe((res: any) => {
      if (res && res.status && res.status.toLowerCase() === 'success') {
        this.toaster.success(res.message);
      } else {
        this.toaster.success(res?.message);
        if (res && res.data && res.data.name) {
          this.layoutActionService.setExtraTitle(res.data.name);
        }
      }
    });
    this.isGeneralEditMode = false;
  }

  saveResourceChanges() {
    if (this.resourceQuotaForm.invalid) {
      return;
    }
    const reqBody = {
      name: this.envName,
      id: this.envId,
      projectId: this.projectId,
      cpuMaxUserLimit: this.resourceQuotaForm.value.cpuMaxUserLimit,
      memoryMaxUserLimit: this.resourceQuotaForm.value.memoryMaxUserLimit,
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
  parseToMillicores(val: string | number | null | undefined): number {
    if (val == null || val === '') return 0;
    const str = String(val).trim();
    if (str.endsWith('m')) {
      return parseFloat(str.slice(0, -1));
    }
    const numericStr = str.replace(/vCPU/i, '').trim();
    return parseFloat(numericStr) * 1000;
  }

  parseToGi(val: string | number | null | undefined): number {
    if (val == null || val === '') return 0;
    const str = String(val).trim();
    if (str.endsWith('Gi') || str.endsWith('G')) {
      return parseFloat(str.replace(/Gi|G/gi, ''));
    }
    if (str.endsWith('Mi') || str.endsWith('M')) {
      return parseFloat(str.replace(/Mi|M/gi, '')) / 1024;
    }
    if (str.endsWith('Ki') || str.endsWith('K')) {
      return parseFloat(str.replace(/Ki|K/gi, '')) / (1024 * 1024);
    }
    return parseFloat(str);
  }

  getCPUUnit(): 'vCPU' | 'm' {
    const allocatedCpu = this.apiResourceQuotas?.allocatedLimits?.cpu;
    if (allocatedCpu && String(allocatedCpu).trim().endsWith('m')) {
      return 'm';
    }
    return 'vCPU';
  }

  getMemoryUnit(): 'Gi' | 'Mi' {
    const allocatedMemory = this.apiResourceQuotas?.allocatedLimits?.memory;
    if (allocatedMemory && String(allocatedMemory).trim().endsWith('Mi')) {
      return 'Mi';
    }
    return 'Gi';
  }

  getEphemeralStorageUnit(): 'Gi' | 'Mi' {
    const allocatedStorage = this.apiResourceQuotas?.allocatedLimits?.['ephemeral-storage'];
    if (allocatedStorage && String(allocatedStorage).trim().endsWith('Mi')) {
      return 'Mi';
    }
    return 'Gi';
  }

  getPersistentStorageUnit(): 'Gi' | 'Mi' {
    const allocatedStorage = this.apiResourceQuotas?.allocatedLimits?.storage;
    if (allocatedStorage && String(allocatedStorage).trim().endsWith('Mi')) {
      return 'Mi';
    }
    return 'Gi';
  }

  toDisplayUnit(unit: string | null | undefined): string {
    if (!unit) return '';
    const u = String(unit).trim();
    if (u === 'Gi' || u === 'G') return 'GB';
    if (u === 'Mi' || u === 'M') return 'MB';
    if (u === 'Ki' || u === 'K') return 'KB';
    return u;
  }

  getMemoryDisplayUnit(): string {
    return this.toDisplayUnit(this.getMemoryUnit());
  }

  getEphemeralStorageDisplayUnit(): string {
    return this.toDisplayUnit(this.getEphemeralStorageUnit());
  }

  getPersistentStorageDisplayUnit(): string {
    return this.toDisplayUnit(this.getPersistentStorageUnit());
  }

  getCurrentRAMUsage(): string {
    const raw = this.apiResourceQuotas?.usedResources?.memory;
    if (raw == null || raw === '') return `0 ${this.getMemoryDisplayUnit()}`;
    const uiUnit = this.getMemoryUnit();
    const usedInGi = this.parseToGi(raw);
    const value = uiUnit === 'Mi' ? usedInGi * 1024 : usedInGi;
    const formatted = Number.isInteger(value) ? value.toString() : parseFloat(value.toFixed(2)).toString();
    return `${formatted} ${this.getMemoryDisplayUnit()}`;
  }

  getCurrentCPUUsage(): string {
    const raw = this.apiResourceQuotas?.usedResources?.cpu;
    if (raw == null || raw === '') return `0 ${this.getCPUUnit()}`;
    const uiUnit = this.getCPUUnit();
    const usedInMillicores = this.parseToMillicores(raw);
    const value = uiUnit === 'm' ? usedInMillicores : usedInMillicores / 1000;
    const formatted = Number.isInteger(value) ? value.toString() : parseFloat(value.toFixed(2)).toString();
    return `${formatted} ${uiUnit}`;
  }

  getCurrentPersistentStorageUsage(): string {
    const raw = this.apiResourceQuotas?.usedResources?.storage;
    if (raw == null || raw === '') return `0 ${this.getPersistentStorageDisplayUnit()}`;
    const uiUnit = this.getPersistentStorageUnit();
    const usedInGi = this.parseToGi(raw);
    const value = uiUnit === 'Mi' ? usedInGi * 1024 : usedInGi;
    const formatted = Number.isInteger(value) ? value.toString() : parseFloat(value.toFixed(2)).toString();
    return `${formatted} ${this.getPersistentStorageDisplayUnit()}`;
  }

  getRAMBufferValue(): string {
    const raw = this.apiResourceQuotas?.usedResources?.memory;
    if (raw == null || raw === '') return `0 ${this.getMemoryDisplayUnit()}`;
    const uiUnit = this.getMemoryUnit();
    const usedInGi = this.parseToGi(raw);
    const bufferInGi = usedInGi * (this.BUFFER_PERCENT / 100);
    const value = uiUnit === 'Mi' ? bufferInGi * 1024 : bufferInGi;
    const formatted = Number.isInteger(value) ? value.toString() : parseFloat(value.toFixed(2)).toString();
    return `${formatted} ${this.getMemoryDisplayUnit()}`;
  }

  getCPUBufferValue(): string {
    const raw = this.apiResourceQuotas?.usedResources?.cpu;
    if (raw == null || raw === '') return `0 ${this.getCPUUnit()}`;
    const uiUnit = this.getCPUUnit();
    const usedInMillicores = this.parseToMillicores(raw);
    const bufferInMillicores = usedInMillicores * (this.BUFFER_PERCENT / 100);
    const value = uiUnit === 'm' ? bufferInMillicores : bufferInMillicores / 1000;
    const formatted = Number.isInteger(value) ? value.toString() : parseFloat(value.toFixed(2)).toString();
    return `${formatted} ${uiUnit}`;
  }

  getPersistentStorageBufferValue(): string {
    const raw = this.apiResourceQuotas?.usedResources?.storage;
    if (raw == null || raw === '') return `0 ${this.getPersistentStorageDisplayUnit()}`;
    const uiUnit = this.getPersistentStorageUnit();
    const usedInGi = this.parseToGi(raw);
    const bufferInGi = usedInGi * (this.BUFFER_PERCENT / 100);
    const value = uiUnit === 'Mi' ? bufferInGi * 1024 : bufferInGi;
    const formatted = Number.isInteger(value) ? value.toString() : parseFloat(value.toFixed(2)).toString();
    return `${formatted} ${this.getPersistentStorageDisplayUnit()}`;
  }

  getUserLimitPercent(resourceType: 'cpu' | 'memory' | 'pvcStorage'): number {
    const formKeyUser = resourceType === 'cpu'
      ? 'cpuMaxUserLimit'
      : resourceType === 'memory'
        ? 'memoryMaxUserLimit'
        : 'pvcStorageMaxUserLimit';

    const formKeyPlatform = resourceType === 'cpu'
      ? 'cpuMaxPlatformLimit'
      : resourceType === 'memory'
        ? 'memoryMaxPlatformLimit'
        : 'pvcStorageMaxPlatformLimit';

    const userVal = parseFloat(this.resourceQuotaForm?.get(formKeyUser)?.value) || 0;
    const maxPlatform = parseFloat(this.resourceQuotaForm?.get(formKeyPlatform)?.value) || 0;

    if (maxPlatform <= 0) return 0;
    const percent = (userVal / maxPlatform) * 100;
    return Math.max(0, Math.min(100, percent));
  }

  getSliderTrackBackground(resourceType: 'cpu' | 'memory' | 'pvcStorage'): string {
    const percent = this.getUserLimitPercent(resourceType);
    const color = resourceType === 'cpu'
      ? '#02B145'
      : resourceType === 'memory'
        ? '#0095FF'
        : '#FF8F0D';

    return `linear-gradient(to right, ${color} 0%, ${color} ${percent}%, #e9ecef ${percent}%, #e9ecef 100%)`;
  }

  getCurrentUsagePercent(resourceType: 'cpu' | 'memory' | 'pvcStorage'): number {
    if (!this.apiResourceQuotas?.usedResources) return 0;
    const bufferFactor = this.BUFFER_PERCENT / 100;

    if (resourceType === 'cpu') {
      const maxPlatform = parseFloat(this.resourceQuotaForm?.get('cpuMaxPlatformLimit')?.value) || 0;
      const uiUnit = this.getCPUUnit();
      const maxInMillicores = uiUnit === 'm' ? maxPlatform : maxPlatform * 1000;
      if (maxInMillicores <= 0) return 0;

      const usedInMillicores = this.parseToMillicores(this.apiResourceQuotas.usedResources.cpu);
      const percent = (usedInMillicores / maxInMillicores) * 100;
      return Math.max(0, Math.min(100, percent));
    } else {
      const formKey = resourceType === 'memory' ? 'memoryMaxPlatformLimit' : 'pvcStorageMaxPlatformLimit';
      const maxPlatform = parseFloat(this.resourceQuotaForm?.get(formKey)?.value) || 0;
      const uiUnit = resourceType === 'memory' ? this.getMemoryUnit() : this.getPersistentStorageUnit();
      const maxInGi = uiUnit === 'Mi' ? maxPlatform / 1024 : maxPlatform;
      if (maxInGi <= 0) return 0;

      const usedRaw = resourceType === 'memory'
        ? this.apiResourceQuotas.usedResources.memory
        : this.apiResourceQuotas.usedResources.storage;
      const usedInGi = this.parseToGi(usedRaw);
      const percent = (usedInGi / maxInGi) * 100;
      return Math.max(0, Math.min(100, percent));
    }
  }

  getMinAllowedLimitValue(resourceType: 'cpu' | 'memory' | 'pvcStorage'): number {
    if (!this.apiResourceQuotas?.usedResources) return 0;
    const bufferFactor = this.BUFFER_PERCENT / 100;

    if (resourceType === 'cpu') {
      const uiUnit = this.getCPUUnit();
      const usedInMillicores = this.parseToMillicores(this.apiResourceQuotas.usedResources.cpu);
      const minAllowedInMillicores = usedInMillicores + (usedInMillicores * bufferFactor);
      return uiUnit === 'm' ? minAllowedInMillicores : minAllowedInMillicores / 1000;
    } else {
      const uiUnit = resourceType === 'memory' ? this.getMemoryUnit() : this.getPersistentStorageUnit();
      const usedRaw = resourceType === 'memory'
        ? this.apiResourceQuotas.usedResources.memory
        : this.apiResourceQuotas.usedResources.storage;
      const usedInGi = this.parseToGi(usedRaw);
      const minAllowedInGi = usedInGi + (usedInGi * bufferFactor);
      return uiUnit === 'Mi' ? minAllowedInGi * 1024 : minAllowedInGi;
    }
  }

  getMinAllowedLimitPercent(resourceType: 'cpu' | 'memory' | 'pvcStorage'): number {
    if (!this.apiResourceQuotas?.usedResources) return 0;
    const bufferFactor = this.BUFFER_PERCENT / 100;

    if (resourceType === 'cpu') {
      const maxPlatform = parseFloat(this.resourceQuotaForm?.get('cpuMaxPlatformLimit')?.value) || 0;
      const uiUnit = this.getCPUUnit();
      const maxInMillicores = uiUnit === 'm' ? maxPlatform : maxPlatform * 1000;
      if (maxInMillicores <= 0) return 0;

      const usedInMillicores = this.parseToMillicores(this.apiResourceQuotas.usedResources.cpu);
      const minAllowedInMillicores = usedInMillicores + (usedInMillicores * bufferFactor);
      const percent = (minAllowedInMillicores / maxInMillicores) * 100;
      return Math.max(0, Math.min(100, percent));
    } else {
      const formKey = resourceType === 'memory' ? 'memoryMaxPlatformLimit' : 'pvcStorageMaxPlatformLimit';
      const maxPlatform = parseFloat(this.resourceQuotaForm?.get(formKey)?.value) || 0;
      const uiUnit = resourceType === 'memory' ? this.getMemoryUnit() : this.getPersistentStorageUnit();
      const maxInGi = uiUnit === 'Mi' ? maxPlatform / 1024 : maxPlatform;
      if (maxInGi <= 0) return 0;

      const usedRaw = resourceType === 'memory'
        ? this.apiResourceQuotas.usedResources.memory
        : this.apiResourceQuotas.usedResources.storage;
      const usedInGi = this.parseToGi(usedRaw);
      const minAllowedInGi = usedInGi + (usedInGi * bufferFactor);
      const percent = (minAllowedInGi / maxInGi) * 100;
      return Math.max(0, Math.min(100, percent));
    }
  }

  minResourceQuotaValidator = (resourceType: 'cpu' | 'memory' |  'pvcStorage'): ValidatorFn => {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!this.apiResourceQuotas || control.value == null || control.value === '') {
        return null;
      }

      const usedResources = this.apiResourceQuotas.usedResources;
      if (!usedResources) {
        return null;
      }

      const bufferFactor = this.BUFFER_PERCENT / 100;

      if (resourceType === 'cpu') {
        const usedVal = usedResources.cpu;
        const usedInMillicores = this.parseToMillicores(usedVal);
        const buffer = usedInMillicores * bufferFactor;
        const minAllowed = usedInMillicores + buffer;

        const uiUnit = this.getCPUUnit();
        const controlValInMillicores = uiUnit === 'm'
          ? parseFloat(control.value)
          : parseFloat(control.value) * 1000;

        if (controlValInMillicores < minAllowed) {
          const requiredInUIUnit = uiUnit === 'm' ? minAllowed : minAllowed / 1000;
          const currentInUIUnit = uiUnit === 'm' ? usedInMillicores : usedInMillicores / 1000;
          return { minQuota: { required: requiredInUIUnit, current: currentInUIUnit, unit: uiUnit } };
        }
      } else {
        let usedVal = '';
        let uiUnit: 'Gi' | 'Mi' = 'Gi';

        if (resourceType === 'memory') {
          usedVal = usedResources.memory;
          uiUnit = this.getMemoryUnit();
        } 
         else if (resourceType === 'pvcStorage') {
          usedVal = usedResources.storage;
          uiUnit = this.getPersistentStorageUnit();
        }

        const usedInGi = this.parseToGi(usedVal);
        const buffer = usedInGi * bufferFactor;
        const minAllowed = usedInGi + buffer;

        const controlValInGi = uiUnit === 'Mi'
          ? parseFloat(control.value) / 1024
          : parseFloat(control.value);

        if (controlValInGi < minAllowed) {
          const requiredInUIUnit = uiUnit === 'Mi' ? minAllowed * 1024 : minAllowed;
          const currentInUIUnit = uiUnit === 'Mi' ? usedInGi * 1024 : usedInGi;
          return { minQuota: { required: requiredInUIUnit, current: currentInUIUnit, unit: this.toDisplayUnit(uiUnit) } };
        }
      }

      return null;
    };
  }

  cancelGeneralEdit() {
    this.isGeneralEditMode = false;
    this.environmentForm.patchValue({
      name: this.envName,
      region: this.region,
    });
  }

  minLimitViolated: { [key: string]: boolean } = {
    memory: false,
    cpu: false,
    pvcStorage: false
  };

  setupResourceLimitClamping() {
    const limits: Array<{ controlName: string; resourceType: 'cpu' | 'memory' | 'pvcStorage' }> = [
      { controlName: 'memoryMaxUserLimit', resourceType: 'memory' },
      { controlName: 'cpuMaxUserLimit', resourceType: 'cpu' },
      { controlName: 'pvcStorageMaxUserLimit', resourceType: 'pvcStorage' }
    ];

    limits.forEach(({ controlName, resourceType }) => {
      const control = this.resourceQuotaForm.get(controlName);
      if (!control) return;

      control.valueChanges
        .pipe(takeUntil(this.destroy$))
        .subscribe((val) => {
          if (val == null || val === '') return;
          const minAllowed = this.getMinAllowedLimitValue(resourceType);
          const numVal = parseFloat(val);
          if (!isNaN(numVal) && minAllowed > 0 && numVal <= minAllowed) {
            const formatted = resourceType === 'cpu'
              ? Math.ceil(minAllowed * 2) / 2
              : Math.ceil(minAllowed);
            if (numVal < minAllowed) {
              this.minLimitViolated[resourceType] = true;
              control.setValue(formatted, { emitEvent: false });
            }
          } else if (!isNaN(numVal) && numVal > minAllowed) {
            this.minLimitViolated[resourceType] = false;
          }
        });
    });
  }

  cancelResourceEdit(){
    this.isResourceEditMode = false;
    this.minLimitViolated = { memory: false, cpu: false, pvcStorage: false };
    this.resourceQuotaForm.disable();
    // Reset form to original values
    this.project.getEnvironmentById(this.projectId, this.envId).subscribe((res: any) => {
      if (res.status === 'Success') {
        this.apiResourceQuotas = res.data?.resourceQuotas || res.resourceQuotas;
        this.resourceQuotaForm.patchValue(res.data);
        this.resourceQuotaForm.get('cpuMaxUserLimit')?.updateValueAndValidity();
        this.resourceQuotaForm.get('memoryMaxUserLimit')?.updateValueAndValidity();
        this.resourceQuotaForm.get('pvcStorageMaxUserLimit')?.updateValueAndValidity();
      }
    });
  }
}
