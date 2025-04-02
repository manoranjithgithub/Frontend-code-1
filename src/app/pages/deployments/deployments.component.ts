import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule, FormControl } from '@angular/forms';
import { ContainerComponent, ShadowOnScrollDirective } from '@coreui/angular';
import { ModalComponent } from '../../shared/components/model/model.component';
import { SharedService } from '../../shared/services/shared.service';
import { map, Observable, startWith, Subscription } from 'rxjs';
import { CellClickedEvent, ColDef } from 'ag-grid-community';
import { AgGridTableComponent } from '../../shared/components/ag-grid-table/ag-grid-table.component';
import { AgGridModule } from 'ag-grid-angular';
import { MatIconModule } from '@angular/material/icon';
import { ActionCellRendererComponent } from '../../shared/components/action-cell-renderer/action-cell-renderer.component';
import { LoaderComponent } from '../../shared/components/loader/loader.component';
import { ToastrService } from 'ngx-toastr';
import { DefaultHeaderComponent } from '../../shared/components/layout';
import { environment } from '../../../environments/environment';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { DeploymentOptions } from '../../core/models/list-item.model';
import { DeploymentsService } from './deployment.service';
import {
  CardBodyComponent, CardComponent, CardGroupComponent, NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective, FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
} from '@coreui/angular';
import { DeploymentReleasesComponent } from '../deployments/deployment-releases/deployment-releases.component';
import { DeploymentSettingsComponent } from '../deployments/deployment-settings/deployment-settings.component';
import { DeploymentSecretsComponent } from '../deployments/deployment-secrets/deployment-secrets.component';
import { DeploymentConfigMapsComponent } from '../deployments/deployment-config-maps/deployment-config-maps.component';
import { DeploymentDetailsComponent } from './deployment-details/deployment-details.component';
@Component({
  selector: 'app-deployments',
  standalone: true,
  imports: [
    ReactiveFormsModule, CommonModule, RouterLink, RouterOutlet,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, ModalComponent,
    AgGridTableComponent, AgGridModule, MatIconModule, LoaderComponent, FormsModule, MatAutocompleteModule, MatFormFieldModule,
    MatInputModule, CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent, FormControlDirective, ModalComponent,
    FormCheckInputDirective, FormCheckLabelDirective, FormDirective, FormCheckComponent, DeploymentReleasesComponent, DeploymentSettingsComponent,
    DeploymentSecretsComponent, DeploymentConfigMapsComponent, DeploymentDetailsComponent
  ],
  templateUrl: './deployments.component.html',
  styleUrls: ['./deployments.component.scss'],
  providers: [DeploymentsService]
})
export class DeploymentsComponent implements OnInit, OnDestroy {

  @ViewChild('deployGitHubReposModel') private deployGitHubReposModel!: ModalComponent;
  @ViewChild('newDeployModel') private newDeployModel!: ModalComponent;
  @ViewChild('showDeployModel') private showDeployModel!: ModalComponent;
  @ViewChild('deployementDetailsModel') private deployementDetailsModel!: ModalComponent;

  deployments: any[] = [];
  authUrl: string = '';
  showconfig: boolean = false;
  renderProjects: boolean = false;

  public deployGitHubReposConfig: any = {
    modalTitle: 'Deploy GitHub Repository',
    width: '500px',
    height: '1500px',
    hideDismissButton: () => true,
    hideCloseButton: () => true
  };

  public newDeployConfig: any = {
    modalTitle: 'New Project',
    width: '500px',
    height: 'auto',
    hideDismissButton: () => true,
    hideCloseButton: () => true
  };

  public showDeployConfig: any = {
    modalTitle: 'Deployment details',
    width: 'auto',
    height: 'auto',
    hideDismissButton: () => true,
    hideCloseButton: () => true
  };

  public modalConfig: any = {
    modalTitle: 'Deployment details',
    width: 'auto',
    height: 'auto',
    hideDismissButton: () => true,
    hideCloseButton: () => true
  };


  environmentForm!: FormGroup;
  submitted = false;
  githubAuthenticated: boolean = false;
  buttonText: string = '';
  tableData: any[] = [];
  reposList: any[] = [];
  user: any;
  // userId : string = localStorage.getItem('userId') ?? '';

  private subscription: Subscription | undefined;
  selectedRepo: any = "";
  isDisabled: boolean = true;
  selectedDeployType!: DeploymentOptions;

  searchControl = new FormControl('');

  deployOptions: DeploymentOptions[] = [
    { icon: 'bi-github', name: 'Deploy from GitHub repo', color: '#000', value: 'gitHub' },
    { icon: 'bi-gitlab', name: 'Deploy from GitLab repo', color: 'orange', value: 'gitLab' },
    { icon: 'bi-file-zip', name: 'Deploy zip', color: 'red', value: 'zip' }
  ];
  filteredOptions!: any;


  private clientId = environment.gitlab.clientId;
  private redirectUri = environment.gitlab.redirectUri;
  private gitAuthUrl = environment.gitlab.authUrl;
  deployForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private deploymentsService: DeploymentsService,
    private sharedService: SharedService,
    private router: Router,
    private active: ActivatedRoute,
    private toaster: ToastrService
  ) {
    const storedEnvironment = this.sharedService.getCookie('environment');
    const storedProject = this.sharedService.getCookie('project');
    if (storedEnvironment && storedEnvironment !== "undefined") {
      this.getEnvironment(JSON.parse(storedEnvironment));
    }

    this.deployForm = this.fb.group({
      replicas: ['', [Validators.required, Validators.pattern("^[0-9]+$")]],
      instanceType: ['', Validators.required],
      buildCmd: [''],
      startCmd: [''],
      ephStorage: [''],
      envVariables: [''],
    });
  }

  ngOnInit(): void {
    this.initializeForms();
    //For testing purpose, to be removed
    this.getEnvironment('env-pkas3u');
    this.subscription = this.sharedService.envValueChange$.subscribe(value => {
      this.getEnvironment(value);
    });
    this.buttonText = "Integrate with GitHub";
    this.deploymentsService.integrateWithGitHub().subscribe((data: any) => {
      this.authUrl = data["authUrl"]
    },
      err => {
        console.log(err)
      });
    this.getUserProfile();
    this.filteredOptions = this.searchControl.valueChanges.pipe(
      startWith(''),
      map(value => this._filter(value || ''))
    );
    
    this.active.queryParams.subscribe(params => {
     if(params['fromProject'] === "true"){
      this.renderProjects = false;
     }
    });
  }
  private _filter(value: string): any[] {
    return this.deployOptions.filter(option => option.name === value);
  }
  initializeForms(): void {
    this.environmentForm = this.fb.group({
      environmentName: ['', Validators.required]
    });
  }

  getEnvironment(env: any): void {
    this.tableData = [
      {"id":"6be443bb-1007-4cfb-a42a-85248d352f4f","user_id":"6be443bb-1007-4cfb-a42a-85248d352f4f","name":"testin-deploy","environment_id":"env-p9dvrs","type":"vcs","provider":"github","repo_url":null,"branch_name":null,"zip_file_name":null,"replicas":"1","instance_type":"atto.r","build_command":null,"start_command":null,"ephemeral_storage":null,"storage":null,"created_at":"2025-01-12T00:00:00+05:30","created_by":"test","updated_by":"test","updated_at":"2025-01-12T00:00:00+05:30","deleted_at":null,"status":"active","health_endpoint":null}
    ]
    if (env) {
      this.deploymentsService.getDeployments(env.id).subscribe((res: any) => {
        if (res.status === "Success") {
          this.tableData = res.data;
        }
      });
    }
  }

  closeModal(): void {
    this.deployGitHubReposModel.close();
  }
  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  columnDefs: ColDef[] = [
    {
      headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1,width:100,
      cellStyle: { cursor: 'pointer', textDecoration: 'underline', color: '#39f' },
      onCellClicked: (event: CellClickedEvent) =>
        this.gotoAction(event.data)
    },
    {
      headerName: 'Status',
      //field: 'availableReplicas',
      field: 'status',
      sortable: true,
      filter: false,
      flex: 1,
      cellRenderer: (params: any) => this.statusCellRenderer(params),
      width:50
    },
    { headerName: 'Id',  field: 'id', sortable: true, filter: false, flex: 1, width:200 },
    //{ headerName: 'Replicas', field: 'replicas', sortable: true, filter: false, flex: 1 },
    {
      headerName: 'Date',
      field: 'created_at',
      sortable: true,
      filter: false,
      flex: 1,
      width:100,
      //sort: 'desc',
      valueFormatter: (params: any) => this.sharedService.formatDate(params.value)
    },
    {
      headerName: 'Status',
      //field: 'availableReplicas',
      field: 'status',
      sortable: true,
      filter: false,
      flex: 1,width:50,
      cellRenderer: (params: any) => this.statusCellRenderer(params),
    },
    {
      headerName: "",
      field: "actions",
      cellStyle: { cursor: 'pointer' },
      width: 50,
      cellRenderer: ActionCellRendererComponent,
      cellRendererParams: {
        additionalParam: 'deployment',
      },
    }
  ];

  statusCellRenderer(params: any): string {
    // const { availableReplicas, replicas } = params.data;
    // const status = availableReplicas === replicas
    //   ? { text: 'Running', class: 'badge-success' }
    //   : availableReplicas > 0
    //     ? { text: 'Degraded', class: 'badge-warning' }
    //     : { text: 'Down', class: 'badge-danger' };

    //return `<span class="badge ${status.class}">${status.text}</span>`;
    const  status  = params.value;
    if(status === "active")
      return `<span class='badge-success'>Active</span>`;
    else if(status === "failed")
      return `<span class='badge-danger'>${status}</span>`;
    else
    return `<span class='badge-warning'>${status}</span>`;
  }

  gotoAction(params: any) {
    //this.router.navigate(['/deployment-logs'], { queryParams: { id: params.name } })
    this.openDetailsModal(params);
  }

  integrateWithGit() {
    if (this.githubAuthenticated) {
      this.getRepos();
    }
    else {
      if (this.authUrl)
        window.location.href = this.authUrl;
      else
        this.toaster.warning("GitHub integration is not available");
    }
  }

  getRepos() {
    this.deploymentsService.getUserRepos().subscribe((data: any) => {
      this.reposList = data;
      this.deployGitHubReposModel.open();
    },
      err => {
        console.log(err)
        this.toaster.error('Error in getting user repository');
      })
  }

  getUserProfile() {
    this.deploymentsService.getUserProfile().subscribe((data: any) => {
      if (data !== undefined) {
        this.user = data;
        this.githubAuthenticated = true;
        this.buttonText = "Deploy GitHub repos";
        // localStorage.setItem('userId', this.user?.user_id);
      }
    },
      err => {
        console.log(err)
        this.toaster.error('Error in getting user profile');
      })
  }

  onDropdownChange() {
    if (this.selectedRepo) {
      console.log('Selected Repo URL:', this.selectedRepo.url);
      this.isDisabled = false;
    }
  }

  createDeployment() {
    this.closeModal();
    this.router.navigate(['/create-deployment'], { state: { repoName: this.selectedRepo.name, repoUrl: this.selectedRepo.url } });
  }
  loginWithGitLab(): void {
    const url = `${environment.gitlab.authUrl}?client_id=${this.clientId}&redirect_uri=${this.redirectUri}&response_type=code&scope=read_user api`;
    window.location.href = url;
  }
  openNewDeployModel() {
    this.newDeployModel.open();
  }
  selectDeployType(type: string) {
    this.showconfig = true;
  }
  closeNewDeployModel() {
    this.newDeployModel.close();
  }
  goToNewDeployModel() {
    this.router.navigate(['/create-deployment'])
  }
  showDeploy() {
    this.showDeployModel.open();
  }

  openDetailsModal(data:any) {
    this.deployementDetailsModel.open('right');
  }
  goToProjects(){
    this.router.navigate(['/deployment/project']);
    this.renderProjects = true;
  }
}
