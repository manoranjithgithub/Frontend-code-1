import { Component, EventEmitter, Input, OnInit, Output, ViewChild, OnChanges,
  SimpleChanges} from '@angular/core';
import { FormGroup, Validators, FormBuilder, FormArray, AbstractControl, ValidationErrors } from '@angular/forms';
import { DeploymentsService } from '../deployment.service';
import { ModalComponent } from '../../../shared/components/model/model.component';
import { RawEditorComponent } from '../../../shared/components/raw-editor/raw-editor.component';
import { ToastrService } from 'ngx-toastr';
import { SharedService } from '../../../shared/services/shared.service';
import { ConfirmationModalComponent } from '../../../shared/components/modal/confirmation-modal/confirmation-modal.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ActivatedRoute } from '@angular/router';
import { SHARED_IMPORTS } from '../../../shared/shared-imports';
import { PermissionService } from '../../../shared/services/permission.service';

@Component({
  selector: 'app-environment-variables',
  standalone: true,
  imports: [RawEditorComponent, SHARED_IMPORTS, ModalComponent],
  providers: [DeploymentsService],
  templateUrl: './environment-variables.component.html',
  styleUrl: './environment-variables.component.scss'
})
export class EnvironmentVariablesComponent implements OnInit, OnChanges {
  newVariableForm!: FormGroup;
  showNewVariableForm: boolean = false;
  storedEnvironment: any;
  @Input() deploymentdetails: any;

  envList: any = [];

  @ViewChild('rawEditorModel') private rawEditorModel!: ModalComponent;

  public modalConfig: any = {
    modalTitle: 'Raw Editor',
    width: '780px',
    height: 'auto',
    hideDismissButton: () => false,
    hideCloseButton: () => true
  };

  @Output() envDetails = new EventEmitter<any>();
  @Output() saveSuccess = new EventEmitter<void>();
  @Input() deploymentData: any;
  @Input() canAddVariables: boolean = false;
  @Input({ required: false }) envDataFromParent: any;
  @Input() forceDisable: boolean = false;
  deploymentResourceExhausted: boolean = false;
  editIndex: number | null = null;
  updatedReq: any
  isEditEnv: boolean = false;
  @Input() currentStatus: string = '';
  freezeAddNewData: boolean = false;
  isBuilding: boolean = false;
  deploymentId: string = '';
  fileUploadError: string | null = null;

  constructor(private fb: FormBuilder, private deploymentsService: DeploymentsService,
   private toaster: ToastrService, private modalService: NgbModal,
    private ac: ActivatedRoute, public permissionService: PermissionService
  ) {
    this.storedEnvironment = JSON.parse(localStorage.getItem('environment') || '{}');
  }

  ngOnInit() {
    this.freezeAddNewData = this.forceDisable || (this.currentStatus && this.currentStatus?.toLowerCase() === 'building' ? true : false);
    this.isBuilding = this.currentStatus?.toLowerCase() === 'building' ? true : false;
    const resourceUsage = JSON.parse(localStorage.getItem('resourceUsage') || '[]');

    this.newVariableForm = this.fb.group({
      rules: this.fb.array([]),
    });
    this.ac.queryParams.subscribe(params => {
      const deploymentId = params['id'];
      this.deploymentId = deploymentId;

      if (deploymentId && this.deploymentdetails) {
        this.isEditEnv = true;
        // Use deploymentdetails passed from parent
        const isStopped = this.deploymentdetails?.status?.toLowerCase() === 'stopped';
        const freezeAddNewData = this.forceDisable || isStopped || this.currentStatus?.toLowerCase() === 'building' ? true : false;
        const shouldDisable = freezeAddNewData || !(this.permissionService.canWriteGlobal() || this.permissionService.canAdminGlobal() || this.permissionService.canDeleteForCurrentUser(null, null));
        this.freezeAddNewData = shouldDisable;
        this.isBuilding = this.currentStatus?.toLowerCase() === 'building' ? true : false;
        this.loadEnvironmentVariables();
      } else {
        this.isEditEnv = false;
        this.loadEnvironmentVariables();
        if (this.deploymentData) {
          this.deploymentdetails = this.deploymentData;
        }
      }
    });
  }
  ngOnChanges(changes: SimpleChanges): void {
  if (
    (changes['deploymentdetails'] && this.canAddVariables) ||
    (changes['envDataFromParent'] && !this.canAddVariables)
  ) {
    this.loadEnvironmentVariables();
  }
}

  get rulesFormArray(): FormArray {
    return this.newVariableForm.get('rules') as FormArray;
  }

  createRule(): FormGroup {
    return this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(253), Validators.pattern('^[A-Za-z0-9._-]+$'), this.duplicateNameValidator.bind(this)]],
      value: ['', [Validators.required]],
    }, { validators: this.nameValueDependencyValidator });
  }

  addRule(): void {
    this.rulesFormArray.push(this.createRule());
  }

  removeRule(index: number): void {
    this.rulesFormArray.removeAt(index);
  }

  cancelVariableForm(): void {
    this.fileUploadError = null;
    this.showNewVariableForm = !this.showNewVariableForm;
    this.editIndex = null;
    if (this.showNewVariableForm) {
      this.rulesFormArray.clear();
      this.addRule();
    }
  }

  addVariable() {
    if (!this.newVariableForm.valid) {
      // Mark all fields as dirty to show validation errors
      this.rulesFormArray.controls.forEach((group: AbstractControl) => {
        const formGroup = group as FormGroup;
        Object.keys(formGroup.controls).forEach((key: string) => {
          const control = formGroup.get(key);
          if (control) {
            control.markAsDirty();
            control.markAsTouched();
          }
        });
      });
      return;
    }

    this.showNewVariableForm = false;
    const rules = this.newVariableForm.value.rules;

    if (this.editIndex !== null && this.editIndex >= 0) {
      const updatedVar = {
        EnvVariable: rules[0].name,
        Value: rules[0].value
      };
      this.envList[this.editIndex] = updatedVar;
      this.editIndex = null;
    } else {
      const newVars = rules.map((rule: any) => ({
        EnvVariable: rule.name,
        Value: rule.value
      }));
      this.envList = [...this.envList, ...newVars];
    }

    const uniqueMap = new Map<string, any>();
    this.envList.forEach((item: any) => {
      uniqueMap.set(item.EnvVariable, item);
    });
    this.envList = Array.from(uniqueMap.values());
    this.addEnvVariables(this.envList);
    this.rulesFormArray.clear();
  }

  get submitVariableButtonLabel(): string {
    return this.editIndex !== null && this.editIndex >= 0 ? 'Update' : 'Add Env to List';
  }
  
  openRawEditor() {
    this.fileUploadError = null;
    this.rawEditorModel.open();
  }
  closeModal(data: any) {
    this.rawEditorModel.dismiss();
  }

  onVariablesUpdated(updated: { EnvVariable: string; Value: string }[]) {
    this.envList = updated;
    this.addEnvVariables(this.envList);
  }
  addEnvVariables(data: any) {
    this.updatedReq = {
      data: data.reduce((acc: any, item: any) => {
        acc[item.EnvVariable] = item.Value;
        return acc;
      }, {} as { [key: string]: string })
    }
    if (!this.canAddVariables) {
      this.envDetails.emit(this.updatedReq);
      return;
    }

  }
  private mapEnvVariables(data: Record<string, any>): { EnvVariable: string; Value: any }[] {
    return Object.entries(data).map(([key, value]) => ({
      EnvVariable: key,
      Value: value
    }));
  }

  nameValueDependencyValidator(group: AbstractControl): ValidationErrors | null {
    const name = group.get('name')?.value;
    const value = group.get('value')?.value;

    if (!name && !value) return null;
    if (name && !value) {
      return { valueRequired: true };
    }

    return null;
  }

  duplicateNameValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) {
      return null;
    }
    
    const isDuplicate = this.envList.some((env: any) => env.EnvVariable === value);
    return isDuplicate ? { duplicateName: true } : null;
  }

  editDetails(index: number): void {
    const secret = this.envList[index];

    this.showNewVariableForm = true;
    this.editIndex = index;

    this.rulesFormArray.clear();
    this.rulesFormArray.push(this.fb.group({
      name: [secret.EnvVariable, [Validators.required, Validators.maxLength(253), Validators.pattern('^[A-Za-z0-9._-]+$')]],
      value: [secret.Value, [Validators.required]]
    }));
  }
  deleteDetails(index: number) {
    const envData = this.envList[index];
    this.editIndex = index;
    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.selectedItem = 'environment variable';
    modalRef.componentInstance.message = 'Are you sure you want to proceed?';

    modalRef.result.then(
      (result) => {
        if (result) {
          this.envList.splice(index, 1);
          this.editIndex = -1;
          this.addEnvVariables(this.envList);
        }
      });
  }

  private loadEnvironmentVariables(): void {
  this.envList = [];

  if (this.canAddVariables && this.deploymentdetails) {
    this.envList = this.mapEnvVariables(
      this.deploymentdetails.environment || {}
    );
    return;
  }

  if (!this.canAddVariables) {
    if (this.envDataFromParent?.data) {
      this.envList = this.mapEnvVariables(
        this.envDataFromParent.data
      );
    } else {
      this.envList = [];
    }
  }
}
  savePendingFormData(): void {
    if (this.showNewVariableForm && this.newVariableForm.valid) {
      this.addVariable();
    }
  }

  createEnvironmentVariable() {
    if (!this.updatedReq) {
      return
    }
    const req = {
      environment: this.updatedReq?.data || {},
    }
    this.deploymentsService.updateDeployment(this.deploymentId, req).subscribe({
      next: (res: any) => {
        this.envList = this.mapEnvVariables(res.data.environment || {});
        this.deploymentdetails.environment = res.data.environment || {};
        this.toaster.success('Environment variables updated successfully');
        this.saveSuccess.emit();
      },
      error: (err) => {
        this.toaster.error(err);
      }
    });
   
  }

  onFileUploaded(event: Event) {
    this.fileUploadError = null;
    const input = event.target as HTMLInputElement;
    if (!input || !input.files || input.files.length === 0) {
      return;
    }
    const file = input.files[0];
    const fileName = file.name;
    const extension = fileName.split('.').pop()?.toLowerCase();

    // Validate the uploaded file format.
    if (extension !== 'env' && extension !== 'json' && !fileName.endsWith('.env')) {
      this.fileUploadError = 'Unsupported file format. Only .env and .json files are supported.';
      this.toaster.error('Unsupported file format. Only .env and .json files are supported.');
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const namePattern = /^[A-Za-z0-9._-]+$/;
      const newVars: { EnvVariable: string; Value: string }[] = [];
      let hasInvalid = false;

      if (extension === 'json') {
        try {
          const parsed = JSON.parse(content);
          if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            throw new Error('Invalid JSON format');
          }
          // Validate JSON keys and values
          for (const [key, value] of Object.entries(parsed)) {
            if (!namePattern.test(key) || key.length > 253) {
              this.toaster.error(`Invalid key format in JSON: ${key}`);
              input.value = '';
              return;
            }
            newVars.push({ EnvVariable: key, Value: String(value) });
          }
        } catch (err) {
          this.fileUploadError = 'Invalid JSON format. Please upload a valid JSON file.';
          this.toaster.error('Invalid environment variable JSON format');
          input.value = '';
          return;
        }
      } else {
        // Parse .env format
        try {
          const lines = content.split(/\r?\n/);
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line || line.startsWith('#')) {
              continue;
            }
            const match = line.match(/^([\w.-]+)\s*=\s*(.*)$/);
            if (!match) {
              hasInvalid = true;
              continue;
            }
            const key = match[1];
            let value = match[2].trim();
            // remove quotes if present
            if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
              value = value.substring(1, value.length - 1);
            }
            if (!namePattern.test(key) || key.length > 253) {
              hasInvalid = true;
              continue;
            }
            newVars.push({ EnvVariable: key, Value: value });
          }
        } catch (err) {
          this.fileUploadError = 'Invalid environment variable format';
          this.toaster.error('Invalid environment variable format');
          input.value = '';
          return;
        }
      }

      // Merge and deduplicate
      this.envList = [...this.envList];
      const uniqueMap = new Map<string, any>();
      this.envList.forEach((item: any) => {
        uniqueMap.set(item.EnvVariable, item);
      });
      newVars.forEach((item: any) => {
        uniqueMap.set(item.EnvVariable, item);
      });
      this.envList = Array.from(uniqueMap.values());
      this.addEnvVariables(this.envList);

      if (hasInvalid) {
        this.fileUploadError = 'Some environment variables are invalid and were not added.';
        this.toaster.error('Some environment variables are invalid and were not added.');
      } else {
        this.toaster.success('Environment variables uploaded successfully');
      }
      input.value = '';
    };
    reader.readAsText(file);
  }
}
