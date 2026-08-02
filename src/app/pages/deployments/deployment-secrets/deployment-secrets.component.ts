import { Component, EventEmitter, Input, OnInit, OnChanges,
  SimpleChanges, Output, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DeploymentsService } from '../deployment.service';
import { ModalComponent } from '../../../shared/components/model/model.component';
import { RawEditorComponent } from '../../../shared/components/raw-editor/raw-editor.component';
import { MaskPasswordPipe } from '../../../shared/pipes/mask-password.pipe';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationModalComponent } from '../../../shared/components/modal/confirmation-modal/confirmation-modal.component';
import { ActivatedRoute } from '@angular/router';
import { SHARED_IMPORTS } from '../../../shared/shared-imports';
import { PermissionService } from '../../../shared/services/permission.service';

@Component({
  selector: 'app-deployment-secrets',
  standalone: true,
  imports: [ModalComponent, RawEditorComponent, MaskPasswordPipe, SHARED_IMPORTS],
  providers: [DeploymentsService],
  templateUrl: './deployment-secrets.component.html',
  styleUrl: './deployment-secrets.component.scss'
})

export class DeploymentSecretsComponent implements OnInit, OnChanges {

  secretForm!: FormGroup;
  showSecretForm: boolean = false;
  storedEnvironment: any;
  @Input() deploymentdetails: any;
  deploymentId: string = '';

  secretList: any = [];
  updatedReq: any;
  @Input() deploymentData: any;
  @Input() canAddVariables: boolean = false;
  @Input({ required: false }) secretDataFromParent: any;
  @Input() forceDisable: boolean = false;
  @Output() secretDetails = new EventEmitter<any>();
  @Output() saveSuccess = new EventEmitter<void>();

  @ViewChild('rawEditorModel') private rawEditorModel!: ModalComponent;
  deploymentResourceExhausted: boolean = false;

  public modalConfig: any = {
    modalTitle: 'Raw Editor',
    width: '780px',
    height: 'auto',
    hideDismissButton: () => false,
    hideCloseButton: () => true
  };

  showPasswordSet = new Set<number>();
  editIndex: number | null = null;
  isEditSecret: boolean = false;
  @Input() currentStatus: string = '';
  freezeAddNewData: boolean = false;
  isBuilding: boolean = false;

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
    const deploymentResource = resourceUsage.find(
      (res: any) => res.resource_type === 'secrets'
    );
    this.deploymentResourceExhausted = deploymentResource?.remaining === 0;

    this.secretForm = this.fb.group({
      rules: this.fb.array([]),
    });
    
    this.ac.queryParams.subscribe(params => {
      const deploymentId = params['id'];
      this.deploymentId = deploymentId;

      if (deploymentId) {
        this.isEditSecret = true;
        // Use deploymentdetails passed from parent
        const isStopped = this.deploymentdetails?.status?.toLowerCase() === 'stopped';
        const freezeAddNewData =
  this.forceDisable ||
  this.currentStatus?.toLowerCase() === 'building';
        const shouldDisable = freezeAddNewData || !(this.permissionService.canWriteGlobal() || this.permissionService.canAdminGlobal() || this.permissionService.canDeleteForCurrentUser(null, null));
        this.freezeAddNewData = isStopped ? false : shouldDisable;
        this.isBuilding = this.currentStatus?.toLowerCase() === 'building' ? true : false;
        this.handleSecretListLoading();
      } else {
        if (this.deploymentData) {
          this.isEditSecret = false;
          this.deploymentdetails = this.deploymentData;
          this.handleSecretListLoading();
        }
      }
    });

  }
  ngOnChanges(changes: SimpleChanges): void {
  if (
    (changes['deploymentdetails'] && this.canAddVariables) ||
    (changes['secretDataFromParent'] && !this.canAddVariables)

  ) {
    this.handleSecretListLoading();
  }
  const isStopped =
  this.deploymentdetails?.status?.toLowerCase() === 'stopped';

const shouldDisable =
  this.forceDisable ||
  this.currentStatus?.toLowerCase() === 'building';

this.freezeAddNewData = isStopped ? false : shouldDisable;

  this.isBuilding =
    this.currentStatus?.toLowerCase() === 'building';
}

  get rulesFormArray(): FormArray {
    return this.secretForm.get('rules') as FormArray;
  }

  createRule(): FormGroup {
    return this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(253), Validators.pattern('^[A-Za-z0-9._-]+$')]],
      value: ['', [Validators.required ]],
    }, { validators: this.nameValueDependencyValidator });
  }

  addRule(): void {
    this.rulesFormArray.push(this.createRule());
  }

  removeRule(index: number): void {
    this.rulesFormArray.removeAt(index);
  }

  addNewSecretForm(): void {
    this.showSecretForm = !this.showSecretForm;
    this.editIndex = null;
    if (this.showSecretForm) {
      this.rulesFormArray.clear();
      this.addRule();
    }
  }

  addSecret() {
    if (!this.secretForm.valid) {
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

    this.showSecretForm = false;
    const rules = this.secretForm.value.rules;
    if (this.editIndex !== null && this.editIndex >= 0) {
      const updatedSecret = {
        EnvVariable: rules[0].name,
        Value: rules[0].value
      };

      this.secretList[this.editIndex] = updatedSecret;
      this.editIndex = null;
    } else {
      const newSecrets = rules.map((rule: any) => ({
        EnvVariable: rule.name,
        Value: rule.value
      }));

      this.secretList = [...this.secretList, ...newSecrets];
    }

    const uniqueMap = new Map<string, any>();
    this.secretList.forEach((item: any) => {
      uniqueMap.set(item.EnvVariable, item);
    });
    this.secretList = Array.from(uniqueMap.values());
    this.addEnvVariables(this.secretList);
    this.rulesFormArray.clear();
  }

  get submitSecretButtonLabel(): string {
    return this.editIndex !== null && this.editIndex >= 0 ? 'Update' : 'Add Secret to List';
  }
  
  openRawEditor() {
    this.rawEditorModel.open();
  }
  closeModal(data: any) {
    this.rawEditorModel.dismiss();
  }

  onVariablesUpdated(updated: { EnvVariable: string; Value: string }[]) {
    this.secretList = updated;
    this.addEnvVariables(this.secretList);
  }

  savePendingFormData(): void {
    if (this.showSecretForm && this.secretForm.valid) {
      this.addSecret();
    }
  }

  addEnvVariables(data: any) {
    this.updatedReq = {
      data: data.reduce((acc: any, item: any) => {
        acc[item.EnvVariable] = item.Value;
        return acc;
      }, {} as { [key: string]: string })
    }

    if (!this.canAddVariables) {
      
      this.secretDetails.emit({ data: this.secretList });
    }
  }
  togglePassword(index: number): void {
    if (this.showPasswordSet.has(index)) {
      this.showPasswordSet.delete(index);
    } else {
      this.showPasswordSet.add(index);
    }
  }

  isPasswordVisible(index: number): boolean {
    return this.showPasswordSet.has(index);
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

    if (name && !value) {
      return { valueRequired: true };
    }

    if (value && !name) {
      return { nameRequired: true };
    }

    return null;
  }

  editSecret(index: number): void {
    const secret = this.secretList[index];

    this.showSecretForm = true;
    this.editIndex = index;

    this.rulesFormArray.clear();
    this.rulesFormArray.push(this.fb.group({
      name: [secret.EnvVariable, [Validators.required, Validators.maxLength(253), Validators.pattern('^[A-Za-z0-9._-]+$')]],
      value: [secret.Value, [Validators.required]]
    }));
  }
  deleteSecret(index: number) {
    const secret = this.secretList[index];
    this.editIndex = index;
    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.selectedItem = 'Secret';
    modalRef.componentInstance.message = 'Are you sure you want to proceed?';

    modalRef.result.then(
      (result) => {
        if (result) {
          this.secretList.splice(index, 1);
          this.editIndex = -1;
          this.addEnvVariables(this.secretList);
        }
      });
  }

  private handleSecretListLoading(): void {
    this.secretList = [];
    if (!this.deploymentdetails?.name) return;
    if (!this.canAddVariables && this.secretDataFromParent?.data) {
      this.secretList = this.secretDataFromParent.data;
    } else {
      this.secretList = this.mapEnvVariables(this.deploymentdetails?.secret || {});
    }
  }

  createSecretVariable(): void {
    if (!this.updatedReq) {
    this.toaster.error('No changes detected.');
    return;
  }
  

    const req: any = {
      secret: this.updatedReq?.data || {},
    };
    if (String(this.deploymentdetails?.status || '').toLowerCase() === 'stopped') {
      req.action = 'pause';
    }

    if (!this.deploymentId) {
      
      return;
    }

    this.deploymentsService.updateDeployment(this.deploymentId, req).subscribe({
      next: (res: any) => {
        this.secretList = this.mapEnvVariables(res.data.secret || {});
        this.deploymentdetails.secret = res.data.secret || {};
        this.toaster.success('Secrets updated successfully');
        this.saveSuccess.emit();
      },
      error: (err) => {
        this.toaster.error(err);
      }
    });
  }
}
