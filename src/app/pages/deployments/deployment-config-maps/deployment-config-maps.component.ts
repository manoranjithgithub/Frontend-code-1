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
      return 'Code as Config cannot be edited while the application is building.';
    }
    return null;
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
        this.fileUploadForm.patchValue({
          filePath: this.deploymentdetails?.config?.path || '',
          fileName: this.deploymentdetails?.config?.name || ''
        });
        this.selectedFileName = this.deploymentdetails?.config?.name || '';
        this.parsedConfigData = this.deploymentdetails?.config?.data || null;
      }
      if (changes['currentStatus'] || changes['lastReleaseStatus'] || changes['forceDisable']) {
        this.checkFormDisabledState();
      }
    }
  }

  ngOnInit(): void {
    this.fileUploadForm = this.fb.group({
      fileInput: [''],
      filePath: ['', [Validators.required, Validators.maxLength(40)]],
      fileName: ['', [Validators.required, Validators.maxLength(40)]]
    });

    this.checkFormDisabledState();

    this.fileUploadForm.statusChanges.subscribe(status => {
      this.isSubmitButtonDisabled = status !== 'VALID';
    });

    this.ac.queryParams.subscribe(params => {
      const depolyementId = params['id'];
      if (depolyementId) {
        this.checkFormDisabledState();

        const configPath = this.deploymentdetails?.config?.path || '';
        const configName = this.deploymentdetails?.config?.name || '';

        this.fileUploadForm.get('filePath')?.setValue(configPath);
        this.fileUploadForm.get('fileName')?.setValue(configName);

        if (!configPath && !configName) {
          this.fileUploadForm.get('filePath')?.clearValidators();
          this.fileUploadForm.get('fileName')?.clearValidators();
        }

        this.fileUploadForm.updateValueAndValidity();

        this.selectedFileName = configName;
        this.parsedConfigData = this.deploymentdetails?.config?.data || null;
        this.base64Snippet = this.deploymentdetails?.config?.data ? this.deploymentdetails?.config?.data.substring(0, 60) + '...' : '';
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
      this.fileUploadForm.markAsDirty();

      filePath?.setValidators([Validators.required]);
      filePath?.updateValueAndValidity();
    };

    fileReader.readAsText(file);
  }

  updateConfigFile() {
    if (this.fileUploadForm.disabled) return;

    if (this.fileUploadForm.pristine) {
      this.toaster.info('No changes detected.');
      return;
    }

    const pathVal = (this.fileUploadForm.get('filePath')?.value || '').trim();
    if (!pathVal) {
      this.toaster.error('File path is required.');
      return;
    }

    const nameVal = (this.fileUploadForm.get('fileName')?.value || '').trim();
    if (!nameVal) {
      this.toaster.error('File name is required.');
      return;
    }

    if (!this.selectedFileName && !this.parsedConfigData) {
      this.toaster.error('Configuration file is required.');
      return;
    }

    const req = {
      config: {
        path: pathVal,
        name: nameVal,
        data: this.parsedConfigData
      }
    };

    if (this.deploymentdetails?.id) {
      this.deploymentsService.updateDeployment(this.deploymentdetails.id, req).subscribe({
        next: (res: any) => {
          if (res.status?.toLowerCase() === 'success') {
            this.deploymentdetails.config = res.data?.config;
            this.fileUploadForm.patchValue({
              filePath: res.data?.config?.path,
              fileName: res.data?.config?.name
            });
            if (res.data?.config?.name) {
              this.selectedFileName = res.data.config.name;
            }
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
    this.fileUploadForm.get('fileName')?.reset();
    this.fileUploadForm.get('filePath')?.reset();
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
    this.fileUploadForm.markAsDirty();
  }
}
