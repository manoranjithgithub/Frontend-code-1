import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormGroup, Validators, ReactiveFormsModule, FormsModule, FormBuilder, FormArray, AbstractControl, ValidationErrors } from '@angular/forms';
import { AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective, CalloutComponent, AlertComponent } from '@coreui/angular';
import { DeploymentsService } from '../deployment.service';
import { CommonModule } from '@angular/common';
import { ModalComponent } from '../../../shared/components/model/model.component';
import { RawEditorComponent } from '../../../shared/components/raw-editor/raw-editor.component';
import { ToastrService } from 'ngx-toastr';
import { SharedService } from '../../../shared/services/shared.service';

@Component({
  selector: 'app-environment-variables',
  standalone: true,
  imports: [AccordionButtonDirective, AccordionComponent, AccordionItemComponent,
    TemplateIdDirective, CommonModule, ReactiveFormsModule, FormsModule, CalloutComponent, RawEditorComponent,
    AlertComponent, ModalComponent],
  templateUrl: './environment-variables.component.html',
  styleUrl: './environment-variables.component.scss'
})
export class EnvironmentVariablesComponent implements OnInit {
  newVariableForm!: FormGroup;
  showNewVariableForm: boolean = false;
  storedEnvironment: any;
  deploymentdetails: any;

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
  @Input() deploymentData: any;
  @Input() canAddVariables: boolean = false;
  @Input({ required: false }) envDataFromParent: any;
  deploymentResourceExhausted: boolean = false;

  constructor(private fb: FormBuilder, private deploymentsService: DeploymentsService,
    private sharedService: SharedService, private toaster: ToastrService
  ) {
    this.storedEnvironment = JSON.parse(this.sharedService.getCookie('environment'));

  }

  ngOnInit() {

    const resourceUsage = JSON.parse(this.sharedService.getCookie('resourceUsage'));
    const deploymentResource = resourceUsage.find(
      (res: any) => res.resource_type === 'config_map'
    );
    this.deploymentResourceExhausted = deploymentResource?.remaining === 0;

    this.newVariableForm = this.fb.group({
      rules: this.fb.array([]),
    });
    this.sharedService.deploymentData$.subscribe(data => {
      console.log('Data from super parent:', data);
      this.deploymentdetails = data;
    });
    if (this.deploymentData) {
      this.deploymentdetails = this.deploymentData;
    }
    if (this.storedEnvironment && this.canAddVariables) {
      this.deploymentsService
        .getConfigList(this.storedEnvironment.id, this.deploymentdetails.name)
        .subscribe((res: any) => {
          console.log(res);
          const envVariables = this.mapEnvVariables(res?.data?.data || {});
          this.envList = [...this.envList, ...envVariables];
        });
    }

    if (!this.canAddVariables && this.envDataFromParent?.data) {
      const envVariables = this.mapEnvVariables(this.envDataFromParent.data);
      this.envList = [...this.envList, ...envVariables];
    }

  }

  get rulesFormArray(): FormArray {
    return this.newVariableForm.get('rules') as FormArray;
  }

  createRule(): FormGroup {
    return this.fb.group({
      name: ['', [Validators.required, Validators.pattern('^[A-Za-z0-9_-]+$')]],
      value: ['', Validators.required],
    }, { validators: this.nameValueDependencyValidator });
  }

  addRule(): void {
    this.rulesFormArray.push(this.createRule());
  }

  removeRule(index: number): void {
    this.rulesFormArray.removeAt(index);
  }

  cancelVariableForm(): void {
    this.showNewVariableForm = !this.showNewVariableForm;
    if (this.showNewVariableForm) {
      this.rulesFormArray.clear();
      this.addRule();
    }
  }

  addVariable() {
    console.log(this.newVariableForm.value)
    this.showNewVariableForm = false;
    if (this.newVariableForm.valid) {
      this.newVariableForm.value.rules.forEach((rule: any) => {
        const newVar = {
          EnvVariable: rule.name,
          Value: rule.value
        };
        this.envList = [...this.envList, { ...newVar }];
      });
      this.addEnvVariables(this.envList);
    }
  }
  openRawEditor() {
    this.rawEditorModel.open();
  }
  closeModal(data: any) {
    this.rawEditorModel.dismiss();
  }

  onVariablesUpdated(updated: { EnvVariable: string; Value: string }[]) {
    console.log('Received from child:', updated);
    this.envList = updated;
    this.addEnvVariables(this.envList);
  }
  addEnvVariables(data: any) {
    const req = {
      name: this.deploymentdetails?.name,
      data: data.reduce((acc: any, item: any) => {
        acc[item.EnvVariable] = item.Value;
        return acc;
      }, {} as { [key: string]: string })
    }
    if (!this.canAddVariables) {
      this.envDetails.emit(req);
      return;
    }
    this.deploymentsService.createConfigdata(this.storedEnvironment?.id, req).subscribe((res: any) => {
      console.log(res);
      if (res?.status == 'Success') {
        this.toaster.success(res.message);
        this.deploymentsService.getConfigList(this.storedEnvironment?.id, this.deploymentdetails.name).subscribe((res: any) => {
          console.log(res);
          const envVariables = Object.entries(res.data.data).map(([key, value]) => ({
            EnvVariable: key,
            Value: value
          }));
          this.envList = [...envVariables];
        })
        // this.envDetails.emit(true)
      }
    })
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

    return null;
  }
}
