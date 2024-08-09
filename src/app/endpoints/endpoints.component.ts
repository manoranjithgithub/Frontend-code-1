import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { FormArray, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions } from 'ag-grid-community';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective, FormCheckLabelDirective,
  FormDirective, FormCheckComponent,
} from '@coreui/angular';
import { DeploymentsService } from '../services/deployments.service';
import { ModalComponent } from '../shared/model/model.component';


@Component({
  selector: 'app-endpoints',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, RouterLink, RouterOutlet, AgGridModule,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, InputGroupComponent,
    InputGroupTextDirective, FormControlDirective, CardGroupComponent, CardComponent, FormCheckInputDirective, FormCheckLabelDirective,
    CardBodyComponent, FormsModule, FormDirective, FormCheckComponent, ModalComponent],
  templateUrl: './endpoints.component.html',
  styleUrl: './endpoints.component.scss',
  providers: [DeploymentsService]
})
export class EndpointsComponent implements OnInit {
  paginationPageSize = 20;
  gridApi: any;
  gridOptions: GridOptions = {
    overlayLoadingTemplate: `
      <div class="ag-overlay-loading-center">
        <div class="spinner"></div>
      </div>
    `
  };
  columnDefs: ColDef[] = [
    { headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1 },
    { headerName: 'Endpoint', field: 'endpoint', sortable: true, flex: 1 },
    { headerName: 'Path', field: 'path', sortable: true, flex: 1 },
    { headerName: 'Service', field: 'service', sortable: true, flex: 1 },
    { headerName: 'Authentication', field: 'authentication', sortable: true, flex: 1 },
    {
      headerName: 'Actions',
      cellRenderer: (params: any) => {
        return `
          <button (click)="onView(${params.data.id})" class="btn btn"><i class="bi bi-eye"></i></button>
          <button (click)="onEdit(${params.data.id})"><i class="bi bi-pencil"></i></button>
        `;
      },
      width: 150
    }
  ];

  rowData = [];
  isShowForm: boolean = false;

  endpointForm!: FormGroup;
  submitted = false;
  showAuthentication = false;
  isHostDisabled: boolean = true;

  @ViewChild('confirmationModel') private confirmationModel!: ModalComponent;

  public confirmationConfig: any = {
    modalTitle: '',
    width: '500px',
    hideDismissButton: () => {
      return true;
    },
    hideCloseButton: () => {
      return true;
    },
  };
  domainValue = '3.15.124.155';

  constructor(private http: DeploymentsService, private fb: FormBuilder) { }

  ngOnInit(): void {
    this.endpointForm = this.fb.group({
      name: ['', Validators.required],
      host: ['https://<endpoint-name>.<environment-id>.paas-dev.paas.dilligentech.com ', Validators.required],
      rules: this.fb.array([this.createRule()]),
      showAuthentication: [false],
      authentication: this.fb.group({
        username: [''],
        password: ['']
      })
    });
    this.endpointForm.get('host')?.disable()
  }
  getEnvironment(env: any) {
    console.log(env);
    if (env) {
      this.gridApi.showLoadingOverlay();
      this.http.getEndPoints(env.id).subscribe((res: any) => {
        console.log(res)
        setTimeout(() => {
          if (res.success) {
            this.rowData = res.data;
          }
          this.gridApi.hideOverlay();
        }, 2000);
      }, error => {
        this.gridApi.hideOverlay();
        this.rowData = [];
      });
    }
  }

  createRule(): FormGroup {
    return this.fb.group({
      path: ['', Validators.required],
      path_type: ['', Validators.required],
      service: ['', Validators.required],
      service_port: ['', [Validators.required, Validators.pattern('^[0-9]+$')]]
    });
  }

  addRule() {
    (this.endpointForm.get('rules') as FormArray).push(this.createRule());
  }
  removeRule(index: number) {
    this.rules.removeAt(index);
  }

  get rules(): FormArray {
    return this.endpointForm.get('rules') as FormArray;
  }

  get authentication(): FormGroup {
    return this.endpointForm.get('authentication') as FormGroup;
  }
  isInvalid(controlName: string): boolean {
    const control = this.endpointForm.get(controlName);
    if (control) {
      return control.invalid && (control.dirty || control.touched);
    }
    return false;
  }
  isArrayInvalid(index: number, controlName: string): boolean {
    const control = this.rules.at(index).get(controlName);
    return (control?.invalid ?? false) && ((control?.touched ?? false) || (control?.dirty ?? false));
  }


  onGridReady(params: any) {
    this.gridApi = params.api;
  }
  onView(id: any) {

  }
  onEdit(id: any) {

  }
  addEnvironment() {
    this.isShowForm = true;
  }
  onSubmit() {
    this.submitted = true;
    if (this.endpointForm.invalid) {
      return;
    }
    const formValue = this.endpointForm.getRawValue();
    delete formValue.showAuthentication;
    if (!this.showAuthentication) {
      delete formValue.authentication;
    }
    console.log(formValue)

  }

  toggleAuthentication(event: Event) {
    this.showAuthentication = (event.target as HTMLInputElement).checked;
    this.updateAuthenticationValidation();
  }

  private updateAuthenticationValidation() {
    const authGroup = this.authentication;

    if (this.showAuthentication) {
      authGroup.get('username')?.setValidators(Validators.required);
      authGroup.get('password')?.setValidators(Validators.required);
    } else {
      authGroup.get('username')?.clearValidators();
      authGroup.get('password')?.clearValidators();
    }
    authGroup.get('username')?.updateValueAndValidity();
    authGroup.get('password')?.updateValueAndValidity();
  }
  toggleHost(event: Event): void {
    this.isHostDisabled = !(event.target as HTMLInputElement).checked;
    const hostControl = this.endpointForm.get('host');
    if (this.isHostDisabled) {
      hostControl?.disable();
    } else {
      this.confirmationModel.open()
      hostControl?.enable();
    }
  }
  closeModal() {
    this.confirmationModel.close()
  }
  copyDomainValue(inputElement: any) {
    inputElement.select();
    document.execCommand('copy');
    inputElement.setSelectionRange(0, 0);
  }
}

