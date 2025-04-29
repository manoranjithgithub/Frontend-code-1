import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { DeploymentOptions } from '../../../core/models/list-item.model';
import { MatButtonModule } from '@angular/material/button';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelect, MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { RESOURCES } from '../../../core/constants/resource';
import { SharedService } from '../../../shared/services/shared.service';
import { DeploymentsService } from '../deployment.service';
import { ModalComponent } from '../../../shared/components/model/model.component';
import { SelectedRepoDetails } from '../../../core/models/deployment.model';
import { WebsocketService } from '../../../core/services/websocket.service';
import { catchError, Subscription } from 'rxjs';
import { auto } from '@popperjs/core';
import { EnvironmentVariablesComponent } from '../environment-variables/environment-variables.component';
import { DeploymentSecretsComponent } from '../deployment-secrets/deployment-secrets.component';

@Component({
  selector: 'app-create-deployments',
  standalone: true,
  imports: [MatStepperModule, ReactiveFormsModule, FormsModule, CommonModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatRadioModule, MatSelectModule, ModalComponent,
    EnvironmentVariablesComponent, DeploymentSecretsComponent
  ],
  templateUrl: './create-deployments.component.html',
  styleUrl: './create-deployments.component.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [DeploymentsService, WebsocketService]
})
export class CreateDeploymentsComponent implements OnInit, AfterViewInit, OnDestroy {

  steps = [
    { label: 'General' },
    { label: 'Environment variable' },
    { label: 'Secrets' },
    { label: 'Config as file' }
  ];

  currentStep = 0;

  @ViewChild('stepper') stepper!: MatStepper;
  @ViewChild('deployTypeSelect') deployTypeSelect!: MatSelect;
  @ViewChild('repoSelect') repoSelect!: MatSelect;
  @ViewChild('zipDeploymentModel') public zipDeploymentModel!: ModalComponent;

  public zipDeploymentConfig: any = {
    modalTitle: 'Zip Deployment',
    width: '500px',
    height: '1500px',
    hideDismissButton: () => true,
    hideCloseButton: () => false
  };


  stepOneForm: FormGroup;
  configForm: FormGroup;
  repoListForm: FormGroup;
  branchListForm: FormGroup;

  deployOptions: DeploymentOptions[] = [
    { icon: 'bi-github', name: 'Deploy from GitHub repo', color: '#000', value: 'github' },
    { icon: 'bi-gitlab', name: 'Deploy from GitLab repo', color: 'orange', value: 'gitlab' },
    { icon: 'bi-file-zip', name: 'Deploy zip', color: 'red', value: 'zip' }
  ];
  filteredOptions!: any;
  selectedDeployType!: DeploymentOptions;
  githubAuthenticated: boolean = false;
  gitLabAuthenticated: boolean = false;
  isTypeSelected: boolean = false;
  selectedVCS: string = '';
  userData: any;
  reposList: any;
  resources = RESOURCES;
  selectedResource: any;
  fileUploadForm !: FormGroup;
  allowedFileTypes: string[] = ['.zip', '.rar'];
  fileError: string = '';
  fileExtension: string = '';
  selectedFile: File | null = null;
  branches: any;
  githubRepos: any;
  selectedLabRepo: any;
  selectedHubRepo: any;
  githubRepoDetails: any;
  selectedRepoDetails!: SelectedRepoDetails;
  provider: any;
  messages: any[] = [];
  private wsSubscription!: Subscription;
  enviroinmentChanges: boolean = false;
  secretsChanges: boolean = false;
  envData: any;
  secretData: any;

  constructor(private _fb: FormBuilder, private route: ActivatedRoute, private router: Router,
    private deploymentsService: DeploymentsService, private toaster: ToastrService,
    private shared: SharedService, private websocketService: WebsocketService
  ) {
    this.stepOneForm = this._fb.group({
      type: ['', Validators.required],
      selectedRepo: [''],
      selectedBranch: [''],
      name: ['', [Validators.required, this.shared.isValidName()]],
      replicas: ['', [Validators.required, Validators.pattern("^[0-9]+$")]],
      instance_type: ['', Validators.required],
      build_command: [''],
      start_command: [''],
      ephemeral_storage: [''],
      storage: [''],
      health_endpoint: [''],
      zipFilename: [{ value: '', disabled: true }],
      port: ['']
    });
    this.repoListForm = this._fb.group({
      selectedRepo: ['', Validators.required]
    });
    this.branchListForm = this._fb.group({
      selectedBranch: ['', Validators.required]
    });


    this.configForm = this._fb.group({
      name: ['', [Validators.required, this.shared.isValidName()]],
      replicas: ['', [Validators.required, Validators.pattern("^[0-9]+$")]],
      instance_type: ['', Validators.required],
      build_command: [''],
      start_command: [''],
      ephemeral_storage: [''],
      storage: [''],
      health_endpoint: [''],
      zipFilename: [{ value: '', disabled: true }]
    });


    this.fileUploadForm = this._fb.group({
      fileInput: ['', [Validators.required, this.fileValidator.bind(this)]], // Custom file validator
    });
  }

  ngOnInit(): void {

    this.wsSubscription = this.websocketService.getMessages().subscribe({
      next: (message) => {
        this.messages.push(message);
      },
      error: (err: any) => console.error('WebSocket error:', err),
      complete: () => console.log('WebSocket connection closed')
    });

    this.deploymentsService.getDefualtConfigInfo().subscribe((res: any) => {
      this.configForm.patchValue(res.data)
      this.stepOneForm.patchValue(res.data)
    });

    this.stepOneForm.get('instance_type')?.valueChanges.subscribe(selectedValue => {
      this.selectedResource = this.resources.find(
        resource => `${resource.name}.${resource.class}` === selectedValue
      );
      console.log("Selected Object:", this.selectedResource);
    });
    this.stepOneForm.get('selectedRepo')?.valueChanges.subscribe(selectedValue => {
      const repoDetails = this.reposList.find((item: any) => item.id == selectedValue);
      this.selectedRepoDetails = this.selectedRepoDetails || { repoUrl: null, branchName: '' };

      this.selectedRepoDetails.repoUrl =
        this.selectedVCS === 'gitlab' ? repoDetails.web_url :
          this.selectedVCS === 'github' ? repoDetails.url :
            null;

      this.stepOneForm.get('name')?.setValue(repoDetails.name);
      this.selectedRepoBranch(selectedValue);
    });

  }
  ngAfterViewInit(): void {
    // setTimeout(() => {
    //   this.deployTypeSelect.open();
    //   this.repoSelect.open();
    // });
    this.route.queryParams.subscribe(params => {

      // const provider = params['provider'] || 'gitlab';
      const state = params['state'];
      const code = params['code'];
      const step = code ? 2 : 1;
      console.log(params['provider'])
      // this.selectedVCS = provider;
      // 
      if (step) {
        if (this.stepper) {
          this.stepper['_selectedIndex'] = Number(step) - 1;
          // setTimeout(() => {
          //   this.deployTypeSelect.close();
          //   this.repoSelect.open();
          // }, 100);
        }
      }
      // if (code) {
      //   if (provider === 'github') {
      //     this.deploymentsService.getCallback(code).subscribe((res: any) => {
      //       if (res && res.status?.toLowerCase() === 'success') {
      //         this.getGitHubRepos();
      //       }
      //     });
      //   } else {
      //     this.deploymentsService.getGitLabCallback(code).subscribe((res: any) => {
      //       if (res && res.status?.toLowerCase() === 'success') {
      //         this.getGitLabRepos();
      //       }
      //     });
      //   }
      // }
    });

    this.getUserProfile()
    this.getGitLabUserProfile()
  }
  goNext(stepper: MatStepper) {
    if (this.selectedVCS === 'zip') {
      this.stepper['_selectedIndex'] = 3;
    }
    else {
      stepper.next();
    }
  }

  goBack(stepper: MatStepper) {
    if (this.selectedVCS === 'zip') {
      stepper.selectedIndex = 0;
    }
  }

  connectWithVCS(stepper: MatStepper) {
    this.reposList = [];
    this.isTypeSelected = true;
    this.selectedVCS = this.stepOneForm.value.type;
    if (this.selectedVCS === 'gitHub') {
      // const clientId = 'Ov23liKZe5DtEOt1R2Aa';
      // const redirectUri = encodeURIComponent(window.location.origin + '/create-deployment');
      // const scope = 'user repo';
      // const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=${scope}`;

      // window.location.href = githubAuthUrl;
      if (this.githubAuthenticated) {
        this.getGitHubRepos();
        stepper.next();
      } else {
        this.deploymentsService.integrateWithGitHub().subscribe((res: any) => {
          if (res) {
            const githubAuthUrl = res?.authUrl;
            window.location.href = githubAuthUrl;
          }
        }, error => {
          this.stepOneForm.setErrors({ invalid: true });
        })
      }

    } else if (this.selectedVCS === 'gitlab') {
      if (this.gitLabAuthenticated) {
        this.getGitLabRepos();
        stepper.next();
      } else {
        this.deploymentsService.integrateWithGitLab().subscribe((res: any) => {
          if (res) {
            console.log(res)
            const gitlabAuthUrl = res?.authUrl;
            console.log(gitlabAuthUrl)
            window.location.href = gitlabAuthUrl;
          }
        }, error => {
          this.stepOneForm.setErrors({ invalid: true });
        })
      }
    }
    else if (this.selectedVCS === 'zip') {
      this.zipDeploymentModel.open();
      this.fileUploadForm.reset();
      //stepper.next();
    }
  }


  getGitHubRepos() {
    this.deploymentsService.getUserRepos().subscribe((data: any) => {
      if (data.status?.toLowerCase() === 'success') {
        this.reposList = data.data;
      }
      this.githubRepos = data;
      this.stepOneForm.get('selectedRepo')?.setValue(this.reposList[0]?.id)
      // this.githubRepos = data;
      console.log(data)
    },
      err => {
        console.log(err)
        this.toaster.error('Error in getting user repository');
      })
  }
  getGitLabRepos() {
    this.deploymentsService.getGitLabUserRepos().subscribe((data: any) => {
      if (data.status?.toLowerCase() === 'success') {
        this.reposList = data.data;
      }
      // this.gitLabRepos = data;
      console.log(data)
    },
      err => {
        console.log(err)
        this.toaster.error('Error in getting user repository');
      })
  }

  getUserProfile() {
    this.deploymentsService.getUserProfile().subscribe((data: any) => {
      if (data !== undefined) {
        this.userData = data;
        this.githubAuthenticated = true;
        // localStorage.setItem('userId', this.user?.user_id);
      }
    },
      err => {
        console.log(err)
        this.toaster.error('Error in getting user profile');
      })
  }
  getGitLabUserProfile() {
    this.deploymentsService.getGitLabUserProfile().subscribe((data: any) => {
      if (data.status?.toLowerCase() === 'success') {
        this.userData = data;
        this.gitLabAuthenticated = true;
        // localStorage.setItem('userId', this.user?.user_id);
      }
    },
      err => {
        console.log(err)
        this.toaster.error('Error in getting user profile');
      })
  }
  submitChanges(setpper: MatStepper) {
    if (this.stepOneForm.invalid) {
      this.stepOneForm.markAllAsTouched();
      return;
    }
    console.log(this.stepOneForm.value)
    const environment = this.shared.getCookie('environment');
    const envId = environment ? JSON.parse(environment).id : null;
  }
  isError(controlName: string, errorType: string): boolean {
    const control = this.stepOneForm.controls[controlName];
    return control.hasError(errorType) && control.touched;
  }

  fileValidator(control: any): { [key: string]: boolean } | null {
    const file = control.value;
    if (file) {
      const fileExtension = file.split('.').pop()?.toLowerCase();
      if (!this.allowedFileTypes.includes(`.${fileExtension}`)) {
        return { invalidFileType: true };
      }
    }
    return null;
  }

  onZipUpload(): void {
    if (this.fileUploadForm.invalid) {
      this.fileError = 'Please select a valid file to upload.';
    }
    else {
      const environment = this.shared.getCookie('environment');
      const envId = environment ? JSON.parse(environment).id : null;
      if (this.selectedFile && this.fileExtension && envId) {
        const formData = new FormData();

        if (this.selectedFile) {
          formData.append('file', this.selectedFile, this.selectedFile.name);
        }
        formData.append('type', 'ZIP');

        this.deploymentsService.uploadZipDeployment(envId, formData).subscribe((res: any) => {
          if (res.status === 'Success') {
            this.fileError = '';
            this.zipDeploymentModel.dismiss();
            this.stepOneForm.get('zipFilename')?.patchValue(this.selectedFile?.name);
            this.toaster.success('File uploaded successfully');
          }
        },
          err => {
            if (err instanceof Error) {
              console.error('Error message:', err.message);
              console.error('Stack trace:', err.stack);
            } else {
              console.error('Error:', JSON.stringify(err, null, 2));
            }
            this.stepOneForm.get('zipFilename')?.patchValue('');
            this.stepOneForm.get('name')?.patchValue('');
            this.toaster.error('Error in uploading zip file');
          })
      }
    }
  }

  onFileSelect(event: any): void {
    const file = event.target.files[0];
    const fileInputControl = this.fileUploadForm.get('fileInput');
    if (file) {
      this.selectedFile = file;
      if (file.size > 500_000_000) {
        this.toaster.error('File size too large.');
        this.fileError = 'File size large';
      }
      else if(!fileInputControl?.errors?.['invalidFileType'])  {
        const fileNameWithoutExtension = this.removeFileExtension(file.name);
        this.stepOneForm.get('name')?.patchValue(fileNameWithoutExtension);
        this.fileError = '';
      }
    }
  }

  removeFileExtension(fileName: string): string {
    const fileNameParts = fileName.split('.');
    if (fileNameParts.length > 1) {
      this.fileExtension = fileNameParts.pop()!;
    }
    return fileNameParts.join('.');
  }

  selectedRepoBranch(event: any) {
    if (this.selectedVCS === 'gitlab') {
      this.selectedLabRepo = event;
      this.deploymentsService.getGitLabbranch(this.selectedLabRepo).subscribe((branchDetails: any) => {
        this.branches = branchDetails.data.map((branch: any) => branch.name);
        this.stepOneForm.get('selectedBranch')?.setValue(this.branches[0]);
      });
    } else if (this.selectedVCS === 'github') {
      this.selectedHubRepo = event;
      this.githubRepoDetails = this.githubRepos.data.find((repo: any) => this.selectedHubRepo == repo.id);
      if (this.githubRepoDetails) {
        this.deploymentsService.getGitHubBranch(this.githubRepoDetails.full_name).subscribe((hubBranch: any) => {
          this.branches = hubBranch.data.map((branch: any) => branch.name);
          this.stepOneForm.get('selectedBranch')?.setValue(this.branches[0]);
        });
      } else {
        console.error('Selected Repository not found in the list.');
      }
    }
  }
  goToConfigTab(event: any) {
    this.selectedRepoDetails = this.selectedRepoDetails || { repoUrl: null, branchName: '' };
    this.selectedRepoDetails.branchName = event.value;
  }
  ngOnDestroy() {
    this.wsSubscription.unsubscribe();
    this.websocketService.closeConnection();
  }

  goToStep(index: number) {
    this.currentStep = index;
  }

  next() {
    // this.reviewOpen();
    if (this.currentStep < this.steps.length - 0) {
      this.currentStep++;
    }
    if (this.currentStep == 4) {
      this.router.navigate(['/review-screen'])
      this.reviewOpen();
    }
    console.log(this.envData)
    console.log(this.secretData)
  }

  prev() {
    if (this.currentStep > 0) {
      this.currentStep--;
    }
  }

  selectedType(option: any) {
    this.selectedVCS = option.value;
    // this.reposList = [];
    this.isTypeSelected = true;
    if (this.selectedVCS === 'github') {
      if (this.githubAuthenticated) {
        this.getGitHubRepos();
      } else {
        this.deploymentsService.integrateWithGitHub().subscribe((res: any) => {
          if (res) {
            const githubAuthUrl = res?.authUrl;
            window.location.href = githubAuthUrl;
          }
        }, error => {
          this.stepOneForm.setErrors({ invalid: true });
        })
      }

    } else if (this.selectedVCS === 'gitlab') {
      if (this.gitLabAuthenticated) {
        this.getGitLabRepos();
      } else {
        this.deploymentsService.integrateWithGitLab().subscribe((res: any) => {
          if (res) {
            console.log(res)
            const gitlabAuthUrl = res?.authUrl;
            console.log(gitlabAuthUrl)
            window.location.href = gitlabAuthUrl;
          }
        }, error => {
          this.stepOneForm.setErrors({ invalid: true });
        })
      }
    }
    else if (this.selectedVCS === 'zip') {
      this.zipDeploymentModel.open();
      this.fileUploadForm.reset();
    }
  }
  reviewOpen() {
    //this.router.navigate(['/review-screen']);
    const reviewForm = {
      stepOne: this.stepOneForm.value,
      repoUrl: this.selectedRepoDetails?.repoUrl ?? null
    };
    console.log('review Form Data:', reviewForm);
    this.shared.setReviewForm(reviewForm);

  }
  canNavigateToStep(index: number): boolean {
    if (index <= this.currentStep) return true;
    if (this.currentStep === 0 && this.stepOneForm.invalid) return false;
    return true;
  }

  getEnviroinmentList(event: any) {
    // this.enviroinmentChanges = event;
    this.envData = event;
  }
  getSecretList(event: any) {
    // this.enviroinmentChanges = event;
    this.secretData = event;
  }
  isStepCompleted(index: number): boolean {
    switch (index) {
      case 0:
        return this.stepOneForm.valid;
      case 1:
        return true;
      // return this.enviroinmentChanges === true;
      case 2:
        return true;
      default:
        return false;
    }
  }
  checkAvailablity() {
    if (this.stepOneForm.get('name')?.invalid) {
      this.stepOneForm.markAllAsTouched();
      return;
    }
    const environment = this.shared.getCookie('environment');
    const envId = environment ? JSON.parse(environment).id : null;
    this.deploymentsService.checkDeployNameAvailability(envId, this.stepOneForm.get('name')?.value).subscribe((res: any) => {
      console.log(res);
      if (res?.status == 'Error') {
        this.stepOneForm.get('name')?.setValidators(this.isNameAvailable(false));
        this.stepOneForm.get('name')?.updateValueAndValidity();
      }
    }, catchError => {
      this.stepOneForm.get('name')?.setValidators(this.isNameAvailable(false));
      this.stepOneForm.get('name')?.updateValueAndValidity();
    })
  }
  isNameAvailable(valid: boolean): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) {
        return null;
      }
      return valid ? null : { nameValidation: 'Name must contain only letters, numbers and hyphens' };
    };
  }
}
