import { AfterViewInit, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions, GridApi } from 'ag-grid-community';
import { DefaultHeaderComponent } from 'src/app/layout';
import { ContainerComponent, ShadowOnScrollDirective } from '@coreui/angular';
import { ModalComponent } from '../shared/model/model.component';
import { DeploymentsService } from '../services/deployments.service';
import { Observable, Subscription } from 'rxjs';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';
import { IAthlete, ListItem } from '../shared/modal/list-item.model';

@Component({
  selector: 'app-deployments',
  standalone: true,
  imports: [
    ReactiveFormsModule, CommonModule, RouterLink, RouterOutlet, AgGridModule,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, ModalComponent
  ],
  templateUrl: './deployments.component.html',
  styleUrls: ['./deployments.component.scss'], 
  providers: [DeploymentsService]
})
export class DeploymentsComponent implements OnInit, OnDestroy {
  @ViewChild('createEnvironmentModel') private createEnvironmentModel!: ModalComponent;
  deploymentForm!: FormGroup;
  deployments: any[] = [];
  paginationPageSize = 20;

  columnDefs: ColDef[] = [
    { headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1 },
    {
      headerName: 'Status',
      field: 'availableReplicas',
      sortable: true,
      filter: false,
      flex: 1,
      cellRenderer: (params: any) => this.statusCellRenderer(params),
      cellStyle: (params: any) => this.statusCellStyle(params)
    },
    { headerName: 'Replicas', field: 'replicas', sortable: true, filter: false, flex: 1 },
    {
      headerName: 'Created At',
      field: 'createdAt',
      sortable: true,
      filter: false,
      flex: 1,
      valueFormatter: (params: any) => this.formatDate(params.value)
    }
  ];

  rowData = [];


  public createEnvironmentConfig: any = {
    modalTitle: 'Create Environment',
    width: '500px',
    hideDismissButton: () => true,
    hideCloseButton: () => true
  };

  environmentForm!: FormGroup;
  submitted = false;

  gridOptions: GridOptions = {
    overlayLoadingTemplate: `
      <div class="ag-overlay-loading-center">
        <div class="spinner"></div>
      </div>
    `,
    onGridReady: (params) => this.onGridReady(params),
  };
  private gridApi!: GridApi<IAthlete>;

  selectedValue$: Observable<ListItem | null>;
  private subscription: Subscription | undefined;

  constructor(
    private fb: FormBuilder,
    private deploymentsService: DeploymentsService,
    private store: Store
  ) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
    
  }

  ngOnInit(): void {

    this.initializeForms();
    this.subscription = this.selectedValue$.subscribe(value => {
      if (value) {
        this.getEnvironment(value);
      }
    });
  }



  initializeForms(): void {
    this.deploymentForm = this.fb.group({
      name: ['', Validators.required],
      status: ['', Validators.required],
      instanceCount: ['', [Validators.required, Validators.min(1)]],
      ingressUrl: ['', Validators.required],
      createdTime: ['', Validators.required]
    });

    this.environmentForm = this.fb.group({
      environmentName: ['', Validators.required]
    });
  }

  getEnvironment(env: any): void {
    if (env) {
      this.deploymentsService.getDeployments(env.id).subscribe((res: any) => {
        this.gridApi?.showLoadingOverlay();
        setTimeout(() => {
          if (res.success) {
            this.rowData = res.data;
          }
          this.gridApi.hideOverlay();
        }, 100);
      });
    } else {
      this.createEnvironmentModel.open();
    }
  }

  createEnvironment(): void {
    this.submitted = true;
    if (this.environmentForm.valid) {
      this.closeModal();
    }
  }

  closeModal(): void {
    this.createEnvironmentModel.close();
  }
  onFilterTextBoxChanged() {
    this.gridApi.setGridOption(
      "quickFilterText",
      (document.getElementById("filter-text-box") as HTMLInputElement).value,
    );
  }
  onGridReady(params: any): void {
    this.gridApi = params.api;
  }

  statusCellRenderer(params: any): string {
    const availableReplicas = params.data.availableReplicas;
    const replicas = params.data.replicas;

    if (availableReplicas === replicas) {
      return `Running`;
    } else if (availableReplicas !== replicas && availableReplicas > 0) {
      return `Degraded`;
    } else if (availableReplicas === null) {
      return 'Down';
    } else {
      return 'Unknown';
    }
  }

  statusCellStyle(params: any): { backgroundColor?: string; color?: string } {
    const availableReplicas = params.data.availableReplicas;
    const replicas = params.data.replicas;
    const style: { backgroundColor?: string; color?: string } = {};

    if (availableReplicas === replicas) {
      style.color = 'darkgreen';
    } else if (availableReplicas !== replicas && availableReplicas > 0) {
      style.color = 'darkred';
    } else if (availableReplicas === null) {
      style.color = 'red';
    }

    return style;
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }
  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
