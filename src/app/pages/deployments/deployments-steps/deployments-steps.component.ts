import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { DeploymentOptions } from '../../../core/models/list-item.model';
import { MatButtonModule } from '@angular/material/button';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelect, MatSelectModule } from '@angular/material/select';
import { ActivatedRoute } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { RESOURCES } from '../../../core/constants/resource';
import { SharedService } from '../../../shared/services/shared.service';
import { DeploymentsService } from '../deployment.service';
import { ModalComponent } from '../../../shared/components/model/model.component';

@Component({
  selector: 'app-deployments-steps',
  standalone: true,
  imports: [MatStepperModule, ReactiveFormsModule, FormsModule, CommonModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatRadioModule, MatSelectModule, ModalComponent
  ],
  templateUrl: './deployments-steps.component.html',
  styleUrl: './deployments-steps.component.scss',
  encapsulation: ViewEncapsulation.None,
  providers: [DeploymentsService]
})
export class DeploymentsStepsComponent implements OnInit, AfterViewInit {
  @ViewChild('stepper') stepper!: MatStepper;
  @ViewChild('deployTypeSelect') deployTypeSelect!: MatSelect;
  @ViewChild('repoSelect') repoSelect!: MatSelect;
  @ViewChild('zipDeploymentModel') public zipDeploymentModel!: ModalComponent;

  public zipDeploymentConfig: any = {
    modalTitle: 'Zip Deployment',
    width: '500px',
    height: '1500px',
    hideDismissButton: () => true,
    hideCloseButton: () => true
  };
 

  stepOneForm: FormGroup;
  configForm: FormGroup;
  repoListForm: FormGroup;
  branchListForm: FormGroup;

  deployOptions: DeploymentOptions[] = [
    { icon: 'bi-github', name: 'Deploy from GitHub repo', color: '#000', value: 'gitHub' },
    { icon: 'bi-gitlab', name: 'Deploy from GitLab repo', color: 'orange', value: 'gitLab' },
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
  allowedFileTypes: string[] = ['.zip', '.tar', '.rar'];
  fileError: string = '';
  branches:any;
  githubRepos: any;
  selectedLabRepo: any;
  selectedHubRepo: any;
  hubRepoDetails: any;

  constructor(private _fb: FormBuilder, private route: ActivatedRoute,
    private deploymentsService: DeploymentsService, private toaster: ToastrService,
    private shared: SharedService
  ) {
    this.stepOneForm = this._fb.group({
      type: ['', Validators.required],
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
    });

    
    this.fileUploadForm = this._fb.group({
      fileInput: ['', [Validators.required, this.fileValidator.bind(this)]], // Custom file validator
    });
  }

  ngOnInit(): void {
    this.deploymentsService.getDefualtConfigInfo().subscribe((res: any) => {
      this.configForm.patchValue(res.data)
    });

    this.configForm.get('instance_type')?.valueChanges.subscribe(selectedValue => {
      this.selectedResource = this.resources.find(
        resource => `${resource.name}.${resource.class}` === selectedValue
      );
      console.log("Selected Object:", this.selectedResource);
    });
    this.repoListForm.get('selectedRepo')?.valueChanges.subscribe(selectedValue => {
      const repoDetails = this.reposList.find( (item:any ) => item.id === selectedValue);
      this.configForm.get('name')?.setValue(repoDetails.name)
    });

  }
  ngAfterViewInit(): void {
    setTimeout(() => {
      this.deployTypeSelect.open();
      this.repoSelect.open();
    });
    this.route.queryParams.subscribe(params => {
      const step = params['step'];
      if (step) {
        if (this.stepper) {
          this.stepper['_selectedIndex'] = Number(step) - 1;
          setTimeout(() => {
            this.deployTypeSelect.close();
            this.repoSelect.open();
          }, 100)
        }
      }
      if (params['code']) {
        console.log(params['code'])
        this.deploymentsService.getCallback(params['code']).subscribe((res: any) => {
          console.log(res)
          if (res && res.status === 'success') {
            this.getGitHubRepos();
          }
        })
        this.deploymentsService.getGitLabCallback(params['code']).subscribe((res: any) => {
          console.log(res)
          if (res && res.status === 'success') {
            this.getGitLabRepos();
          }
        })
        // this.getGitHubRepos();
        // this.exchangeCodeForToken(params['code']);
      }
    });
    this.getUserProfile()
    this.getGitLabUserProfile()
  }
  goNext(stepper: MatStepper) {
    if(this.selectedVCS === 'zip'){
      this.stepper['_selectedIndex'] = 2;
    }
    else{
    stepper.next();
    }
  }

  goBack(stepper: MatStepper){
    if(this.selectedVCS === 'zip'){
      this.stepper['_selectedIndex'] = 0;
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

    } else if (this.selectedVCS === 'gitLab') {
      if (this.gitLabAuthenticated) {
        this.getGitLabRepos();
        stepper.next();
      } else {
        this.deploymentsService.integrateWithGitLab().subscribe((res: any) => {
          if (res) {
            console.log(res)
            const gitlabAuthUrl = res?.authUrl;
            window.location.href = gitlabAuthUrl;
          }
        }, error => {
          this.stepOneForm.setErrors({ invalid: true });
        })
      }
    }
    else if(this.selectedVCS === 'zip'){
      this.zipDeploymentModel.open();
      this.fileUploadForm.reset();
      //stepper.next();
    }
  }
  

  getGitHubRepos() {
    this.deploymentsService.getUserRepos().subscribe((data: any) => {
      if (data.status === 'success') {
        this.reposList = data.data;
      }
      this.githubRepos = data;
      console.log('GitHubRepoallData', this.githubRepos)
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
      if (data.status === 'success') {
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
      if (data.status === 'success') {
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
    if (this.configForm.invalid) {
      this.configForm.markAllAsTouched();
      return;
    }
  }
  isError(controlName: string, errorType: string): boolean {
    const control = this.configForm.controls[controlName];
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
    else{
    this.fileError = '';
    this.zipDeploymentModel.dismiss();
    //Call backend method to upload zip file to S3 bucket
    this.toaster.success('File uploaded successfully');
  }
  }

  onFileSelect(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const fileNameWithoutExtension = this.removeFileExtension(file.name);
      this.configForm.get('name')?.patchValue(fileNameWithoutExtension)
    }
  }

  removeFileExtension(fileName: string): string {
    const fileNameParts = fileName.split('.');
    if (fileNameParts.length > 1) {
      fileNameParts.pop(); 
    }    
    return fileNameParts.join('.'); 
  }

  selectedRepoBranch(event: any) {
    if(this.selectedVCS === 'gitLab')
    {
      this.selectedLabRepo = event.value;
      console.log('SelectedRepoId', this.selectedLabRepo);
      this.deploymentsService.getGitLabbranch(this.selectedLabRepo).subscribe((branchDetails:any)=>{
        console.log('BranchallDetails', branchDetails);
        this.branches = branchDetails.data.map((branch:any) => branch.name);
        console.log('BranchData', this.branches);
      })
    }
    else if(this.selectedVCS === 'gitHub')
    {
      this.selectedHubRepo = event.value; 
      console.log('SelectedRepoId:', this.selectedHubRepo);
      console.log('GitHubAllRepo', this.githubRepos.data);
      this.hubRepoDetails = this.githubRepos.data.find((repo: any) => this.selectedHubRepo === repo.id);
      console.log('Selected Repository:', this.hubRepoDetails.full_name);
      if (this.hubRepoDetails) 
      {
          this.deploymentsService.getGitHubBranch(this.hubRepoDetails.full_name).subscribe((hubBranch:any)=>{
            console.log('GitHubBranch', hubBranch);
            this.branches = hubBranch.data.map((branch:any) => branch.name);
            console.log('BranchData', this.branches);
          })
      } else {
        console.error('Selected Repository not found in the list.');
      }
    }
  }

}
