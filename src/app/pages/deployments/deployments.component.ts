import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SharedService } from '../../shared/services/shared.service';
import { max, Subscription } from 'rxjs';
import { CellClickedEvent, ColDef } from 'ag-grid-community';
import { ActionCellRendererComponent } from '../../shared/components/action-cell-renderer/action-cell-renderer.component';
import { DeploymentsService } from './deployment.service';
import { UrlCellRendererComponent } from '../../shared/components/url-cell-renderer/url-cell-renderer.component';
import { SHARED_IMPORTS } from '../../shared/shared-imports';

@Component({
  selector: 'app-deployments',
  standalone: true,
  imports: [SHARED_IMPORTS],
  templateUrl: './deployments.component.html',
  styleUrls: ['./deployments.component.scss'],
  providers: [DeploymentsService]
})
export class DeploymentsComponent implements OnInit, OnDestroy {

  tableData: any[] = [];
  subscription?: Subscription;
  sseSub: Subscription | null = null;
  statusSseSub: Subscription | null = null;
  statusPollInterval?: any;
  initialStatusUpdated = false;

  private tabHiddenAt: number | null = null;
  private isTabHidden = false;
  private lastEnv: any = null;
  private gridApi: any;

  private readonly handleStatusReasonMouseOver = (event: MouseEvent) => {
    this.deploymentsService.handleStatusReasonMouseOver(event, '.status-reason-icon');
  };

  private readonly handleStatusReasonMouseOut = (event: MouseEvent) => {
    this.deploymentsService.handleStatusReasonMouseOut(event, '.status-reason-icon');
  };

  getRowId = (params: any) => params.data.id;

  columnDefs: ColDef[] = [
    {
      headerName: 'Name',
      field: 'name',
      sortable: true,
      filter: true,
      // flex: 1,
      minWidth: 250,
      tooltipField: 'name',
      onCellClicked: (event: CellClickedEvent) => this.gotoAction(event.data)
    },
    {
      headerName: 'Date',
      field: 'createdAt',
      sortable: true,
      width: 130,
      filter: 'agTextColumnFilter',
      valueGetter: (params: any) => {
        if (!params.data?.createdAt) return '';
        const date = new Date(params.data.createdAt);
        return isNaN(date.getTime())
          ? ''
          : date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          });
      },
      onCellClicked: (event: CellClickedEvent) => this.gotoAction(event.data)
    },
    {
      headerName: 'URL',
      field: 'name',
      minWidth: 300,
      tooltipField: 'urlTooltip',
      cellRenderer: UrlCellRendererComponent
    },
    {
      headerName: 'Application Status',
      field: 'status',
      flex: 1,
      minWidth: 200,
      cellClass: 'application-status-cell',
      cellRenderer: (params: any) => this.statusCellRenderer(params),
      onCellClicked: (event: CellClickedEvent) => {
        if ((event.event?.target as HTMLElement)?.closest?.('.status-reason-icon')) return;
        this.gotoAction(event.data);
      }
    },
    {
      headerName: 'Last Release Status',
      field: 'releaseStatus',
      flex: 1,
      minWidth: 160,
      cellRenderer: (params: any) => this.statusCellRenderer(params)
    },
    {
      headerName: 'Instance Type',
      field: 'application.instanceType',
      flex: 1,
      minWidth: 150,
      sortable: true,
      filter: false,
      onCellClicked: (event: CellClickedEvent) => this.gotoAction(event.data)
    },
    {
      headerName: 'Actions',
      field: 'actions',
      width: 102,
      minWidth: 102,
      maxWidth: 102,
      pinned: 'right',
      lockPinned: true,
      suppressMovable: true,
      sortable: false,
      filter: false,
      cellRenderer: ActionCellRendererComponent,
      valueGetter: (params) => { return params.data; },
      cellStyle: { cursor: 'pointer' },
      cellRendererParams: {
        additionalParam: 'deployment'
      }
    }
  ];

  constructor(
    private deploymentsService: DeploymentsService,
    private sharedService: SharedService,
    private router: Router,
  ) { }

  onGridReady(params: any): void {
    this.gridApi = params.api;
  }

  ngOnInit(): void {
    const storedEnvironment = localStorage.getItem('environment');
    if (storedEnvironment && storedEnvironment !== 'undefined') {
      this.getDeployment(JSON.parse(storedEnvironment));
    }

    this.subscription = this.sharedService.envValueChange$.subscribe(env => {
      this.sseSub?.unsubscribe();
      this.sseSub = null;
      this.statusSseSub?.unsubscribe();
      this.statusSseSub = null;
      this.tableData = [];
      this.getDeployment(env);
    });

    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    document.addEventListener('mouseover', this.handleStatusReasonMouseOver);
    document.addEventListener('mouseout', this.handleStatusReasonMouseOut);
  }

  getDeployment(env: any): void {
    if (!env || this.sseSub) return;

    this.lastEnv = env;
    this.initialStatusUpdated = false;
    this.sharedService.show();

    let firstEmit = true;

    this.sseSub = this.deploymentsService
      .liveDeploymentData(env.id)
      .subscribe(
        (res: any) => {
          if (res?.deployment) {
            // console.log('SSE deployment data', res.deployment);
            this.updateTableData(res.deployment);
            localStorage.setItem(
              'availableDeployments',
              JSON.stringify(res.deployment.map((x: any) => x.name))
            );
          }

          if (firstEmit) {
            firstEmit = false;
            // Fetch status immediately on load and render table only after the first status refresh
            this.getdeploymentsStatus(true);
            // this.startStatusPolling();
          }
        },
        () => {
          this.tableData = [];
          this.initialStatusUpdated = true;
          this.sharedService.hide();
        }
      );
  }

  handleVisibilityChange = () => {
    if (document.hidden) {
      if (this.isTabHidden) return;
      this.isTabHidden = true;
      this.tabHiddenAt = Date.now();

      this.sseSub?.unsubscribe();
      this.sseSub = null;
      this.statusSseSub?.unsubscribe();
      this.statusSseSub = null;

    } else {
      if (!this.isTabHidden) return;

      const idleTime = Date.now() - (this.tabHiddenAt ?? Date.now());

      this.isTabHidden = false;
      this.tabHiddenAt = null;

      if (this.lastEnv) {
        this.getDeployment(this.lastEnv);
      }
    }
  };

  updateTableData(newData: any[]) {
    if (!this.gridApi) {
      this.tableData = newData.map((item: any) => {
        const { status, ...cleanItem } = item;
        return cleanItem;
      });
      return;
    }

    const itemsToUpdate: any[] = [];
    const itemsToAdd: any[] = [];

    newData.forEach(newItem => {
      const index = this.tableData.findIndex(item => item.id === newItem.id);
      const { status, ...cleanItem } = newItem;

      if (index > -1) {
        const existing = this.tableData[index];
        const hasChanges = Object.keys(cleanItem).some(
          key => existing[key] !== cleanItem[key]
        );

        if (hasChanges) {
          itemsToUpdate.push({ ...existing, ...cleanItem });
          this.tableData[index] = { ...existing, ...cleanItem };
        }
      } else {
        itemsToAdd.push(cleanItem);
        this.tableData.push(cleanItem);
      }
    });

    if (itemsToUpdate.length > 0 || itemsToAdd.length > 0) {
      this.gridApi.applyTransaction({
        update: itemsToUpdate,
        add: itemsToAdd
      });
    }
  }

  statusCellRenderer(params: any): string {
    const meta = this.sharedService.getStatusMeta(params.value);
    const isApplicationStatus = params.colDef?.field === 'status';
    const reasonText = params.data?.statusReason || params.data?.reasonCode || 'No reason available';
    const escapedReasonText = this.deploymentsService.escapeHtml(reasonText);
    const reasonIcon = isApplicationStatus
      ? ` <span class="status-reason-icon" data-status-reason="${escapedReasonText}" aria-label="${escapedReasonText}">
            <i class="bi bi-info-circle"></i>
          </span>`
      : '';

    return `
      <span class="${meta.statusClass} status-with-reason text-capitalize">
        <i class="bi ${meta.icon}"></i> ${meta.label.toLowerCase()}${reasonIcon}
      </span>
    `;
  }

  gotoAction(data: any) {
    this.router.navigate(['/applications/application-details'], {
      queryParams: { id: data.id }
    });
  }

  goToNewDeployment() {
    this.router.navigate(['/applications/create-application']);
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.sseSub?.unsubscribe();
    this.statusSseSub?.unsubscribe();
    this.statusSseSub = null;
    if (this.gridApi) {
      this.gridApi.destroy();
      this.gridApi = null;
    }

    this.tableData = [];
    this.lastEnv = null;
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('mouseover', this.handleStatusReasonMouseOver);
    document.removeEventListener('mouseout', this.handleStatusReasonMouseOut);
    this.deploymentsService.hideStatusReasonTooltip();
  }
  getdeploymentsStatus(initial = false) {
  const finalizeInitial = () => {
    if (initial) {
      this.initialStatusUpdated = true;
      this.sharedService.hide();
    }
  };
  if (!this.tableData?.length) {
    finalizeInitial();
    return;
  }
  if (this.statusSseSub) return;
  const req = {
    environmentId: this.lastEnv?.id,
    workloadIds: this.tableData.map((deployment: any) => deployment.id) || [],
    type: "application"
  };
  this.statusSseSub = this.deploymentsService.getDeploymentStatus(req).subscribe({
    next: (res: any) => {
      const statusMap = new Map<string, { status: string; reasonCode: string; statusReason: string }>(
        (res?.data || [])
          .filter((item: any) => item?.deploymentId)
          .map((item: any) => [
            item.deploymentId,
            {
              status: item.status === 'UNKNOWN' ? 'not available' : (item.status || 'not available'),
              reasonCode: item.reasonCode || '',
              statusReason: item.statusReason || ''
            }
          ])
      );
      this.tableData = this.tableData.map((deployment: any) => ({
        ...deployment,
        status: statusMap.get(deployment.id)?.status ?? 'not available',
        reasonCode: statusMap.get(deployment.id)?.reasonCode ?? '',
        statusReason: statusMap.get(deployment.id)?.statusReason ?? ''
      }));
      this.gridApi?.refreshCells({ force: true });
      finalizeInitial();
    },
    error: (err: any) => {
      console.error('Error fetching deployment status', err);
      finalizeInitial();
    }
  });
}
}
