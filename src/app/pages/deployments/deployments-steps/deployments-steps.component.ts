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
import { DeploymentsService } from '../../../shared/services/deployments.service';
import { ToastrService } from 'ngx-toastr';
import { RESOURCES } from '../../../core/constants/resource';
import { SharedService } from '../../../shared/services/shared.service';

@Component({
  selector: 'app-deployments-steps',
  standalone: true,
  imports: [MatStepperModule, ReactiveFormsModule, FormsModule, CommonModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatRadioModule, MatSelectModule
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

  stepOneForm: FormGroup;
  configForm: FormGroup;
  repoListForm: FormGroup;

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

    this.configForm = this._fb.group({
      name: ['', [Validators.required, this.shared.isValidName()]],
      replicas: ['', [Validators.required, Validators.pattern("^[0-9]+$")]],
      instance_type: ['', Validators.required],
      build_command: [''],
      start_command: [''],
      ephemeral_storage: [''],
      storage: [''],
      environment_variables: [''],
      health_endpoint: [''],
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
    stepper.next();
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
  }

  getGitHubRepos() {
    this.deploymentsService.getUserRepos().subscribe((data: any) => {
      if (data.status === 'success') {
        this.reposList = data.data;
      }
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
}
