import { Component, OnInit, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { ListItem, Port, ServiceObject } from 'src/app/shared/modal/list-item.model';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../../shared/store/dropdown.selectors';
import { Observable, Subscription } from 'rxjs';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
} from '@coreui/angular';
import { CommonModule } from '@angular/common';
import { ModalComponent } from '../../shared/model/model.component';
import { DeploymentsService } from 'src/app/services/deployments.service';
import { ToastrService } from 'ngx-toastr';


@Component({
  selector: 'app-create-endpoints',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, RouterLink, RouterOutlet,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, InputGroupComponent,
    InputGroupTextDirective, FormControlDirective, CardGroupComponent, CardComponent, FormCheckInputDirective,
    FormCheckLabelDirective, CardBodyComponent, FormsModule, FormDirective, FormCheckComponent, ModalComponent],
  templateUrl: './create-endpoints.component.html',
  styleUrls: ['./create-endpoints.component.scss'],
  providers: [DeploymentsService]
})
export class CreateEndpointsComponent implements OnInit {
  private subscriptions = new Subscription();
  endpointForm!: FormGroup;
  selectedValue$: Observable<ListItem | null>;
  envId = '';
  serviceOptions: ServiceObject[] = [];
  availablePorts: Port[][] = [];
  isHostDisabled = true;

  @ViewChild('confirmationModel') private confirmationModel!: ModalComponent;

  public confirmationConfig: any = {
    modalTitle: '',
    width: '500px',
    hideDismissButton: () => true,
    hideCloseButton: () => true,
  };

  submitted = false;
  showAuthentication = false;
  domainValue = '3.15.124.155';
  formId: string = '';
  isView: boolean = false;
  pathTypes = [{
    name: 'Prefix',
    value: 'prefix'
  }, {
    name: 'Exact',
    value: 'exact'
  }, {
    name: 'Implementation Specific',
    value: 'implementationSpecific'
  }
  ]

  constructor(private router: Router, private fb: FormBuilder, private store: Store,
    private http: DeploymentsService, private activatedRoute: ActivatedRoute, private toaster: ToastrService) {
    this.initializeForm();
    this.activatedRoute.queryParams.subscribe(params => {
      this.formId = params['id'];
    });
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
    this.envId = JSON.parse(`${localStorage.getItem('selectedEnvironment')}`).id;

  }

  ngOnInit(): void {
    this.http.getServiceList(this.envId).subscribe((service: any) => {
      this.serviceOptions = service.data;
    });
    this.setupSubscriptions();
  }

  initializeForm(): void {
    this.endpointForm = this.fb.group({
      name: ['', Validators.required],
      host: [{ value: '', disabled: true }, Validators.required],
      rules: this.fb.array([this.createRule()]),
      showAuthentication: [false],
      authentication: this.fb.group({
        username: [''],
        password: ['']
      })
    });
  }

  goToEndpoints() {
    this.router.navigate(['/endpoints']);
  }

  createRule(): FormGroup {
    return this.fb.group({
      path: ['', Validators.required],
      path_type: ['', Validators.required],
      service: ['', Validators.required],
      service_port: ['', [Validators.required, Validators.pattern('^[0-9]+$')]]
    });
  }

  addRule(): void {
    (this.endpointForm.get('rules') as FormArray).push(this.createRule());
  }

  removeRule(index: number): void {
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
    return control ? control.invalid && (control.dirty || control.touched) : false;
  }

  isArrayInvalid(index: number, controlName: string): boolean {
    const control = this.rules.at(index).get(controlName);
    return control ? control.invalid && (control.touched || control.dirty) : false;
  }

  setupSubscriptions(): void {
    this.subscriptions.add(
      this.endpointForm.get('name')?.valueChanges.subscribe(name => {
        this.updateHostField(name, this.envId);
      })
    );

    this.subscriptions.add(
      this.selectedValue$.subscribe(value => {
        if (value) {
          this.envId = value.id;
          this.updateHostField(this.endpointForm.get('name')?.value, value.id);

          if (this.formId) {
            this.http.getEndPointsById(value.id, this.formId).subscribe((res: any) => {
              if (res.data) {
                const rulesArray = this.endpointForm.get('rules') as FormArray;
                rulesArray.clear();
                res.data.rules.forEach((rule: any) => {
                  rulesArray.push(this.createRule());
                });
                this.endpointForm.patchValue(res.data);
                const authControls = this.authentication.controls;
                const showAuth = authControls['username'].value || authControls['password'].value;
                this.endpointForm.patchValue({ showAuthentication: showAuth ? true : false });
                this.updateAvailablePorts(res.data.rules || []);
              }
              this.toggleForm(this.endpointForm, true)

            });
          }
        }
      })
    );
  }

  private updateHostField(name: string, id: string): void {
    const updatedHost = `https://${name}.${id}.paas-dev.paas.dilligentech.com`;
    this.endpointForm.get('host')?.setValue(updatedHost, { emitEvent: false });
  }

  private updateAvailablePorts(rules: any[]): void {
    rules.forEach((rule, index) => {
      const selectedService = this.serviceOptions.find(s => s.name === rule.service);
      if (selectedService) {
        this.availablePorts[index] = selectedService.ports;
        this.rules.at(index).patchValue({
          service_port: this.availablePorts[index].find(port => port.number === rule.service_port)?.number || ''
        });
      }
    });
  }

  onServiceChange(index: number): void {
    const selectedServiceId = this.rules.at(index).get('service')?.value;
    const selectedService = this.serviceOptions.find(s => s.name === selectedServiceId);

    if (selectedService) {
      this.availablePorts[index] = selectedService.ports;
      const defaultPort = this.availablePorts[index].length ? this.availablePorts[index][0].number : '';
      this.rules.at(index).patchValue({
        service_port: defaultPort
      });
    }
  }

  toggleHost(event: Event): void {
    this.isHostDisabled = !(event.target as HTMLInputElement).checked;
    const hostControl = this.endpointForm.get('host');
    if (this.isHostDisabled) {
      hostControl?.disable();
    } else {
      this.confirmationModel.open();
      hostControl?.enable();
    }
  }

  onSubmit(): void {
    this.submitted = true;
    if (this.endpointForm.invalid) return;

    const formValue = this.endpointForm.getRawValue();
    if (!formValue.showAuthentication) delete formValue.authentication;
    delete formValue.showAuthentication;

    if (this.formId) {
      this.http.updateEndPointsById(this.envId, this.formId, formValue).subscribe((res: any) => {
        if (res.success) {
          this.toaster.success('Updated Successfully');
          this.router.navigate(['/endpoints']);
        } else {
          this.toaster.error(res.message)
        }
      }, error => {
      });
    } else {
      this.http.createEndPoints(this.envId, formValue).subscribe((res: any) => {
        if (res.success) {
          this.toaster.success('Created Successfully');
          this.router.navigate(['/endpoints']);
        } else {
          this.toaster.error(res.message)
        }
      }, error => {
      });
    }

  }

  toggleAuthentication(event: Event): void {
    this.showAuthentication = (event.target as HTMLInputElement).checked;
    this.endpointForm.get('showAuthentication')?.setValue(this.showAuthentication);
    this.updateAuthenticationValidation();
  }

  private updateAuthenticationValidation(): void {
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

  closeModal(): void {
    this.confirmationModel.close();
  }

  copyDomainValue(inputElement: HTMLInputElement): void {
    inputElement.select();
    document.execCommand('copy');
    inputElement.setSelectionRange(0, 0);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }
  toggleForm(form: FormGroup, disable: boolean) {
    if (disable) {
      form.disable();
    } else {
      form.enable();
    }
    this.isView = disable;
    Object.keys(form.controls).forEach(key => {
      const control = form.get(key);
      if (control instanceof FormArray) {
        control.controls.forEach(group => {
          if (disable) {
            group.disable();
          } else {
            group.enable();
          }
        });
      }
    });
    this.endpointForm.get('host')?.disable()
  }

}
