import { Component, Input, OnInit, Output, OnChanges, SimpleChanges, EventEmitter } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { DeploymentsService } from '../deployment.service';
import { ActivatedRoute } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { SHARED_IMPORTS } from '../../../shared/shared-imports';
import { PermissionService } from '../../../shared/services/permission.service';
import * as yaml from 'js-yaml';

@Component({
  selector: 'app-deployment-config-maps',
  standalone: true,
  imports: [SHARED_IMPORTS],
  providers: [DeploymentsService],
  templateUrl: './deployment-config-maps.component.html',
  styleUrl: './deployment-config-maps.component.scss'
})
export class DeploymentConfigMapsComponent implements OnInit, OnChanges {
  fileUploadForm!: FormGroup;
  @Input() deploymentdetails: any;
  @Input() currentStatus: string = '';
  @Input() lastReleaseStatus: string = '';
  @Input() forceDisable: boolean = false;
  @Output() saveSuccess = new EventEmitter<void>();
  fileName: string | null = null;
  freezeAddNewData: boolean = false;
  isBuilding: boolean = false;
  parsedConfigData: any;
  selectedFileName = '';
  base64Snippet = '';
  selectedFileSize: number = 0;
  selectedFileTime: Date = new Date();

  isSubmitButtonDisabled: boolean = false;
  newFileSelected: boolean = false;
  initialConfig: { path: string; name: string; data: string | null } = {
    path: '',
    name: '',
    data: null
  };

  constructor(private fb: FormBuilder,
    private deploymentsService: DeploymentsService, private ac: ActivatedRoute, private toaster: ToastrService,
    public permissionService: PermissionService
  ) { }

  get disabledTooltip(): string | null {
    const status = (this.lastReleaseStatus || this.currentStatus || '').toLowerCase();
    if (status === 'cancelled' || status === 'failed' || status === 'buildfailed') {
      return 'No successful build found. Please redeploy the application first.';
    }
    if (status === 'deployfailed' || status === 'deploymentfailed') {
      return 'An issue occurred during deployment. We’ll get back to you shortly. Please try redeploying after some time.';
    }
    if (status === 'building') {
      return 'Config as file cannot be edited while the application is building.';
    }
    return null;
  }

  get isUpdateButtonDisabled(): boolean {
    if (!this.fileUploadForm || this.fileUploadForm.disabled || this.fileUploadForm.invalid) {
      return true;
    }
    return false;
  }

  private isSameConfig(): boolean {
    const currentPath = (this.fileUploadForm?.get('filePath')?.value || '').trim();
    const initialPath = (this.initialConfig.path || '').trim();
    const currentName = this.selectedFileName || '';
    const initialName = this.initialConfig.name || '';
    const currentData = this.parsedConfigData || null;
    const initialData = this.initialConfig.data || null;

    return (
      currentName === initialName &&
      currentData === initialData &&
      currentPath === initialPath
    );
  }

  private setInitialConfig(config: any): void {
    this.initialConfig = {
      path: config?.path || '',
      name: config?.name || '',
      data: config?.data || null
    };
    this.selectedFileName = this.initialConfig.name;
    this.parsedConfigData = this.initialConfig.data;
    this.base64Snippet = this.initialConfig.data ? this.initialConfig.data.substring(0, 60) + '...' : '';
    this.newFileSelected = false;
    if (this.fileUploadForm) {
      this.fileUploadForm.patchValue({
        filePath: this.initialConfig.path
      }, { emitEvent: false });
      if (!this.initialConfig.path && !this.initialConfig.name) {
        this.fileUploadForm.get('filePath')?.clearValidators();
      } else {
        this.fileUploadForm.get('filePath')?.setValidators([Validators.required, Validators.maxLength(40)]);
      }
      this.fileUploadForm.get('filePath')?.updateValueAndValidity({ emitEvent: false });
    }
  }

  private checkFormDisabledState(): void {
    const status = (this.lastReleaseStatus || this.currentStatus || '').toLowerCase();
    this.isBuilding = status === 'building';
    const isLockedState = ['cancelled', 'failed', 'buildfailed', 'deployfailed', 'deploymentfailed', 'building'].includes(status);
    this.freezeAddNewData = this.forceDisable || isLockedState;
    const shouldDisable = this.freezeAddNewData || !(this.permissionService.canWriteGlobal() || this.permissionService.canAdminGlobal() || this.permissionService.canDeleteForCurrentUser(null, null));
    if (this.fileUploadForm) {
      if (shouldDisable) {
        this.fileUploadForm.disable({ emitEvent: false });
      } else {
        this.fileUploadForm.enable({ emitEvent: false });
      }
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.fileUploadForm) {
      if (changes['deploymentdetails']?.currentValue) {
        this.setInitialConfig(this.deploymentdetails?.config);
      }
      if (changes['currentStatus'] || changes['lastReleaseStatus'] || changes['forceDisable']) {
        this.checkFormDisabledState();
      }
    }
  }

  ngOnInit(): void {
    this.fileUploadForm = this.fb.group({
      fileInput: [''],
      filePath: ['', [Validators.required, Validators.maxLength(40)]]
    });

    this.setInitialConfig(this.deploymentdetails?.config);
    this.checkFormDisabledState();

    this.fileUploadForm.statusChanges.subscribe(status => {
      this.isSubmitButtonDisabled = status !== 'VALID';
    });

    this.ac.queryParams.subscribe(params => {
      const depolyementId = params['id'];
      if (depolyementId) {
        this.checkFormDisabledState();
        this.setInitialConfig(this.deploymentdetails?.config);
      }
    });
  }

  onFileSelect(event: Event): void {
    const filePath = this.fileUploadForm.get('filePath');
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    const fileName = file.name;
    const extension = fileName.split('.').pop()?.toLowerCase() || '';

    const allowedExtensions = ['json', 'yml', 'yaml'];
    if (!allowedExtensions.includes(extension)) {
      this.toaster.error('Only .yml, .yaml, and .json files are supported.');
      this.fileUploadForm.get('fileInput')?.reset();
      input.value = '';
      return;
    }

    const MAX_FILE_SIZE = 1 * 1024 * 1024; // 1 MB
    if (file.size > MAX_FILE_SIZE) {
      this.toaster.error('File size exceeds the maximum allowed limit of 1 MB.');
      this.fileUploadForm.get('fileInput')?.reset();
      input.value = '';
      return;
    }

    const fileReader = new FileReader();
    fileReader.onload = () => {
      const content = fileReader.result as string;

      if (extension === 'json') {
        try {
          JSON.parse(content);
        } catch (e) {
          this.toaster.error('Invalid JSON format.');
          this.fileUploadForm.get('fileInput')?.reset();
          input.value = '';
          return;
        }
      } else if (extension === 'yml' || extension === 'yaml') {
        try {
          yaml.load(content);
        } catch (e) {
          this.toaster.error('Invalid YAML format.');
          this.fileUploadForm.get('fileInput')?.reset();
          input.value = '';
          return;
        }
      }

      const pureBase64 = btoa(unescape(encodeURIComponent(content)));
      this.base64Snippet = pureBase64.substring(0, 60) + '...';
      this.parsedConfigData = pureBase64;
      this.selectedFileName = file.name;
      this.selectedFileSize = file.size;
      this.selectedFileTime = new Date();
      this.newFileSelected = true;
      this.fileUploadForm.markAsDirty();

      filePath?.setValidators([Validators.required, Validators.maxLength(40)]);
      filePath?.updateValueAndValidity();
    };

    fileReader.readAsText(file);
  }

  updateConfigFile() {
    if (this.isUpdateButtonDisabled) return;

    if (!this.selectedFileName && !this.parsedConfigData) {
      this.toaster.error('Configuration file is required.');
      return;
    }

    const pathVal = (this.fileUploadForm.get('filePath')?.value || '').trim();
    if (this.selectedFileName && !pathVal) {
      this.toaster.error('File path is required.');
      return;
    }

    if (this.isSameConfig()) {
      this.toaster.info('No changes detected.');
      return;
    }

    const req = {
      config: {
        path: pathVal,
        name: this.selectedFileName || '',
        data: this.parsedConfigData || null
      }
    };

    if (this.deploymentdetails?.id) {
      this.deploymentsService.updateDeployment(this.deploymentdetails.id, req).subscribe({
        next: (res: any) => {
          if (res.status?.toLowerCase() === 'success') {
            const updatedConfig = res.data?.config || req.config;
            this.deploymentdetails.config = updatedConfig;
            this.setInitialConfig(updatedConfig);
            this.fileUploadForm.markAsPristine();
            this.toaster.success('Configuration updated successfully.');
            this.saveSuccess.emit();
          }
        },
        error: (err: any) => {
          this.toaster.error(err?.error?.message || err || 'Error updating configuration');
        }
      });
    }
  }

  fileValidator(allowedExtensions: string[]) {
    return (control: AbstractControl): ValidationErrors | null => {
      const file = control.value;
      if (!file) {
        return null;
      }

      const extension = file.split('.').pop()?.toLowerCase();
      const isValidExtension = allowedExtensions.includes(extension!);

      if (!isValidExtension) {
        return { invalidFileType: true };
      }

      if (file.size > 1_048_576) {
        return { fileSizeExceeded: true };
      }

      return null;
    };
  }

  getFileType(fileName: string | undefined): string {
    if (!fileName) return '';
    const extension = fileName.split('.').pop()?.toUpperCase() || '';
    return extension;
  }

  formatFileSize(bytes: number | undefined): string {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round((bytes / Math.pow(1024, i)) * 10) / 10 + ' ' + sizes[i];
  }

  getFileTimeAgo(uploadDate: Date | undefined): string {
    if (!uploadDate) return '';
    const now = new Date();
    const seconds = Math.floor((now.getTime() - uploadDate.getTime()) / 1000);

    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  }

  clearFile(event?: Event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.fileUploadForm.get('fileInput')?.reset();
    const filePathControl = this.fileUploadForm.get('filePath');
    filePathControl?.reset();
    filePathControl?.clearValidators();
    filePathControl?.updateValueAndValidity();
    this.fileName = null;
    const fileInputElement = document.getElementById('fileInput') as HTMLInputElement;
    if (fileInputElement) {
      fileInputElement.value = '';
    }
    this.selectedFileName = '';
    this.parsedConfigData = null;
    this.base64Snippet = '';
    this.selectedFileSize = 0;
    this.selectedFileTime = new Date();
    this.newFileSelected = false;
    this.fileUploadForm.markAsDirty();
  }
}
