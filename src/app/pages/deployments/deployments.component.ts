import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { ContainerComponent, ShadowOnScrollDirective } from '@coreui/angular';
import { ModalComponent } from '../../shared/components/model/model.component';
import { DeploymentsService } from '../../shared/services/deployments.service';
import { SharedService } from '../../shared/services/shared.service';
import { Subscription } from 'rxjs';
import { CellClickedEvent, ColDef } from 'ag-grid-community';
import { AgGridTableComponent } from '../../shared/components/ag-grid-table/ag-grid-table.component';
import { AgGridModule } from 'ag-grid-angular';
import { MatIconModule } from '@angular/material/icon';
import { ActionCellRendererComponent } from '../../shared/components/action-cell-renderer/action-cell-renderer.component';
import { LoaderComponent } from '../../shared/components/loader/loader.component';
import { ToastrService } from 'ngx-toastr';
import { DefaultHeaderComponent } from '../../shared/components/layout';
import { environment } from '../../../environments/environment';
@Component({
  selector: 'app-deployments',
  standalone: true,
  imports: [
    ReactiveFormsModule, CommonModule, RouterLink, RouterOutlet,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, ModalComponent,
    AgGridTableComponent, AgGridModule, MatIconModule, LoaderComponent, FormsModule
  ],
  templateUrl: './deployments.component.html',
  styleUrls: ['./deployments.component.scss'],
  providers: [DeploymentsService]
})
export class DeploymentsComponent implements OnInit, OnDestroy {

  @ViewChild('deployGitHubReposModel') private deployGitHubReposModel!: ModalComponent;
  deployments: any[] = [];
  authUrl: string = '';

  public deployGitHubReposConfig: any = {
    modalTitle: 'Deploy GitHub Repository',
    width: '500px',
    height: '1500px',
    hideDismissButton: () => true,
    hideCloseButton: () => true
  };

  environmentForm!: FormGroup;
  submitted = false;
  githubAuthenticated: boolean = false;
  buttonText: string = '';
  tableData = [];
  reposList: any[] = [];
  user: any;
  // userId : string = localStorage.getItem('userId') ?? '';

  private subscription: Subscription | undefined;
  selectedRepo: any = "";
  isDisabled: boolean = true;

  private clientId = environment.gitlab.clientId;
  private redirectUri = environment.gitlab.redirectUri;
  private gitAuthUrl = environment.gitlab.authUrl;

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
    //  if(!storedProject){
    //    this.router.navigate(['/project']);
    //  }
  }

  ngOnInit(): void {
    this.initializeForms();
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
  }

  initializeForms(): void {
    this.environmentForm = this.fb.group({
      environmentName: ['', Validators.required]
    });
  }

  getEnvironment(env: any): void {
    if (env) {
      this.deploymentsService.getDeployments(env.id).subscribe((res: any) => {
        if (res.success) {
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
      headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1,
      cellStyle: { cursor: 'pointer', textDecoration: 'underline', color: '#39f' },
      onCellClicked: (event: CellClickedEvent) =>
        this.gotoAction(event.data)
    },
    {
      headerName: 'Status',
      field: 'availableReplicas',
      sortable: true,
      filter: false,
      flex: 1,
      cellRenderer: (params: any) => this.statusCellRenderer(params),
      cellStyle: { textAlign: 'center' }
    },
    { headerName: 'Replicas', field: 'replicas', sortable: true, filter: false, flex: 1 },
    {
      headerName: 'Created At',
      field: 'createdAt',
      sortable: true,
      filter: false,
      flex: 1,
      sort: 'desc',
      valueFormatter: (params: any) => this.sharedService.formatDate(params.value)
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
    const { availableReplicas, replicas } = params.data;
    const status = availableReplicas === replicas
      ? { text: 'Running', class: 'badge-success' }
      : availableReplicas > 0
        ? { text: 'Degraded', class: 'badge-warning' }
        : { text: 'Down', class: 'badge-danger' };

    return `<span class="badge ${status.class}">${status.text}</span>`;
  }

  gotoAction(params: any) {
    this.router.navigate(['/deployment-logs'], { queryParams: { id: params.name } })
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
}
