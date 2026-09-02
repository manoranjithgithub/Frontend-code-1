import { AfterViewInit, ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ViewChild, ViewEncapsulation } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import {
  AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective,
  CalloutComponent,
  FormCheckComponent,
  AlertComponent,
  TooltipDirective
} from '@coreui/angular';
import { CommonModule, ViewportScroller } from '@angular/common';
import { SharedService } from '../../../shared/services/shared.service';
import { DeploymentsService } from '../deployment.service';
import { ToastrService } from 'ngx-toastr';
import {
  DEPLOYMENT_TYPES,
  DeploymentReleaseStatus
} from '../../../shared/constants/nimbuz.constant';
import { ModalComponent } from '../../../shared/components/model/model.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationModalComponent } from '../../../shared/components/modal/confirmation-modal/confirmation-modal.component';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { NgbPopoverModule } from '@ng-bootstrap/ng-bootstrap';
import { concatMap, tap } from 'rxjs';
import { PermissionService } from '../../../shared/services/permission.service';
@Component({
  selector: 'app-deployment-settings',
  standalone: true,
  imports: [AccordionComponent,
    AccordionItemComponent,
    TemplateIdDirective, ModalComponent,
    AccordionButtonDirective, ReactiveFormsModule, CommonModule, CalloutComponent,
    FormCheckComponent, FormsModule, TooltipDirective, AlertComponent, MatIconModule, NgbPopoverModule],
  templateUrl: './deployment-settings.component.html',
  styleUrl: './deployment-settings.component.scss',
  providers: [DeploymentsService],
  encapsulation: ViewEncapsulation.None
})
export class DeploymentSettingsComponent implements OnInit, AfterViewInit, OnChanges {
  domainValue = '3.15.124.155';


  @Output() closeModalEvent = new EventEmitter<void>();
  @Output() saveSuccess = new EventEmitter<void>();
  generalSettingsForm !: FormGroup;
  sourceSettingsForm!: FormGroup;
  networkSettingsForm !: FormGroup;
  buildSettingsForm !: FormGroup;
  deploySettingsForm !: FormGroup;
  @Input() deploymentdetails: any;
  isGenerateDomain: boolean = false;
  isCustomDomain: boolean = false;
  deploymentId: string = '';
  showAuthenticationData: any;

  zipUpload: boolean = false;
  vcsDeploy: boolean = false;
  allowedFileTypes: string[] = ['.zip', '.tar'];
  fileError: string = '';
  selectedFile: File | null = null;
  serviceList: any;

  type = DEPLOYMENT_TYPES;
  showAuthentication = false;
  hide = true;
  isHostDisabled = true;
  isView: boolean = false;
  showCustomDnsHost: boolean = false;
  storageValidation: string = 'Enter in unit: Gi';
  cpuQuota: any = 0;
  ramQuota: any = 0;
  ephemeralQuota: any = 0;
  ephemeralExhausted: boolean = false;
  cpuExhausted: boolean = false;
  ramExhausted: boolean = false;
  resources: any[] = [];
  branches: string[] = [];
  selectedResource: any;
  resourceAllocationDetails: any;
  fileUploadedSuccessfully: boolean = false;

  overprovisioned: boolean = false;
  underprovisioned: boolean = false;
  isGeneralSettingsChanged = false;
  isSourceSettingsChanged = false;
  generalcurrentValues: any;
  sourcecurrentValues: any;

  @ViewChild('confirmationModel') private confirmationModel!: ModalComponent;


  public confirmationConfig: any = {
    modalTitle: '',
    width: '500px',
    hideDismissButton: () => true,
    hideCloseButton: () => true,
  };
  customDnsHost = new FormControl;
  ingressDomain: string = '';
 @Input() currentStatus: string = '';
 @Input() lastReleaseStatus: string = '';

  @Input() forceDisable: boolean = false;
  
  freezeAddNewData: boolean = false;
  isBuilding: boolean = false;
  isStopped: boolean = false;
  public formDisabled: boolean = false;
  isEditBlocked = false;
editBlockedMessage = '';
  endpointStatus: string = '';
  s3FileKey: string = '';
  isAutoScaleEnabled: boolean = false;

  constructor(private fb: FormBuilder, private sharedService: SharedService, private deploymentService: DeploymentsService,
    private toaster: ToastrService, private modalService: NgbModal, private route: Router, private ac: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private viewportScroller: ViewportScroller, public permissionService: PermissionService
  ) {

  }
  private checkEditBlockedState(): void {
  const applicationStatus = String(this.currentStatus || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ');

  const releaseStatus = String(this.lastReleaseStatus || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ');

  this.isEditBlocked = false;
  this.editBlockedMessage = '';

  console.log('EDIT BLOCK CHECK:', {
    applicationStatus,
    releaseStatus,
    currentStatus: this.currentStatus,
    lastReleaseStatus: this.lastReleaseStatus
  });

  /*
   * BUILDING
   * Existing fieldset behavior will disable the complete form.
   * Do not change that behavior here.
   */

  /*
   * NOT AVAILABLE + BUILD FAILURE
   */
  const buildFailedStatuses = [
    String(DeploymentReleaseStatus.BuildFailed).toLowerCase(),
    String(DeploymentReleaseStatus.BuildTimeout).toLowerCase(),
    String(DeploymentReleaseStatus.Cancelled).toLowerCase(),

    // fallback values in case backend sends these strings
    'build failed',
    'build timeout',
    'cancelled',
    'failed'
  ].map(status =>
    status.trim().toLowerCase().replace(/[_-]/g, ' ').replace(/\s+/g, ' ')
  );

  /*
   * NOT AVAILABLE + DEPLOY FAILURE
   */
  const deployFailedStatuses = [
    String(DeploymentReleaseStatus.DeployFailed).toLowerCase(),
    String(DeploymentReleaseStatus.DeployTimeout).toLowerCase(),
    String(DeploymentReleaseStatus.CreateJobFailed).toLowerCase(),

    // fallback values in case backend sends these strings
    'deploy failed',
    'deploy timeout',
    'create job failed'
  ].map(status =>
    status.trim().toLowerCase().replace(/[_-]/g, ' ').replace(/\s+/g, ' ')
  );

  if (
    applicationStatus === 'not available' &&
    buildFailedStatuses.includes(releaseStatus)
  ) {
    this.isEditBlocked = true;
    this.editBlockedMessage =
      'No successful build found. Please redeploy the application first.';
    return;
  }

  if (
    applicationStatus === 'not available' &&
    deployFailedStatuses.includes(releaseStatus)
  ) {
    this.isEditBlocked = true;
    this.editBlockedMessage =
      'An issue occurred during deployment. We’ll get back to you shortly. Please try redeploying after some time.';
    return;
  }
}
  get isFailedZipDeployment(): boolean {
    const appStatus = String(this.currentStatus || this.deploymentdetails?.status || '')
      .trim()
      .toLowerCase()
      .replace(/[_-]/g, ' ')
      .replace(/\s+/g, ' ');

    const releaseStatus = String(this.lastReleaseStatus || '')
      .trim()
      .toLowerCase()
      .replace(/[_-]/g, ' ')
      .replace(/\s+/g, ' ');

    const isZipSource = this.zipUpload || this.sourceSettingsForm?.get('type')?.value === 'file';
    const isAppNotAvailable = appStatus === 'not available' || appStatus === 'notavailable';

    const failedStatuses = [
      String(DeploymentReleaseStatus.DeployFailed).toLowerCase(),
      String(DeploymentReleaseStatus.DeployTimeout).toLowerCase(),
      String(DeploymentReleaseStatus.CreateJobFailed).toLowerCase(),
      String(DeploymentReleaseStatus.BuildFailed).toLowerCase(),
      String(DeploymentReleaseStatus.BuildTimeout).toLowerCase(),
      String(DeploymentReleaseStatus.Cancelled).toLowerCase(),
      String(DeploymentReleaseStatus.Failed).toLowerCase(),
      'deploy failed',
      'deploy timeout',
      'create job failed',
      'deployfailed',
      'build failed',
      'build timeout',
      'cancelled',
      'failed'
    ].map(s => s.trim().toLowerCase().replace(/[_-]/g, ' ').replace(/\s+/g, ' '));

    const isReleaseFailed = failedStatuses.includes(releaseStatus);

    return isZipSource && isAppNotAvailable && isReleaseFailed;
  }

  private updateEditBlockedFields(): void {

  // Build-related fields in Source section
  const buildSourceFields = [
    'type',
    'provider',
    'branchName',
    'repoUrl',
    'fileInput',
    'fileName'
  ];

  // Build-related fields in General section
  const buildGeneralFields = [
    'folderPath',
    'dockerFileName'
  ];

  this.sourceSettingsForm
    ?.get('type')
    ?.disable({ emitEvent: false });
 
  this.sourceSettingsForm
    ?.get('fileName')
    ?.disable({ emitEvent: false });
    
  buildSourceFields.forEach(fieldName => {
    const control = this.sourceSettingsForm?.get(fieldName);

    if (control) {
      control.enable({ emitEvent: false });

      if (this.isEditBlocked) {
        if (this.isFailedZipDeployment && (fieldName === 'fileInput' || fieldName === 'fileName')) {
          control.enable({ emitEvent: false });
        } else {
          control.disable({ emitEvent: false });
        }
      }
    }
  });

  buildGeneralFields.forEach(fieldName => {
    const control = this.generalSettingsForm?.get(fieldName);

    if (control) {
      control.enable({ emitEvent: false });

      if (this.isEditBlocked) {
        control.disable({ emitEvent: false });
      }
    }
  });
}

  private checkBuildingState(): void {
    const current = (this.currentStatus || '').toLowerCase().trim();
    const release = (this.lastReleaseStatus || '').toLowerCase().trim();
    const depStatus = (this.deploymentdetails?.status || '').toLowerCase().trim();

    const buildingStatuses = ['building', 'updating', 'initiated', 'in-process'];

    const building =
      buildingStatuses.includes(current) ||
      buildingStatuses.includes(release) ||
      buildingStatuses.includes(depStatus);

    this.isBuilding = building;
    this.freezeAddNewData = Boolean(this.forceDisable || building);
  }

  ngOnChanges(changes: SimpleChanges): void {

    if (
      changes['currentStatus'] ||
      changes['lastReleaseStatus'] ||
      changes['deploymentdetails'] ||
      changes['forceDisable']
    ) {

      this.checkEditBlockedState();
      this.checkBuildingState();

      this.formDisabled =
        this.freezeAddNewData ||
        !(
          this.permissionService.canWriteGlobal() ||
          this.permissionService.canAdminGlobal() ||
          this.permissionService.canDeleteForCurrentUser(null, null)
        );

      if (this.formDisabled) {

        // Keep your existing behavior for normal global/build restrictions
        this.generalSettingsForm?.disable?.();
        this.sourceSettingsForm?.disable?.();

      } else {

        // Enable normal fields
        this.generalSettingsForm?.enable?.();
        this.sourceSettingsForm?.enable?.();

        // ONLY for 12.2.8 / 12.2.9 / 12.2.10
        // disable build fields
        if (this.isEditBlocked) {
          this.updateEditBlockedFields();
        }
      }
    }

  if (
    changes['deploymentdetails'] &&
    changes['deploymentdetails'].currentValue
  ) {
    setTimeout(() => {
      if (this.deploymentdetails?.id) {
        this.getDeploymentById();
      }
    });
  }
}
ngAfterViewInit(): void {
  setTimeout(() => {
    const fragment = this.ac.snapshot.fragment;

    if (fragment) {
      this.viewportScroller.scrollToAnchor(fragment);
    }
  }, 100);
}
formatCurrency(value: number | undefined, fromCurrency?: string): string {
  if (value == null || isNaN(Number(value))) return '';

  const target = this.sharedService.getCurrency() || 'USD';

  const converted = this.sharedService.convertAmount(
    Number(value),
    fromCurrency,
    target
  );

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: target,
      minimumFractionDigits: 4,
    }).format(converted);
  } catch (e) {
    return String(converted);
  }
}
  ngOnInit(): void {
    // const environment = this.sharedService.getCookie('environment');
    const environment = localStorage.getItem('environment');
    const envId = environment ? JSON.parse(environment).id : null;

    this.ac.queryParams.subscribe(params => {
      this.deploymentId = params['id'];
      if (!this.deploymentId) {
        this.toaster.error('Deployment ID is missing in the URL');
        return;
      }
    });

    this.generalSettingsForm = this.fb.group({
      name: ['', Validators.maxLength(40)],
      instanceType: ['', Validators.required],
      region: [{ value: '', disabled: true }],
      replicas: ['', [Validators.required, Validators.min(1), Validators.maxLength(5), Validators.pattern('^[0-9]+$')]],
      hpaEnabled: [false],
      hpaMinReplicas: ['', [Validators.pattern('^[0-9]+$'), Validators.min(1), Validators.max(5), Validators.maxLength(5)]],
      hpaMaxReplicas: ['', [Validators.pattern('^[0-9]+$'), Validators.maxLength(5)]],
      
      healthEndpoint: ['', [Validators.maxLength(50), Validators.pattern('^/.*')]],
      port: ['', [Validators.maxLength(5), Validators.pattern('^[0-9]+$'), Validators.min(1),
      Validators.max(65535)]],
      buildCommand: ['', Validators.maxLength(250)],
      startCommand: ['', Validators.maxLength(250)],
      installCommand: ['', Validators.maxLength(250)],
      folderPath: [null],
      dockerFileName: [null],
      // dockerfilePath: ['', Validators.maxLength(250)],

    })

    this.sourceSettingsForm = this.fb.group({
      type: [{ value: '', disabled: true }],
      provider: [{ value: '', disabled: true }],
      repoUrl: [{ value: '', disabled: true }],
      branchName: [{ value: '', disabled: true }],
      fileInput: ['', [Validators.required, this.fileValidator.bind(this)]],
      fileName: [{ value: '', disabled: true }],
      // dockerfilePath: ['', Validators.maxLength(250)],
      dockerFileName: [{ value: '', disabled: true }],
      folderPath: [{ value: '', disabled: true }],
      vcsAutoDeploy: [false],
    });
    this.updateEditBlockedFields();
    this.checkBuildingState();

    const shouldDisable = this.freezeAddNewData || !(this.permissionService.canWriteGlobal() || this.permissionService.canAdminGlobal() || this.permissionService.canDeleteForCurrentUser(null, null));
    this.formDisabled = shouldDisable;
    this.isStopped =
  (this.deploymentdetails?.status || '').toLowerCase() === 'stopped';
    if (shouldDisable) {
      this.generalSettingsForm?.disable?.();
      this.sourceSettingsForm?.disable?.();
    } else {
      this.generalSettingsForm?.enable?.();
      // this.sourceSettingsForm?.enable?.();
    }
    this.ac.queryParams.subscribe(params => {
      const depolyementId = params['id'];
      // Use deploymentdetails passed from parent
      if (this.deploymentdetails) {
        this.checkBuildingState();
        const shouldDisable = this.freezeAddNewData || !(this.permissionService.canWriteGlobal() || this.permissionService.canAdminGlobal() || this.permissionService.canDeleteForCurrentUser(null, null));
        this.formDisabled = shouldDisable;
        this.sourceSettingsForm?.enable?.();
       
        this.deploymentService.getInstanceTypes().subscribe((res: any) => {
          const items = Array.isArray(res?.data) ? res.data.slice() : [];
          items.sort((a: any, b: any) => {
            const pa = parseFloat(String(a.price || a.instanceHourRate || '').replace(/[^0-9.]/g, '')) || 0;
            const pb = parseFloat(String(b.price || b.instanceHourRate || '').replace(/[^0-9.]/g, '')) || 0;
            return pa - pb;
          });
          this.resources = items;
          this.getDeploymentById();

        });
      }
    });


    const resourceUsage = JSON.parse(localStorage.getItem('resourceUsage') || '[]');
    const cpuResource = resourceUsage.find(
      (res: any) => res.resource_type === 'CPU'
    );
    const ramResource = resourceUsage.find(
      (res: any) => res.resource_type === 'RAM'
    );
    const ephemeralResource = resourceUsage.find(
      (res: any) => res.resource_type === 'ephemeral_storage'
    );

    this.cpuQuota = cpuResource;
    this.ramQuota = ramResource;
    this.ephemeralQuota = ephemeralResource;



    // update view when currency changes
    this.sharedService.currencyChange$.subscribe(() => {
      this.cdr.detectChanges();
    });

    this.generalSettingsForm.get('instanceType')?.valueChanges.subscribe(selectedValue => {
      this.selectedResource = selectedValue;
      // console.log("Selected Object:", this.selectedResource);
    });

    this.generalSettingsForm.get('hpaEnabled')?.valueChanges.subscribe(value => {
      this.isAutoScaleEnabled = value;
      this.toggleAutoScale(value);
    })
    // Revalidate hpaMaxReplicas when hpaMinReplicas changes
    this.generalSettingsForm.get('hpaMinReplicas')?.valueChanges.subscribe(() => {
      this.generalSettingsForm.get('hpaMaxReplicas')?.updateValueAndValidity();
    });

    this.deploymentService.getAuthenticatedresponse(envId, this.deploymentId).subscribe((res: any) => {
      this.showAuthenticationData = res.data;
      this.endpointStatus = res.data?.status;
      const customDomain = res.data?.customDomain || '';
      const authentication = this.showAuthenticationData?.authentication || null;

      if (customDomain) { this.isHostDisabled = true; }
      this.customDnsHost.setValue(customDomain);

      if (authentication) {
        this.networkSettingsForm.get('showAuthentication')?.setValue(true);
      }

      const authGroup = this.networkSettingsForm?.get('authentication') as FormGroup;
      if (authGroup && authentication.username && authentication.password) {
        authGroup.patchValue({
          username: authentication.username,
          password: authentication.password
        });
      }
    });
  }
 getDeploymentById(): void {
     this.deploymentService.getDeploymentById(this.deploymentdetails?.id).subscribe((res: any) => {
       if (res.status.toLowerCase() === "success") {    
        const rawGitUrl = res.data.sourceCode?.gitUrl || '';
        const [urlPart, , branch] = rawGitUrl?.split(' ') || [];
        const cleanUrl = urlPart?.replace(/\/\/.*@/, '//').replace(/\.git$/, '') || '';
        const provider = cleanUrl?.split('/')[2]?.split('.')[0] || '';
        const repoUrl = cleanUrl;
        const branchName = branch || '';
        
        this.generalSettingsForm.patchValue({
          name: res.data.name,
          // instanceType will be set separately below

          region: 'ap-south-1a',
          replicas: res.data.application?.replicas,
          hpaMinReplicas: res.data.hpa?.hpaMinReplicas,
          hpaMaxReplicas: res.data.hpa?.hpaMaxReplicas,
          hpaEnabled: res.data.hpa?.hpaEnabled,
          storage: res.data.application?.storage,
          healthEndpoint: res.data.network?.healthEndpoint,
          port: res.data.network?.port,
          buildCommand: res.data.buildConfig?.buildCommand,
          startCommand: res.data.buildConfig?.startCommand,
          installCommand: res.data.buildConfig?.installCommand,
          // dockerfilePath: res.data.sourceCode?.dockerfilePath || '',
          folderPath: res.data.sourceCode?.folderPath || '',
          dockerFileName: res.data.sourceCode?.dockerFileName || '',
        });
        this.setInstanceTypeFromApi(
  res.data.application?.instanceType
);
        this.checkEditBlockedState();
        this.updateEditBlockedFields();

       if ((this.deploymentdetails?.status || '').toLowerCase() === 'stopped') {

  this.generalSettingsForm.get('folderPath')?.disable();
  this.generalSettingsForm.get('dockerFileName')?.disable();

  this.sourceSettingsForm.get('branchName')?.disable();
  this.sourceSettingsForm.get('fileInput')?.disable();

}
        const initialValues = this.generalSettingsForm.value;

        this.generalSettingsForm.valueChanges.subscribe(currentValues => {
          this.isGeneralSettingsChanged = JSON.stringify(currentValues) !== JSON.stringify(initialValues);
        });
        this.sourceSettingsForm.patchValue({
          type: res.data.sourceCode?.type.toLowerCase(),
          provider: provider,
          repoUrl: repoUrl,
          branchName: branchName,
          fileName: res.data.sourceCode?.s3FileKey ? res.data.sourceCode?.s3FileKey : '',
          // dockerfilePath: res.data.sourceCode?.dockerfilePath || '',
          dockerFileName: res.data.sourceCode?.dockerFileName || '',
          folderPath: res.data.sourceCode?.folderPath || '',
          vcsAutoDeploy: res.data.sourceCode?.vcsAutoDeploy || false,
        });
        this.updateEditBlockedFields();
                  if ((this.deploymentdetails?.status || '').toLowerCase() === 'stopped') {

  this.sourceSettingsForm.get('branchName')?.disable();
  this.sourceSettingsForm.get('fileInput')?.disable();

  this.generalSettingsForm.get('folderPath')?.disable();
  this.generalSettingsForm.get('dockerFileName')?.disable();

}
        if (res.data.sourceCode?.type.toLowerCase() === "file") {
          this.s3FileKey = res.data.sourceCode?.s3FileKey;
        }
        if (this.sourceSettingsForm.get('type')?.value?.toLowerCase() === "vcs") {
          this.zipUpload = false;
          this.vcsDeploy = true;
          const projectId = this.getCurrentProjectId();
          if (projectId) {
            const repoPath = repoUrl.replace(/^(https?:\/\/)?(www\.)?[^/]+\//, '');
            if (provider === 'github') {
              this.loadBranches(projectId, 'github', repoPath, branchName);
            } else if (provider === 'gitlab') {
              this.deploymentService.getAvailableRepos('gitlab', projectId).subscribe({
                next: (repoRes: any) => {
                  if (repoRes.status?.toLowerCase() === 'success') {
                    const matchingRepo = repoRes.data?.find((r: any) => {
                      return r.path_with_namespace?.toLowerCase() === repoPath.toLowerCase();
                    });
                    const repoId = matchingRepo?.id;
                    if (repoId) {
                      this.loadBranches(projectId, 'gitlab', repoId, branchName);
                    } else {
                      this.loadBranches(projectId, 'gitlab', repoPath, branchName);
                    }
                  } else {
                    this.loadBranches(projectId, 'gitlab', repoPath, branchName);
                  }
                },
                error: (err) => {
                  this.loadBranches(projectId, 'gitlab', repoPath, branchName);
                }
              });
            }
          }
        }
        else if (this.sourceSettingsForm.get('type')?.value === "file") {
          this.zipUpload = true;
          this.vcsDeploy = false;
        }

        const loadingValues = this.sourceSettingsForm.value;

        this.sourceSettingsForm.valueChanges.subscribe(currentValues => {
          this.isSourceSettingsChanged = JSON.stringify(currentValues) !== JSON.stringify(loadingValues);
        });
        this.generalcurrentValues = this.generalSettingsForm.getRawValue();
this.sourcecurrentValues = this.sourceSettingsForm.getRawValue();
        
      }
    });
  }
private setInstanceTypeFromApi(instanceType: any): void {
  if (!instanceType || !this.resources?.length) {
    return;
  }

  const matchedResource = this.resources.find(
    (resource: any) =>
      String(resource?.instanceType || '').trim().toLowerCase() ===
      String(instanceType).trim().toLowerCase()
  );

  if (matchedResource) {
    this.generalSettingsForm
      .get('instanceType')
      ?.setValue(matchedResource, { emitEvent: false });

    this.selectedResource = matchedResource;
  }
}
  onInstanceTypeChange(): void {
    // const selectedName = this.generalSettingsForm.get('instanceType')?.value;

    const selectedResource = this.generalSettingsForm.get('instanceType')?.value;

    if (!selectedResource) return;

    this.selectedResource = selectedResource;

    let selectedCPU = 0;
    if (selectedResource.cpuVcpu.endsWith('m')) {
      selectedCPU = parseFloat(selectedResource.cpuVcpu.replace('m', '')) / 1000;
    } else {
      selectedCPU = parseFloat(selectedResource.cpuVcpu);
    }

    // Memory Conversion from mi/gi to GB 
    let selectedRAM = 0;
    if (selectedResource.memoryGb.toLowerCase().endsWith('gi')) {
      selectedRAM = parseFloat(selectedResource.memoryGb);
    } else if (selectedResource.memoryGb.toLowerCase().endsWith('mi')) {
      selectedRAM = parseFloat(selectedResource.memoryGb) / 1024;
    }
    // Calculate remaining values
    if (selectedCPU > this.cpuQuota?.remaining) {
      this.cpuExhausted = true;
      this.generalSettingsForm.setErrors({ invalid: true });
    }
    else {
      this.cpuExhausted = false;
      this.generalSettingsForm.setErrors(null);
    }
    if (selectedRAM > this.ramQuota?.remaining) {
      this.ramExhausted = true;
      this.generalSettingsForm.setErrors({ invalid: true });
    }
    else {
      this.ramExhausted = false;
      this.generalSettingsForm.setErrors(null);
    }
  }

  fileValidator(control: any): { [key: string]: boolean } | null {
    const file = control.value;
    if (file) {
      const fileExtension = file.split('.').pop()?.toLowerCase();
      if (!this.allowedFileTypes.includes(`.${fileExtension}`)) {
        return { invalidFileType: true };
      }
    }
    return null;
  }

  onFileSelect(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      if (file.size > 500_000_000) {
        this.toaster.error('File size too large.');
        this.fileError = 'File size large';
      }
      else {
        const fileNameWithoutExtension = this.removeFileExtension(file.name);
        this.sourceSettingsForm.get('fileName')?.patchValue(fileNameWithoutExtension)
      }
    }
  }

  removeFileExtension(fileName: string): string {
    const fileNameParts = fileName.split('.');
    if (fileNameParts.length > 1) {
      fileNameParts.pop();
    }
    return fileNameParts.join('.');
  }

  onZipUpload(): void {
    if (this.sourceSettingsForm.invalid) {
      this.fileError = 'Please select a valid file to upload.';
    }
    else {
      if (this.selectedFile) {
        const extension = this.selectedFile.name.split('.').pop()?.toLowerCase() || '';
        this.deploymentService.getS3Details(extension).pipe(
          concatMap((res: any) => {
            if (!res?.data) {
              throw new Error('Failed to get S3 details');
            }
            const s3Data = res.data;
            return this.deploymentService.uploadFileToS3(
              s3Data.uploadUrl,
              this.selectedFile,
              s3Data.contentType
            ).pipe(
              tap(() => this.s3FileKey = s3Data.s3Key),
              concatMap(() => {
                const req: any = { sourceCode: { s3FileKey: this.s3FileKey, type: 'file' } };
                this.appendPauseActionIfStopped(req);
                return this.deploymentService.updateDeployment(this.deploymentdetails?.id, req);
              })
            );
          })
        ).subscribe({
          next: (res: any) => {
            this.isSourceSettingsChanged = false;
            if (res.status.toLowerCase() === "success") {
              console.log('currentStatus =', this.currentStatus);
console.log('deployment status =', res.data.status);
console.log('deploymentdetails.status:', this.deploymentdetails?.status);
              this.toaster.success('File uploaded and deployment updated successfully');
            }
          },
          error: (err) => {
            console.error('Error during file upload or update:', err);
          }
        });
      }
    }
  }

  onGeneralSubmit(): void {
    if (this.generalSettingsForm.invalid) {
      this.generalSettingsForm.markAllAsTouched();
      return;
    }
      

    const formValue = this.generalSettingsForm.getRawValue();
    const sourceFormValue = this.sourceSettingsForm.getRawValue();
    const fileName = sourceFormValue.fileName?.trim();

    const originalApp = { ...(this.deploymentdetails?.application || {}), ...(this.deploymentdetails?.buildConfig || {}) };
    const originalNetwork = this.deploymentdetails?.network || {};
    const originalSource = this.deploymentdetails?.sourceCode || {};

    const application = this.getChangedFields({
      replicas: formValue.replicas,
      instanceType:
  typeof formValue.instanceType === 'object'
    ? formValue.instanceType?.instanceType
    : formValue.instanceType,
      installCommand: formValue.installCommand,
      buildCommand: formValue.buildCommand,
      startCommand: formValue.startCommand,
      storage: formValue.storage,
    }, originalApp);
    const network = this.getChangedFields({
      healthEndpoint: formValue.healthEndpoint,
      port: formValue.port ? Number(formValue.port) : 80,
    }, originalNetwork);
    const baseData = {
      type: sourceFormValue.type,
      gitUrl: this.buildGitUrl(),
      s3FileKey: fileName ? this.s3FileKey : null,
      folderPath: formValue.folderPath || '',
      dockerFileName: formValue.dockerFileName || '',
      vcsAutoDeploy: sourceFormValue.vcsAutoDeploy
    };
    const hpa = {
      hpaEnabled: formValue.hpaEnabled,
      hpaMinReplicas: formValue.hpaEnabled ? formValue.hpaMinReplicas : 1,
      hpaMaxReplicas: formValue.hpaEnabled ? formValue.hpaMaxReplicas : 1,
    };
    const isBuildDeploy =
  formValue.folderPath !== sourceFormValue.folderPath ||
  formValue.dockerFileName !== sourceFormValue.dockerFileName ||
  sourceFormValue.branchName !== this.sourcecurrentValues.branchName;
    if (isBuildDeploy) {
      // baseData.dockerfilePath = formValue.dockerfilePath;
      baseData.folderPath = formValue.folderPath;
      baseData.dockerFileName = formValue.dockerFileName;
    }

   const sourceCodeChanges = this.getChangedFields(baseData, originalSource);
   

const sourceCode = (isBuildDeploy || Object.keys(sourceCodeChanges).length > 0)
  ? baseData
  : {};
    const nameChanged = this.getChangedFields({ name: formValue.name }, { name: this.deploymentdetails?.name });

    const req: any = {};
    if (Object.keys(nameChanged).length) req.name = nameChanged.name;
    if (Object.keys(sourceCode).length) req.sourceCode = sourceCode;
    if (Object.keys(application).length) req.application = application;
    if (Object.keys(network).length) req.network = network;
    if (Object.keys(hpa).length) req.hpa = hpa;
    if (this.isAutoScaleEnabled) {
      delete req.application.replicas;
    } else {
      // delete req.hpa.hpaMinReplicas;
      // delete req.hpa.hpaMaxReplicas;
    }
    this.appendPauseActionIfStopped(req);
    console.log('Request Payload:', req);
    console.log('Source Code Changes', sourceCodeChanges);
console.log('Source Code', sourceCode);
console.log('Network', network);
    this.deploymentService.updateDeployment(this.deploymentdetails?.id, req).subscribe((res: any) => {

      if (res.status.toLowerCase() === "success") {

  if (isBuildDeploy) {
    this.toaster.success('Build and deployment started successfully.');
  } else {
    this.toaster.success('Application updated successfully.');
  }

  this.sourceSettingsForm.patchValue({
    type: res.data.sourceCode?.type.toLowerCase(),
  });
        this.generalSettingsForm.patchValue({
          name: res.data.name,
          instanceType: this.resources.find(
  resource =>
    resource.instanceType === res.data.application?.instanceType
),
          region: 'ap-south-1a',
          replicas: res.data.application?.replicas,
          hpaMinReplicas: res.data.hpa?.hpaMinReplicas,
          hpaMaxReplicas: res.data.hpa?.hpaMaxReplicas,
          hpaEnabled: res.data.hpa?.hpaEnabled,
          storage: res.data.application?.storage,
          healthEndpoint: res.data.network?.healthEndpoint,
          port: res.data.network?.port,
          buildCommand: res.data.application?.buildCommand,
          startCommand: res.data.application?.startCommand,
          installCommand: res.data.application?.installCommand
        });
        this.isGeneralSettingsChanged = false;
        this.isSourceSettingsChanged = false;
        this.saveSuccess.emit();
      }
    },
      err => {
        console.error(err);
      });
  }

  onSourceSubmit(): void {
    let req: any = {
      type: this.deploymentdetails?.type,
      stageToExecute: "BuildDeploy",
      status: this.deploymentdetails?.status,
    };
    if (this.zipUpload) {
      req = {
        ...req,
        fileName: this.sourceSettingsForm?.get('fileName')?.value,
      };
    }
    else if (this.vcsDeploy) {
      req = {
        ...req,
        provider: this.deploymentdetails?.provider,
        repoUrl: this.sourceSettingsForm.value.repoUrl,
        branchName: this.sourceSettingsForm.value.branchName,
      };
    }
    this.deploymentService.updateDeployment(this.deploymentdetails?.id, req).subscribe((res: any) => {
      if (res.status.toLowerCase() === "success") {
        this.toaster.success('Build and deployment started successfully.');
      }
    },
      err => {
        // this.toaster.error('Error updating source settings in deployment');
        console.error(err);
      });
  }


  onBuildSubmit(): void {
    const formValue = this.buildSettingsForm.value;
    const req = {
      ...formValue,
      stageToExecute: "BuildDeploy",
      status: this.deploymentdetails?.status,
    }
    this.appendPauseActionIfStopped(req);
    this.deploymentService.updateDeployment(this.deploymentdetails?.id, req).subscribe((res: any) => {
      if (res.status === "Success") {
        this.toaster.success(res.message);
      }
    },
      err => {
        // this.toaster.error('Error updating build settings in deployment');
        console.error(err);
      });
  }

  onDeploySubmit(): void {
    const formValue = this.deploySettingsForm.value;
    const req = {
      ...formValue,
      stageToExecute: "BuildDeploy",
      status: this.deploymentdetails?.status,
    }
    this.deploymentService.updateDeployment(this.deploymentdetails?.id, req).subscribe((res: any) => {
      if (res.status.toLowerCase() === "success") {
        this.toaster.success('Application updated successfully');
      }
    },
      err => {
        // this.toaster.error('Error updating deploy settings in deployment');
        console.error(err);
      });
  }

  deleteDeployment(): void {
    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.selectedItem = 'Deployment';
    modalRef.componentInstance.message = 'Are you sure you want to proceed?';
    modalRef.componentInstance.requireConfirmation = true;
    modalRef.componentInstance.confirmationWord = this.deploymentdetails?.name
      || this.sourceSettingsForm.get('name')?.value
      || 'the deployment';

    modalRef.result.then(
      (result) => {
        if (result) {
          this.deploymentService.deleteDeployment(this.deploymentdetails?.id).subscribe((res: any) => {
            if (res.status.toLowerCase() === "success") {
              this.toaster.success(res.message);
              // this.route.navigate(['/deployment']);
              window.location.href = '/applications'
              this.onCloseClicked();
            }
          });
        }
        else {
          console.log('Cancelled delete environment!');
        }

      });
  }

  private appendPauseActionIfStopped(req: any): void {
    if (String(this.deploymentdetails?.status || '').toLowerCase() === 'stopped') {
      req.action = 'pause';
    }
  }

  onCloseClicked() {
    this.closeModalEvent.emit();
  }

  // getDeployments(): void {

  //   this.deploymentService.getDeployments(this.getCurrentEnvId(), this.getCurrentProjectId()).subscribe((res: any) => {
  //     if (res.status === "Success") {
  //       this.serviceList = res.data;
  //     }
  //   },
  //     err => {

  //     });
  // }

  copyDomainValue(inputElement: HTMLInputElement): void {
    inputElement.select();
    document.execCommand('copy');
    inputElement.setSelectionRange(0, 0);
  }

hpaMaxReplicasValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) {
        return null;
      }
      const hpaMinReplicas = this.generalSettingsForm?.get('hpaMinReplicas')?.value;
      const hpaMaxReplicas = control.value;

      if (hpaMinReplicas && hpaMaxReplicas) {
        const minVal = parseInt(hpaMinReplicas, 10);
        const maxVal = parseInt(hpaMaxReplicas, 10);

        if (maxVal <= minVal) {
          return { maxLessThanMin: true };
        }
      }
      return null;
    };
  }

  toggleAutoScale(value?: boolean) {
    if (value) {
      this.generalSettingsForm.get('replicas')?.setValue('');
      this.generalSettingsForm.get('replicas')?.clearValidators();
      this.generalSettingsForm.get('replicas')?.updateValueAndValidity();
      this.generalSettingsForm.get('hpaMinReplicas')?.setValidators([Validators.required, Validators.pattern('^[0-9]+$'), Validators.min(1)]);
      this.generalSettingsForm.get('hpaMaxReplicas')?.setValidators([Validators.required, Validators.pattern('^[0-9]+$'), this.hpaMaxReplicasValidator()]);
      this.generalSettingsForm.get('hpaMinReplicas')?.updateValueAndValidity();
      this.generalSettingsForm.get('hpaMaxReplicas')?.updateValueAndValidity();
    } else {
      // this.generalSettingsForm.get('replicas')?.setValue(value ? value : '1');
      this.generalSettingsForm.get('replicas')?.setValidators([
        Validators.required,
        Validators.min(1),
        Validators.maxLength(5),
        Validators.pattern('^[0-9]+$')
      ]);
      this.generalSettingsForm.get('replicas')?.updateValueAndValidity();
      this.generalSettingsForm.get('hpaMinReplicas')?.setValue('');
      this.generalSettingsForm.get('hpaMaxReplicas')?.setValue('');
      this.generalSettingsForm.get('hpaMinReplicas')?.clearValidators();
      this.generalSettingsForm.get('hpaMaxReplicas')?.clearValidators();
      this.generalSettingsForm.get('hpaMinReplicas')?.updateValueAndValidity();
      this.generalSettingsForm.get('hpaMaxReplicas')?.updateValueAndValidity();
    }
  }

  isError(controlName: string, errorType: string): boolean {
    const control = this.generalSettingsForm.controls[controlName];
    return control.hasError(errorType) && (control.touched || control.dirty);
  }

  Port() {
    const portControl = this.generalSettingsForm.get('port');
    if (portControl && portControl.value === '') {
      portControl.setValue(null, { emitEvent: false });
    }
  }

  private getChangedFields(current: any, original: any): any {
    const changed: any = {};
    const isEmptyValue = (value: any) =>
      value === null ||
      value === undefined ||
      (typeof value === 'string' && value.trim() === '');

    Object.keys(current).forEach(key => {
      const currVal = current[key];
      const origVal = original ? original[key] : undefined;

      if (currVal === undefined) return;
      if (isEmptyValue(currVal) && isEmptyValue(origVal)) return;

      if (currVal === null) {
        if (!isEmptyValue(origVal)) {
          changed[key] = null;
        }
        return;
      }

      if (typeof currVal === 'string') {
        const trimmedCurr = currVal.trim();
        if (typeof origVal === 'string') {
          if (trimmedCurr !== origVal.trim()) {
            changed[key] = currVal;
          }
        } else if (!isEmptyValue(origVal)) {
          changed[key] = currVal;
        }
      } else if (currVal !== origVal) {
        changed[key] = currVal;
      }
    });
    return changed;
  }

  private buildGitUrl(): string {
    const repo = this.sourceSettingsForm.get('repoUrl')?.value.replace(/^(https?:\/\/)?(www\.)?[^/]+\//, '') || '';
    const branch = this.sourceSettingsForm.get('branchName')?.value || 'main';

    if (this.sourceSettingsForm.get('provider')?.value === 'github') {
      return `https://token@github.com/${repo}.git -b ${branch}`;
    }
    if (this.sourceSettingsForm.get('provider')?.value === 'gitlab') {
      return `https://${repo}:token@gitlab.com/${repo}.git -b ${branch}`;
    }
    return '';
  }

  public getCurrentProjectId(): string | undefined {
    const p = localStorage.getItem('project');
    if (!p || p === 'undefined') return undefined;
    try {
      const parsed = JSON.parse(p);
      return parsed?.id || undefined;
    } catch {
      return p || undefined;
    }
  }

  public getCurrentEnvId(): string | undefined {
    const e = localStorage.getItem('environment');
    if (!e || e === 'undefined') return undefined;
    try {
      const parsed = JSON.parse(e);
      return parsed?.id || undefined;
    } catch {
      return e || undefined;
    }
  }
  onVcsAutoDeployChange() {
    const vcsAutoDeploy = this.sourceSettingsForm.get('vcsAutoDeploy')?.value;
    this.deploymentService.updateDeployment(this.deploymentdetails?.id, {
      sourceCode: {
        vcsAutoDeploy: vcsAutoDeploy,
        type: this.deploymentdetails?.sourceCode?.type || 'vcs',
        gitUrl: this.deploymentdetails?.sourceCode?.gitUrl || '',
        s3FileKey: this.deploymentdetails?.sourceCode?.s3FileKey || '',
        // dockerfilePath: this.deploymentdetails?.sourceCode?.dockerfilePath || '',
        folderPath: this.deploymentdetails?.sourceCode?.folderPath || '',
        dockerFileName: this.deploymentdetails?.sourceCode?.dockerFileName || '',
      }
    }).subscribe((res: any) => {
      if (res.status.toLowerCase() === "success") {
        this.toaster.success('VCS Auto Deploy setting updated successfully');
      }
    },
      err => {
        console.error(err);
      });
  }

  loadBranches(projectId: string, provider: string, repoIdOrName: string | number, currentBranch: string) {
    this.deploymentService.getAvailableBranches(projectId, provider, repoIdOrName).subscribe({
      next: (res: any) => {
        const list = res?.data || [];
        if (currentBranch) {
          const index = list.indexOf(currentBranch);
          if (index > -1) {
            list.splice(index, 1);
          }
          list.unshift(currentBranch);
        }
        this.branches = list;
      },
      error: (err) => {
        console.error('Failed to load branches', err);
        this.branches = currentBranch ? [currentBranch] : [];
      }
    });
  }

}
