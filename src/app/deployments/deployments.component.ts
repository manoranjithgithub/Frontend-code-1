import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';

import { DefaultHeaderComponent } from 'src/app/layout';
import { ContainerComponent, ShadowOnScrollDirective } from '@coreui/angular';
import { ModalComponent } from '../shared/model/model.component';
import { DeploymentsService } from '../services/deployments.service';
import { SharedService } from '../services/shared.service';
import { Subscription } from 'rxjs';
import { CellClickedEvent, ColDef } from 'ag-grid-community';
import { AgGridTableComponent } from '../shared/ag-grid-table/ag-grid-table.component';
import { AgGridModule } from 'ag-grid-angular';
import { MatIconModule } from '@angular/material/icon';
import { ActionCellRendererComponent } from '../shared/action-cell-renderer/action-cell-renderer.component';
@Component({
  selector: 'app-deployments',
  standalone: true,
  imports: [
    ReactiveFormsModule, CommonModule, RouterLink, RouterOutlet,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, ModalComponent,
    AgGridTableComponent, AgGridModule, MatIconModule
  ],
  templateUrl: './deployments.component.html',
  styleUrls: ['./deployments.component.scss'],
  providers: [DeploymentsService]
})
export class DeploymentsComponent implements OnInit, OnDestroy {
  @ViewChild('createEnvironmentModel') private createEnvironmentModel!: ModalComponent;
  deployments: any[] = [];

  public createEnvironmentConfig: any = {
    modalTitle: 'Create Environment',
    width: '500px',
    hideDismissButton: () => true,
    hideCloseButton: () => true
  };

  environmentForm!: FormGroup;
  submitted = false;

  tableData = [];
  private subscription: Subscription | undefined;

  isLoading$ = this.sharedService.isLoading$;

  constructor(
    private fb: FormBuilder,
    private deploymentsService: DeploymentsService,
    private sharedService: SharedService,
    private router: Router
  ) {
    const storedValue = this.sharedService.getCookie('environment');
    if (storedValue) {
      this.getEnvironment(JSON.parse(storedValue));
    }
  }



  ngOnInit(): void {

    this.initializeForms();
    this.subscription = this.sharedService.envValueChange$.subscribe(value => {
      console.log(value)
      this.getEnvironment(value);
    });

    (window as any).toggleDropdown = this.toggleDropdown.bind(this);
    (window as any).handleAction = this.handleAction.bind(this);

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
      headerName: "Actions",
      field: "actions",
      cellStyle: { cursor: 'pointer' },
      width: 100,
      cellRenderer: ActionCellRendererComponent
    }
  ];

  toggleDropdown(dropdownId: string) {
    const dropdown = document.getElementById(dropdownId);
    if (dropdown) {
      dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
    }
  }

  handleAction(action: string, data: any) {
    console.log(data);
  }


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


}
