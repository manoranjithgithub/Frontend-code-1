import { Component, EventEmitter, Input, OnInit, Output, TemplateRef, ViewChild, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { DeploymentsService } from '../deployment.service';
import { ModalComponent } from '../../../shared/components/model/model.component';
import { NgbModal, NgbPopoverModule } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationModalComponent } from '../../../shared/components/modal/confirmation-modal/confirmation-modal.component';
import { ActivatedRoute } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { SHARED_IMPORTS } from '../../../shared/shared-imports';
import { PermissionService } from '../../../shared/services/permission.service';
export interface CustomDomainDetails {
  domainName: string;
  cname: string;
  ipAddresses: string[];
  status: string;
  isMock?: boolean;
}

@Component({
  selector: 'app-deployment-networking',
  standalone: true,
  imports: [SHARED_IMPORTS,
    ConfirmationModalComponent, ModalComponent, NgbPopoverModule],
  templateUrl: './deployment-networking.component.html',
  styleUrl: './deployment-networking.component.scss',
  providers: [DeploymentsService],
  encapsulation: ViewEncapsulation.None
})
export class DeploymentNetworkingComponent implements OnInit {

  @Output() closeModalEvent = new EventEmitter<void>();
  @Input() currentStatus: string = '';
  @Input() forceDisable: boolean = false;
  @ViewChild('dnsSetupModal') dnsSetupModal!: TemplateRef<any>;
  @ViewChild('editDomainModal') editDomainModal!: TemplateRef<any>;
  networkSettingsForm !: FormGroup;
  public formDisabled: boolean = false;
  @Input() deploymentdetails: any;
  freezeAddNewData: boolean = false;
  isGenerateDomain: boolean = false;
  showAuthenticationData: any;
  endpointStatus: string = '';
  ingressDomain: string = '';
  hide = true;
  isHostDisabled = true;
  showAuthentication = false;
  deploymentId: string = '';
  showCustomDnsHost: boolean = false;
  // deploymentdetails: any;
  isPatchedValue: boolean = true;
  submitted: boolean = false;
  showPasswordIcon = false;
  iscustomDnsHostError: boolean = false;
  isDuplicateDomainError: boolean = false;
  configuredDomains: string[] = [];
  editingDomainIndex: number = -1;
  editDomainValue: string = '';
  editDomainError: string = '';
  dnsInfo: any = {
    dnsName: '',
    ipAddress: ''
  };

  // =========================================================================
  // MOCK DATA FOR ADDITIONAL CUSTOM DNS DOMAINS
  // -------------------------------------------------------------------------
  // The Custom DNS API currently supports configuring one domain through the backend.
  // Additional domains added by the user or pre-populated for UI testing are stored
  // in this list to support multiple custom domains in the UI concurrently.
  // =========================================================================
  additionalMockDomains: CustomDomainDetails[] = [
    {
      domainName: 'app.custom-domain.com',
      cname: 'cname.dev.lb.nimbuz.tech',
      ipAddresses: ['13.207.144.189', '13.207.93.101'],
      status: 'Active',
      isMock: true
    }
  ];

  get configuredDomainDetailsList(): CustomDomainDetails[] {
    const list: CustomDomainDetails[] = [];

    // 1. Primary domain(s) from real API integration
    if (this.configuredDomains && this.configuredDomains.length > 0) {
      this.configuredDomains.forEach((domain) => {
        list.push({
          domainName: domain,
          cname: this.ingressDomain || `${domain}.dev.lb.nimbuz.tech`,
          ipAddresses: this.ipAddresses.map(i => i.ip),
          status: 'Active',
          isMock: false
        });
      });
    }

    // 2. Additional domains driven by mock data for UI validation
    if (this.additionalMockDomains && this.additionalMockDomains.length > 0) {
      this.additionalMockDomains.forEach(mockDomain => {
        const existsInApi = list.some(d => d.domainName.toLowerCase() === mockDomain.domainName.toLowerCase());
        if (!existsInApi) {
          list.push(mockDomain);
        }
      });
    }

    return list;
  }

  get customDnsHost(): AbstractControl {
    return this.networkSettingsForm.get('customDnsHost')!;
  }

  populateConfiguredDomains(customDomain: string | string[] | null | undefined): void {
    if (!customDomain) {
      this.configuredDomains = [];
      return;
    }
    if (Array.isArray(customDomain)) {
      this.configuredDomains = customDomain.filter(d => !!d && d.trim() !== '');
    } else if (typeof customDomain === 'string') {
      this.configuredDomains = customDomain
        .split(',')
        .map(d => d.trim())
        .filter(d => d.length > 0);
    }
    this.showCustomDnsHost = this.configuredDomains.length > 0;
  }
  copiedButtonId: string = '';
  ipAddresses = [
    { ip: '13.207.144.189', id: 'ip-1-copy' },
    { ip: '13.207.93.101', id: 'ip-2-copy' }
  ];
  readonly dnsSetupContent = {
    step1: {
      label: 'Step 1',
      description: 'Go to your domain provider and open DNS settings for your domain.'
    },
    step2: {
      label: 'Step 2',
      description: 'Choose one of the following methods.'
    },
    methods: [
      {
        title: 'Using CNAME',
        instructions: [
          'Add a CNAME record.',
          'In the Host/Name field, enter your subdomain (for example: www or app).',
          'Use the CNAME value shown here in the Value / Points To field.'
        ]
      },
      {
        title: 'Using A Record (IP Addresses)',
        instructions: [
          'Point your A record to the IP address below:',
          'Enter your root domain (@) or subdomain in the Host/Name field.',
          'Use either one of the available IPs or both IPs as A records.'
        ]
      }
    ],
    step3: {
      label: 'Step 3',
      description: 'Save your changes. It may take a few minutes for changes to take effect.'
    }
  };

  // enableAuth: boolean = false;
  // enableCustomDns: boolean = false;
  activeSetting: 'dns' | 'auth' | null = null;

  // Custom validator to check for protocol in domain
  noProtocolValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) {
      return null;
    }
    const hasProtocol = value.includes('https://') || value.includes('http://');
    return hasProtocol ? { protocolNotAllowed: true } : null;
  }
  isBuilding: boolean = false;

  rowDuplicateValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) return null;
    const trimmed = value.trim().toLowerCase();

    // Check duplicate across existing configured domains (API + mock)
    const existingConfigured = this.configuredDomainDetailsList.map(d => d.domainName.toLowerCase());
    if (existingConfigured.includes(trimmed)) {
      return { duplicateDomain: true };
    }

    // Check duplicate across other rows in the FormArray
    if (this.domainRowsFormArray) {
      const rowValues = this.domainRowsFormArray.controls
        .map((c: AbstractControl) => c.get('domainName')?.value?.trim()?.toLowerCase())
        .filter(Boolean);
      const occurrences = rowValues.filter((v: string | undefined) => v === trimmed).length;
      if (occurrences > 1) {
        return { duplicateDomain: true };
      }
    }

    return null;
  }

  get domainRowsFormArray(): FormArray {
    return this.networkSettingsForm.get('domainRows') as FormArray;
  }

  createDomainRow(initialValue: string = ''): FormGroup {
    return this.fb.group({
      domainName: [initialValue, [Validators.required, this.noProtocolValidator.bind(this), this.rowDuplicateValidator.bind(this)]]
    });
  }

  addDomainRow(initialValue: string = ''): void {
    this.domainRowsFormArray.push(this.createDomainRow(initialValue));
  }

  removeDomainRow(index: number): void {
    if (this.domainRowsFormArray.length > 1) {
      this.domainRowsFormArray.removeAt(index);
    }
  }

  resetDomainForm(): void {
    if (this.domainRowsFormArray) {
      this.domainRowsFormArray.clear();
      this.addDomainRow();
    }
    this.networkSettingsForm.get('customDnsHost')?.setValue('');
    this.networkSettingsForm.markAsPristine();
    this.iscustomDnsHostError = false;
    this.isDuplicateDomainError = false;
  }

  constructor(private fb: FormBuilder, private deploymentService: DeploymentsService,
    private toaster: ToastrService, private modalService: NgbModal, private ac: ActivatedRoute,
    public permissionService: PermissionService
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
      customDns: [true],
      customDnsHost: ['', this.noProtocolValidator.bind(this)],
      domainRows: this.fb.array([])
    });
    this.addDomainRow();

    this.freezeAddNewData = this.forceDisable || (this.currentStatus && this.currentStatus?.toLowerCase() === 'building' ? true : false);
    this.isBuilding = this.currentStatus && this.currentStatus?.toLowerCase() === 'building' ? true : false;
    const shouldDisable = this.freezeAddNewData || !(this.permissionService.canWriteGlobal() || this.permissionService.canAdminGlobal() || this.permissionService.canDeleteForCurrentUser(null, null));
    this.formDisabled = shouldDisable;
    if (shouldDisable) {
      this.networkSettingsForm.disable();
    } else {
      this.networkSettingsForm.enable();
    }

    this.ac.queryParams.subscribe(params => {
      const depolyementId = params['id'];
      this.deploymentId = depolyementId;
      this.deploymentService.getDeploymentById(depolyementId).subscribe((res: any) => {
        // Use deploymentdetails passed from parent
        this.networkSettingsForm.get('service')?.setValue(this.deploymentdetails?.name, { emitEvent: false });
        this.populateConfiguredDomains(this.deploymentdetails?.network?.customDomain);
        this.networkSettingsForm.get('customDnsHost')?.setValue('', { emitEvent: false });
        this.dnsInfo = {
          dnsName: (this.configuredDomains.length > 0 ? this.configuredDomains[0] : ''),
          ipAddress: this.deploymentdetails?.ipAddress || '13.207.144.189'
        };
        this.getDeploymentById();
        
        const freezeAddNewData = this.forceDisable || this.currentStatus?.toLowerCase() === 'building' ? true : false;
        this.freezeAddNewData = freezeAddNewData;
        this.isBuilding = this.currentStatus?.toLowerCase() === 'building' ? true : false;        
        const shouldDisable = freezeAddNewData || !(this.permissionService.canWriteGlobal() || this.permissionService.canAdminGlobal() || this.permissionService.canDeleteForCurrentUser(null, null));
        this.formDisabled = shouldDisable;
      })
    });

    const environment = localStorage.getItem('environment');
    const envId = environment ? JSON.parse(environment).id : null;

    this.networkSettingsForm.get('service')?.valueChanges.subscribe(value => {
      this.isPatchedValue = true;
      let envType = '';
      const region = 'ap-south-1a';

      if (environment) {
        const envObj = JSON.parse(environment);
        envType = envObj?.type || '';
      }
      const domainSuffix = envType === 'prod'
        ? `${envId}.${region}.lb.nimbuz.tech`
        : `${envId}.dev.lb.nimbuz.tech`;
      this.networkSettingsForm.get('host')?.setValue(`${value}-${domainSuffix}`);
      this.isPatchedValue = false
    });
    this.networkSettingsForm.get('customDnsHost')?.valueChanges.subscribe(value => {
      this.iscustomDnsHostError = false;
      this.isDuplicateDomainError = false;
      if (!this.isPatchedValue) {
        this.networkSettingsForm.markAsDirty();
      }
    })

    this.deploymentService.getAuthenticatedresponse(envId, this.deploymentId).subscribe((res: any) => {
      this.showAuthenticationData = res.data;
      this.endpointStatus = res.data?.status;
      const customDomain = res.data?.customDomain || '';
      const authentication = this.showAuthenticationData?.authentication || null;

      if (customDomain) {
        this.isHostDisabled = true;
        this.populateConfiguredDomains(customDomain);
      }
      this.networkSettingsForm.get('showAuthentication')?.setValue(!!authentication, { emitEvent: false });
      const authGroup = this.networkSettingsForm.get('authentication') as FormGroup;
      if (authGroup && authentication?.username && authentication.password) {
        authGroup.patchValue({
          username: authentication.username,
          password: '********'
        }, { emitEvent: false });
      } else {
        authGroup.reset('', { emitEvent: false });
      }
      this.isPatchedValue = false;
      this.networkSettingsForm.markAsPristine();
    });
    const authGroup = this.networkSettingsForm.get('authentication') as FormGroup;
    const usernameControl = authGroup.get('username');
    const passwordControl = authGroup.get('password');
    const showAuthControl = this.networkSettingsForm.get('showAuthentication');

    ['host', 'customDns', 'customDnsHost'].forEach(field => {
      const control = this.networkSettingsForm.get(field);
      control?.valueChanges.subscribe((x) => {
        if (this.isPatchedValue) return;
        if (field === 'customDns') {
          // this.enableCustomDns = !!control.value;
        }
        if (usernameControl && passwordControl) {
          usernameControl?.reset('', { emitEvent: false });
          passwordControl?.reset('', { emitEvent: false });
          authGroup.get('username')?.clearValidators();
          authGroup.get('password')?.clearValidators();
          authGroup.get('username')?.updateValueAndValidity();
          authGroup.get('password')?.updateValueAndValidity();
        }
        if (showAuthControl?.value !== false) {
          showAuthControl?.setValue(false, { emitEvent: false });
        }
      });
    });
  }

  getDeploymentById(): void {
    this.deploymentService.getDeploymentById(this.deploymentdetails?.id).subscribe((res: any) => {
      if (res.status.toLowerCase() === "success") {
        this.ingressDomain = res.data?.network?.appIngressDomain;
        const customDomain = res.data.network?.customDomain;
        this.populateConfiguredDomains(customDomain);

        this.networkSettingsForm.get('customDns')?.setValue(this.configuredDomains.length > 0, { emitEvent: false });
        this.networkSettingsForm.markAsPristine();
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
      // Show confirmation modal only if they have already added a domain
      if (this.showCustomDnsHost || this.configuredDomains.length > 0) {
        const modalRef = this.modalService.open(ConfirmationModalComponent);
        modalRef.componentInstance.selectedItem = 'Custom DNS';
        modalRef.componentInstance.message = 'Are you sure you want to disable custom DNS? This will remove your custom domain settings.';

        modalRef.result.then(
          (result) => {
            if (result) {
              // User confirmed
              hostControl?.disable();
              this.configuredDomains = [];
              this.showCustomDnsHost = false;
              this.networkSettingsForm.get('customDnsHost')?.setValue('');
              this.networkSettingsForm.markAsPristine();
              this.dnsInfo = { dnsName: '', ipAddress: '' };
              this.onNetworkingSubmit();
            } else {
              // User cancelled - revert the checkbox state
              this.isHostDisabled = false;
              const customDnsControl = this.networkSettingsForm.get('customDns');
              if (customDnsControl) {
                customDnsControl.setValue(true, { emitEvent: false });
              }
            }
          });
      } else {
        // No domain added yet, proceed directly
        hostControl?.disable();
        this.configuredDomains = [];
        this.showCustomDnsHost = false;
        this.networkSettingsForm.get('customDnsHost')?.setValue('');
        this.networkSettingsForm.markAsPristine();
        this.dnsInfo = { dnsName: '', ipAddress: '' };
      }
    } else {
      hostControl?.enable();
    }
  }

  onNetworkingSubmit(): void {
    this.isGenerateDomain = false;
    const environment = localStorage.getItem('environment');
    const envId = environment ? JSON.parse(environment).id : null;
    const formValue = { ...this.networkSettingsForm.value };
    if (formValue.customDns && this.configuredDomains.length === 0 && (!formValue.customDnsHost || formValue.customDnsHost.trim() === '')) {
      this.iscustomDnsHostError = true;
      return;
    } else {
      this.iscustomDnsHostError = false;
    }
    if (!formValue.showAuthentication) delete formValue.authentication;
    delete formValue.showAuthentication;
    delete formValue.host;
    if (formValue.customDns) {
      formValue.customDnsHost = this.configuredDomains.join(',');
    } else {
      delete formValue.customDnsHost;
    }
    if (this.networkSettingsForm.invalid) {
      this.submitted = true;
      return;
    }

    this.deploymentService.createEndpoint(envId, formValue).subscribe((res: any) => {
      if (res && res.status.toLowerCase() === 'success') {
        if (res.data?.customDomain) {
          this.populateConfiguredDomains(res.data.customDomain);
        } else {
          this.ingressDomain = res.data?.domain;
        }
        this.submitted = false;
        this.toaster.success(res.message);
        this.fetchCustomDnsHost();
      } else {
        this.showCustomDnsHost = false;
        this.closeModal();
      }
      this.networkSettingsForm.markAsPristine();
    });
  }

  onCustomDnsSubmit(): void {
    if (this.domainRowsFormArray && !this.domainRowsFormArray.valid) {
      this.domainRowsFormArray.controls.forEach((control: AbstractControl) => {
        const domainControl = control.get('domainName');
        if (domainControl) {
          domainControl.markAsDirty();
          domainControl.markAsTouched();
        }
      });
      return;
    }

    const enteredDomains: string[] = [];
    if (this.domainRowsFormArray && this.domainRowsFormArray.controls.length > 0) {
      this.domainRowsFormArray.controls.forEach((c: AbstractControl) => {
        const val = c.get('domainName')?.value?.trim();
        if (val) {
          enteredDomains.push(val);
        }
      });
    }

    // Fallback to customDnsHost if domainRows is empty
    if (enteredDomains.length === 0) {
      const rawSingle = this.networkSettingsForm.get('customDnsHost')?.value?.trim();
      if (rawSingle) {
        enteredDomains.push(rawSingle);
      }
    }

    if (enteredDomains.length === 0) {
      this.iscustomDnsHostError = true;
      return;
    }
    this.iscustomDnsHostError = false;

    enteredDomains.forEach(hostname => {
      if (this.configuredDomains.length === 0) {
        const environment = localStorage.getItem('environment');
        const envId = environment ? JSON.parse(environment).id : null;
        this.deploymentService.createEndpoint(envId, { customDnsHost: hostname, customDns: true, service: this.deploymentdetails?.name }).subscribe((res: any) => {
          if (res && res.status.toLowerCase() === 'success') {
            this.configuredDomains = [hostname];
            this.showCustomDnsHost = true;
            this.fetchCustomDnsHost();
          }
        });
      } else {
        const newMockDomain: CustomDomainDetails = {
          domainName: hostname,
          cname: `${hostname}.cname.nimbuz.tech`,
          ipAddresses: ['13.207.144.189', '13.207.93.101'],
          status: 'Active',
          isMock: true
        };
        this.additionalMockDomains.push(newMockDomain);
        this.showCustomDnsHost = true;
      }
    });

    this.toaster.success('Custom DNS updated successfully');
    this.resetDomainForm();
    this.openDnsSetupModal();
  }

  openEditDomainModal(index: number, domain: string): void {
    this.editingDomainIndex = index;
    this.editDomainValue = domain;
    this.editDomainError = '';
    this.modalService.open(this.editDomainModal, {
      centered: true,
      size: 'md'
    });
  }

  onSaveEditDomain(modal: any): void {
    const newDomain = (this.editDomainValue || '').trim();
    if (!newDomain) {
      this.editDomainError = 'Domain name is required.';
      return;
    }
    if (newDomain.includes('http://') || newDomain.includes('https://')) {
      this.editDomainError = 'Please remove https:// or http:// from the domain name.';
      return;
    }
    const allDomains = this.configuredDomainDetailsList.map(d => d.domainName);
    const isDuplicate = allDomains.some((d, idx) => idx !== this.editingDomainIndex && d.toLowerCase() === newDomain.toLowerCase());
    if (isDuplicate) {
      this.editDomainError = 'Domain name is already configured.';
      return;
    }
    this.editDomainError = '';

    const targetItem = this.configuredDomainDetailsList[this.editingDomainIndex];
    if (targetItem && targetItem.isMock) {
      const mockIndex = this.additionalMockDomains.findIndex(d => d.domainName.toLowerCase() === targetItem.domainName.toLowerCase());
      if (mockIndex !== -1) {
        this.additionalMockDomains[mockIndex].domainName = newDomain;
      }
      this.toaster.success('Domain updated successfully');
      modal.close();
      return;
    }

    const updatedDomains = [...this.configuredDomains];
    updatedDomains[this.editingDomainIndex] = newDomain;
    const payloadHost = updatedDomains.join(',');

    const environment = localStorage.getItem('environment');
    const envId = environment ? JSON.parse(environment).id : null;

    this.deploymentService.createEndpoint(envId, { customDnsHost: payloadHost, customDns: true, service: this.deploymentdetails?.name }).subscribe((res: any) => {
      if (res && res.status.toLowerCase() === 'success') {
        this.configuredDomains = updatedDomains;
        this.toaster.success('Domain updated successfully');
        modal.close();
        this.fetchCustomDnsHost();
      } else {
        this.toaster.error('Failed to update domain');
      }
    }, error => {
      this.toaster.error('Error updating domain');
    });
  }

  confirmDeleteDomain(index: number, domain: string): void {
    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.selectedItem = 'Custom Domain';
    modalRef.componentInstance.message = `Are you sure you want to delete ${domain}?`;

    modalRef.result.then((result) => {
      if (result) {
        const targetItem = this.configuredDomainDetailsList[index];
        if (targetItem && targetItem.isMock) {
          this.additionalMockDomains = this.additionalMockDomains.filter(d => d.domainName.toLowerCase() !== targetItem.domainName.toLowerCase());
          this.toaster.success('Domain deleted successfully');
          return;
        }

        const updatedDomains = [...this.configuredDomains];
        updatedDomains.splice(index, 1);
        const payloadHost = updatedDomains.join(',');
        const customDnsActive = updatedDomains.length > 0;

        const environment = localStorage.getItem('environment');
        const envId = environment ? JSON.parse(environment).id : null;

        this.deploymentService.createEndpoint(envId, { customDnsHost: payloadHost, customDns: customDnsActive, service: this.deploymentdetails?.name }).subscribe((res: any) => {
          if (res && res.status.toLowerCase() === 'success') {
            this.configuredDomains = updatedDomains;
            if (updatedDomains.length === 0) {
              this.showCustomDnsHost = false;
              this.dnsInfo = { dnsName: '', ipAddress: '' };
            }
            this.toaster.success('Domain deleted successfully');
            this.fetchCustomDnsHost();
          } else {
            this.toaster.error('Failed to delete domain');
          }
        }, error => {
          this.toaster.error('Error deleting domain');
        });
      }
    });
  }

  onAuthenticationSubmit(): void {
    const authGroup = this.networkSettingsForm.get('authentication') as FormGroup;
    const username = authGroup.get('username')?.value;
    const password = authGroup.get('password')?.value;

    if (!username) {
      this.toaster.error('Username is required');
      return;
    }
    if (!password || password === '') {
      this.toaster.error('Password is required');
      return;
    }

    const environment = localStorage.getItem('environment');
    const envId = environment ? JSON.parse(environment).id : null;

    const authData = {
      username: username,
      password: password
    };

    // Save authentication
    this.deploymentService.createEndpoint(envId, { authentication: authData, service: this.deploymentdetails?.name, customDns: this.networkSettingsForm.get('customDns')?.value }).subscribe((res: any) => {
      if (res && res.status.toLowerCase() === 'success') {
        this.toaster.success('Authentication configured successfully');
        authGroup.markAsPristine();
      } else {
        this.toaster.error('Failed to configure authentication');
      }
    }, error => {
      this.toaster.error('Error configuring authentication');
    });
  }

  cancelAuthentication(): void {
    const authGroup = this.networkSettingsForm.get('authentication') as FormGroup;
    authGroup.reset('', { emitEvent: false });
    this.networkSettingsForm.get('showAuthentication')?.setValue(false, { emitEvent: false });
    this.showAuthentication = false;
    this.showPasswordIcon = false;
    this.toaster.info('Authentication cancelled');
  }

  getEnvId(): string {
    const environment = localStorage.getItem('environment');
    return environment ? JSON.parse(environment).id : 'default';
  }

  deleteEndpoint() {
    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.selectedItem = 'Endpoint';
    modalRef.componentInstance.message = 'Are you sure you want to delete this endpoint?';

    modalRef.result.then(
      (result) => {
        if (result) {
          const environment = localStorage.getItem('environment');
          const envId = environment ? JSON.parse(environment).id : null;
          this.deploymentService.deleteEndpoint(envId, this.deploymentdetails?.name).subscribe((res: any) => {
            if (res.status.toLowerCase() === "success") {
              this.toaster.success(res.message);
              this.ingressDomain = '';
              scrollTo(0, 0);
            }
          }, error => {
            scrollTo(0, 0);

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
      const customDomain = res.data?.customDomain || '';
      const authentication = this.showAuthenticationData?.authentication || null;

      if (customDomain) {
        this.isHostDisabled = true;
        this.populateConfiguredDomains(customDomain);
      }

      this.networkSettingsForm.get('showAuthentication')?.setValue(!!authentication, { emitEvent: false });

      const authGroup = this.networkSettingsForm.get('authentication') as FormGroup;
      if (authGroup && authentication?.username && authentication?.password) {
        authGroup.patchValue({
          username: authentication.username,
          password: '********'
        }, { emitEvent: false });
      } else {
        authGroup.reset('', { emitEvent: false });
      }
      this.showPasswordIcon = false;
    });
  }

  closeModal() {
    this.networkSettingsForm.get('customDns')?.setValue(false);
    this.networkSettingsForm.get('customDnsHost')?.setValue('');
    this.configuredDomains = [];
    this.showCustomDnsHost = false;
    this.dnsInfo = { dnsName: '', ipAddress: '' };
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
    return control ? control.invalid && (control.dirty || control.touched || this.submitted) : false;
  }


  copyDomain(domain: string | null | undefined, buttonId: string = '') {
    const valueToCopy = domain ?? '';
    if (navigator.clipboard) {
      navigator.clipboard.writeText(valueToCopy).then(() => {
        this.copiedButtonId = buttonId;
        setTimeout(() => {
          this.copiedButtonId = '';
        }, 2000);
      });
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = valueToCopy;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      this.copiedButtonId = buttonId;
      setTimeout(() => {
        this.copiedButtonId = '';
      }, 2000);
    }
  }
  open(url?: string) {
    if (!url) return;
    const href = url.startsWith('http') ? url : `https://${url}`;
    window.open(href, '_blank');
  }
  clearPasswordField() {
    const authGroup = this.networkSettingsForm.get('authentication') as FormGroup;
    authGroup.get('password')?.setValue('');
  }
  onPasswordChange() {
    this.showPasswordIcon = true;
  }
  openDnsSetupModal(): void {
    this.modalService.open(this.dnsSetupModal, {
      centered: true,
      size: 'lg',
      windowClass: 'dns-setup-modal-window'
    });
  }
  // onEnableCustomDnsChange(event: any) {
  //   this.networkSettingsForm.get('customDns')?.setValue(event.target.checked);
  // }
  // onEnableAuthChange(event: any) {
  //   this.networkSettingsForm.get('showAuthentication')?.setValue(event.target.checked);
  // }
}
