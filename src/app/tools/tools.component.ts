import { Component, OnDestroy, OnInit } from '@angular/core';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions, GridApi, CellClickedEvent } from 'ag-grid-community';
import { IAthlete, ListItem } from '../shared/modal/list-item.model';
import { DeploymentsService } from '../services/deployments.service';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';
import { Observable, Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import {
  CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent
} from '@coreui/angular';
import { Router } from '@angular/router';
import { SharedService } from '../services/shared.service';
import { DeploymentTableComponent } from '../deployments/deployment-table/deployment-table.component';
import { ConfigTableComponent } from '../configurations/config-table/config-table.component';
import { SecretsTableComponent } from '../secrets/secrets-table/secrets-table.component';
import { EndpointTableComponent } from '../endpoints/endpoint-table/endpoint-table.component';
@Component({
  selector: 'app-tools',
  standalone: true,
  imports: [AgGridModule, CardGroupComponent, CardComponent,
    CardBodyComponent, CommonModule, DeploymentTableComponent,ConfigTableComponent,
    SecretsTableComponent, EndpointTableComponent,  NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent
  ],
  providers: [DeploymentsService],
  templateUrl: './tools.component.html',
  styleUrl: './tools.component.scss'
})
export class ToolsComponent implements OnInit, OnDestroy {
  isShowTable: boolean = true;
  envId: string = '';
  selectedValue$: Observable<ListItem | null>;
  rowData = [];
  paginationPageSize = 20;
  gridOptions: GridOptions = {
    overlayLoadingTemplate: `
      <div class="ag-overlay-loading-center">
        <div class="spinner"></div>
      </div>
    `,
    onGridReady: (params) => this.onGridReady(params),
  };
  private subscription: Subscription | undefined;
  tableTheme = 'ag-theme-alpine';
  deploymentData = [];
  configData = [];
  secretData = [];
  enpointsData = [];
  isShowToolDetails: boolean = false;

  constructor(private http: DeploymentsService, private store: Store,
    private router: Router, private sharedService: SharedService
  ) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
    this.tableTheme = JSON.parse(`${localStorage.getItem('selectedTheme')}`)
  }

  ngOnInit(): void {
    this.subscription = this.selectedValue$.subscribe(value => {
      if (value) {
        this.envId = value.id;
        this.getAvailableTools(value.id);
      }
    });
    this.sharedService.valueChange$.subscribe(value => {
      this.tableTheme = value;
    });
  }

  private gridApi!: GridApi<IAthlete>;
  onGridReady(params: any): void {
    this.gridApi = params.api;
  }

  columnDefs: ColDef[] = [
    {
      headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1,
      cellStyle: { cursor: 'pointer', textDecoration: 'underline', color: '#39f' },
      onCellClicked: (event: CellClickedEvent) =>
        this.gotoAction(event.data)
    },
    { headerName: 'Status', field: 'status', sortable: true, filter: true, flex: 1 },

  ];

  addTools() {
    this.router.navigate(['/create-tool'])
  }
  gotoAction(params: any) {
    console.log(params)
    this.http.getToolDetailsById(this.envId, params.name).subscribe((res: any) => {
      this.isShowToolDetails = true;
      this.deploymentData = res.data?.deployments;
      this.enpointsData = res.data?.endpoints;
      this.configData = res.data?.configmaps;
      this.secretData = res.data?.secrets;
      console.log(res)
    })
    // this.router.navigate(['/create-tool'], { queryParams: { id: params.name } })
  }

  getAvailableTools(value: any): void {
    this.envId = value
    if (value) {
      this.http.getToolsList(value).subscribe((res: any) => {
        this.gridApi?.showLoadingOverlay();
        setTimeout(() => {
          if (res.success) {
            this.rowData = res.data;
          }
          this.gridApi.hideOverlay();
        }, 100);
      }, error => {
        this.gridApi.hideOverlay();
        this.rowData = [];
      })
    }
  }
  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
  showToolsTable() {
    this.isShowTable = true;
  }
}
