import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { FormArray, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions, GridApi } from 'ag-grid-community';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective, FormCheckLabelDirective,
  FormDirective, FormCheckComponent,
} from '@coreui/angular';
import { DeploymentsService } from '../services/deployments.service';
import { ModalComponent } from '../shared/model/model.component';
import { Observable, Subscription } from 'rxjs';
import { IAthlete, ListItem } from '../shared/modal/list-item.model';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';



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
  gridApi!: GridApi<IAthlete>;
  gridOptions: GridOptions = {
    overlayLoadingTemplate: `
      <div class="ag-overlay-loading-center">
        <div class="spinner"></div>
      </div>
    `,
    onGridReady: (params) => this.onGridReady(params),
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
        const container = document.createElement('div');
        container.className = 'action-buttons';

        const editButton = document.createElement('button');
        editButton.className = 'btn bi bi-pencil';
        editButton.addEventListener('click', () => this.onEdit(params.data));

        const viewButton = document.createElement('button');
        viewButton.className = 'btn bi bi-eye text-info';
        viewButton.addEventListener('click', () => this.onView(params.data));

        container.appendChild(editButton);
        container.appendChild(viewButton);

        return container;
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
  private subscriptions: Subscription = new Subscription();
  selectedValue$: Observable<ListItem | null>;
  envId: string = '';
  serviceList = [];

  constructor(private http: DeploymentsService, private fb: FormBuilder, private store: Store) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
  }

  ngOnInit(): void {
    this.endpointForm = this.fb.group({
      name: ['', Validators.required],
      host: ['', Validators.required],
      rules: this.fb.array([this.createRule()]),
      showAuthentication: [false],
      authentication: this.fb.group({
        username: [''],
        password: ['']
      })
    });
    this.endpointForm.get('host')?.disable()

    this.subscriptions.add(
      this.endpointForm.get('name')?.valueChanges.subscribe(name => {
        this.updateHostField(name, this.envId);
      })
    );
    this.selectedValue$.subscribe(value => {
      if (value) {
        this.envId = value.id;
        this.updateHostField(this.endpointForm.get('name')?.value, value.id);
        this.getEnvironment();
      }
    });
  }
  getEnvironment() {
    this.isShowForm = false;
    if (this.envId) {
      this.http.getEndPoints(this.envId).subscribe((res: any) => {
        this.gridApi.showLoadingOverlay();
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
    console.log(id)
  }
  onEdit(id: any) {
    console.log(id)
  }
  addEnvironment() {
    this.http.getServiceList(this.envId).subscribe(res => {
      console.log(res)
    })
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
    this.http.createEndPoints(this.envId, formValue).subscribe(res => {

    }, (error) => {
      // this.toastr.error(error, 'Error');
    })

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
  private updateHostField(name: string, id: string): void {
    const updatedHost = `https://${name}.${id}.paas-dev.paas.dilligentech.com`;
    this.endpointForm.get('host')?.setValue(updatedHost, { emitEvent: false });
  }
  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }
}

