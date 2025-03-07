import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { DeploymentOptions } from '../../../core/models/list-item.model';
import { MatButtonModule } from '@angular/material/button';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute } from '@angular/router';
import { DeploymentsService } from '../../../shared/services/deployments.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-deployments-steps',
  standalone: true,
  imports: [MatStepperModule, ReactiveFormsModule, FormsModule, CommonModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatRadioModule, MatSelectModule
  ],
  templateUrl: './deployments-steps.component.html',
  styleUrl: './deployments-steps.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class DeploymentsStepsComponent implements OnInit, AfterViewInit {
  @ViewChild('stepper') stepper!: MatStepper;

  stepOneForm: FormGroup;
  stepTwoForm: FormGroup;

  deployOptions: DeploymentOptions[] = [
    { icon: 'bi-github', name: 'Deploy from GitHub repo', color: '#000', value: 'gitHub' },
    { icon: 'bi-gitlab', name: 'Deploy from GitLab repo', color: 'orange', value: 'gitLab' },
    { icon: 'bi-file-zip', name: 'Deploy zip', color: 'red', value: 'zip' }
  ];
  filteredOptions!: any;
  selectedDeployType!: DeploymentOptions;

  constructor(private _fb: FormBuilder, private route: ActivatedRoute,
    private deploymentsService: DeploymentsService, private toaster: ToastrService
  ) {
    this.stepOneForm = this._fb.group({
      type: ['', Validators.required]
    });

    this.stepTwoForm = this._fb.group({
      replicas: ['', [Validators.required, Validators.pattern("^[0-9]+$")]],
      instanceType: ['', Validators.required],
      buildCmd: [''],
      startCmd: [''],
      ephStorage: [''],
      storage: [''],
      environmentVariables: [''],
      healthEndpoint: [''],
    });
  }

  ngOnInit(): void {
    // this.filteredOptions = this.searchControl.valueChanges.pipe(
    //   startWith(''),
    //   map(value => this._filter(value || ''))
    // );
console.log('step1')
  }
  ngAfterViewInit(): void {
    this.route.queryParams.subscribe(params => {
      // if (params['step'] === '2') {
      //   setTimeout(() => this.stepper.selectedIndex = 1, 0);
      // }

      if (params['code']) {
        console.log(params['code'])
        this.getGitHubRepos();
        // this.exchangeCodeForToken(params['code']);
      }
    });
  }
  goNext(stepper: MatStepper) {
    stepper.next();
  }
  connectWithVCS(stepper: MatStepper) {
    const selectedVCS = this.stepOneForm.value.type;
    if (selectedVCS === 'gitHub') {
      const clientId = 'Ov23liKZe5DtEOt1R2Aa';
      const redirectUri = encodeURIComponent(window.location.origin + '/create-deployment');
      const scope = 'user repo';
      const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=${scope}`;

      window.location.href = githubAuthUrl;
    }
  }

  getGitHubRepos() {
    this.deploymentsService.getUserRepos().subscribe((data: any) => {
      // this.reposList = data;
      console.log(data)
    },
      err => {
        console.log(err)
        this.toaster.error('Error in getting user repository');
      })
  }
}
