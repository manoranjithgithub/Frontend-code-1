import { Component, EventEmitter, Input, OnInit, Output, ViewChild, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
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
import { DeploymentsService } from '../deployment.service';
import { ModalComponent } from '../../../shared/components/model/model.component';
import { NgbModal, NgbPopoverModule } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationModalComponent } from '../../../shared/components/modal/confirmation-modal/confirmation-modal.component';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { MatIconModule } from '@angular/material/icon';
@Component({
  selector: 'app-deployment-networking',
  standalone: true,
  imports: [AccordionButtonDirective,
    AccordionComponent,
    AccordionItemComponent,
    TemplateIdDirective,
    CalloutComponent,
    FormCheckComponent,
    AlertComponent,
    TooltipDirective,
    ConfirmationModalComponent,CommonModule,
    FormsModule, ModalComponent, ReactiveFormsModule, MatIconModule, NgbPopoverModule],
  templateUrl: './deployment-networking.component.html',
  styleUrl: './deployment-networking.component.scss',
  providers: [DeploymentsService],
  encapsulation: ViewEncapsulation.None
})
export class DeploymentNetworkingComponent implements OnInit{

  @Output() closeModalEvent = new EventEmitter<void>();
    @Input() currentStatus: string = '';
    networkSettingsForm !: FormGroup;
    isGenerateDomain: boolean = false;
    isCustomDomain: boolean = false;
    showAuthenticationData: any;
    endpointStatus:string= '';
    ingressDomain: string = '';
    hide = true;
    customDnsHost = new FormControl;
    isHostDisabled = true;
    showAuthentication = false;
    deploymentId: string = '';
    showCustomDnsHost: boolean = false;
    deploymentdetails: any;

    @ViewChild('confirmationModel') private confirmationModel!: ModalComponent;
    
      public confirmationConfig: any = {
        modalTitle: '',
        width: '500px',
        hideDismissButton: () => true,
        hideCloseButton: () => true,
      };

     constructor(private fb: FormBuilder, private deploymentService: DeploymentsService,
        private toaster: ToastrService, private modalService: NgbModal, private ac: ActivatedRoute
      ) { }
    
    ngOnInit(): void {

      this.networkSettingsForm = this.fb.group({
        service: [''],
        host: [''],
        showAuthentication: [false],
        authentication: this.fb.group({
          username: [''],
          password: ['']
        }),
        customDns: [false],
        customDnsHost: ['']
      });

      this.ac.queryParams.subscribe(params => {
        const depolyementId = params['id'];
        this.deploymentId = depolyementId;
        this.deploymentService.getDeploymentById(depolyementId).subscribe((res: any) => {
          this.deploymentdetails = res.data;
          this.networkSettingsForm.get('service')?.setValue(this.deploymentdetails?.name)
          this.getDeploymentById();
        })
      });

      const environment = localStorage.getItem('environment');
      const envId = environment ? JSON.parse(environment).id : null;

      this.networkSettingsForm.get('service')?.valueChanges.subscribe(value => {
        let envType = '';
        const region = localStorage.getItem('region') || 'ap-south-1a';
        
        if (environment) {
          const envObj = JSON.parse(environment);
          envType = envObj?.type || '';
        }
        const domainSuffix = envType === 'prod'
          ? `${envId}.${region}.lb.nimbuz.cloud`
          : `${envId}.dev.${region}.lb.nimbuz.cloud`;
        this.networkSettingsForm.get('host')?.setValue(`${value}-${domainSuffix}`);
      });
      this.customDnsHost?.valueChanges.subscribe(value => {
        this.networkSettingsForm.get('customDnsHost')?.setValue(value)
      })

    this.deploymentService.getAuthenticatedresponse(envId, this.deploymentId).subscribe((res: any) => {
      this.showAuthenticationData = res.data;
      this.endpointStatus = res.data?.status;
      const customDomain = res.data.customDomain || '';
      const authentication = this.showAuthenticationData?.authentication || null;

      if (customDomain) { this.isHostDisabled = true; }
      this.customDnsHost.setValue(customDomain);

      if (authentication) {
        this.networkSettingsForm.get('showAuthentication')?.setValue(true);
      }

      const authGroup = this.networkSettingsForm.get('authentication') as FormGroup;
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
      if (res.status === "Success") {
        this.ingressDomain = res.data?.app_ingress_domain;
        this.showCustomDnsHost = !!res.data.is_custom_dns;
       
        this.networkSettingsForm.get('customDns')?.setValue(!!res.data.is_custom_dns)
        this.customDnsHost?.setValue(res.data.custom_domain);
      }
    });
  }

  toggleVisibility(): void {
    this.hide = !this.hide;
  }

  toggleHost(event: Event): void {
    this.isHostDisabled = !(event.target as HTMLInputElement).checked;
    const hostControl = this.networkSettingsForm.get('host');
    if (this.isHostDisabled) {
      hostControl?.disable();
      this.customDnsHost?.setValue('')
      this.networkSettingsForm.get('customDnsHost')?.setValue('')
      this.onNetworkingSubmit()
    } else {
      hostControl?.enable();
    }
  }

  onNetworkingSubmit(): void {
    this.isGenerateDomain = false;
    const environment = localStorage.getItem('environment');
    const envId = environment ? JSON.parse(environment).id : null;
    const formValue = this.networkSettingsForm.value
    if (!formValue.showAuthentication) delete formValue.authentication;
    delete formValue.showAuthentication;
    delete formValue.host;
    if (!formValue.customDns) delete formValue.customDnsHost;

    this.deploymentService.createEndpoint(envId, formValue).subscribe((res: any) => {
      if (res && res.status.toLowerCase() === 'success') {
        if (res.data?.customDomain) {
          this.showCustomDnsHost = true;
        } else {
          this.ingressDomain = res.data?.domain;
        }
        this.toaster.success(res.message);
        this.fetchCustomDnsHost();
      } else {
        this.showCustomDnsHost = false;
        this.closeModal()
      }

    })
  }

  deleteEndpoint(){
    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.selectedItem = 'Endpoint';
    modalRef.componentInstance.message = 'Are you sure you want to delete this endpoint?';

    modalRef.result.then(
      (result) => {
        if (result) {
          const environment = localStorage.getItem('environment');
          const envId = environment ? JSON.parse(environment).id : null;
          this.deploymentService.deleteEndpoint(envId, this.deploymentdetails?.name).subscribe((res: any) => {
            if (res.status === "Success") {
              this.toaster.success(res.message);
              this.ingressDomain ='';
            }
          });
        } else {
          console.log('Cancelled delete endpoint!');
        }
      });
  }

  fetchCustomDnsHost() {
    const environment = localStorage.getItem('environment');
    const envId = environment ? JSON.parse(environment).id : null;
    this.deploymentService.getAuthenticatedresponse(envId, this.deploymentId).subscribe((res: any) => {
      this.showAuthenticationData = res.data;
      this.endpointStatus = res.data?.status;
      const customDomain = res.data.customDomain || '';
      const authentication = this.showAuthenticationData?.authentication || null;

      if (customDomain) { this.isHostDisabled = true; }
      this.customDnsHost.setValue(customDomain);

      if (authentication) {
        this.networkSettingsForm.get('showAuthentication')?.setValue(true);
      }

      const authGroup = this.networkSettingsForm.get('authentication') as FormGroup;
      if (authGroup && authentication.username && authentication.password) {
        authGroup.patchValue({
          username: authentication.username,
          password: authentication.password
        });
      }
    });
  }

  
  shouldEnableButtons(): boolean {
    const auth = this.networkSettingsForm.get('showAuthentication')?.value;
    const dns = this.networkSettingsForm.get('customDns')?.value;
    return !!auth || !!dns;
  }

  closeModal() {
    this.networkSettingsForm.get('customDns')?.setValue(false)
    this.customDnsHost?.setValue('');
    this.networkSettingsForm.get('customDnsHost')?.setValue('');
    this.showCustomDnsHost = false;
    // this.confirmationModel.close()
  }

  toggleAuthentication(event: Event): void {
    this.showAuthentication = (event.target as HTMLInputElement).checked;
    this.networkSettingsForm.get('showAuthentication')?.setValue(this.showAuthentication);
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
  get authentication(): FormGroup {
    return this.networkSettingsForm.get('authentication') as FormGroup;
  }
  isInvalid(controlName: string): boolean {
    const control = this.networkSettingsForm.get(controlName);
    return control ? control.invalid && (control.dirty || control.touched) : false;
  }


  copyDomain(domain: string) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(domain);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = domain;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  }
}
