import { Component, OnDestroy, OnInit } from '@angular/core';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions, GridApi, CellClickedEvent } from 'ag-grid-community';
import { IAthlete } from '../shared/modal/list-item.model';
import { DeploymentsService } from '../services/deployments.service';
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
import { Subscription } from 'rxjs';
import { LoaderComponent } from '../loader/loader.component';
@Component({
  selector: 'app-tools',
  standalone: true,
  imports: [AgGridModule, CardGroupComponent, CardComponent,
    CardBodyComponent, CommonModule, DeploymentTableComponent, ConfigTableComponent,
    SecretsTableComponent, EndpointTableComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent, LoaderComponent
  ],
  providers: [DeploymentsService],
  templateUrl: './tools.component.html',
  styleUrl: './tools.component.scss'
})
export class ToolsComponent implements OnInit, OnDestroy {
  isShowTable: boolean = true;
  envId: string = '';
  rowData = [];
  paginationPageSize = 20;
  gridOptions: GridOptions = {

    onGridReady: (params) => this.onGridReady(params),
  };
  tableTheme = 'ag-theme-alpine';
  deploymentData = [];
  configData = [];
  secretData = [];
  enpointsData = [];
  isShowToolDetails: boolean = false;
  private subscription: Subscription | undefined;

  constructor(private http: DeploymentsService,
    private router: Router, private sharedService: SharedService
  ) {
    this.tableTheme = JSON.parse(`${localStorage.getItem('selectedTheme')}`)
    const storedValue = localStorage.getItem('selectedEnvironment');
    if (storedValue) {
      this.getAvailableTools(JSON.parse(storedValue).id);
    }
  }

  ngOnInit(): void {
    this.subscription = this.sharedService.envValueChange$.subscribe((value: any) => {
      this.getAvailableTools(value.id);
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
  }

  getAvailableTools(value: any): void {
    this.envId = value
    if (value) {
      this.http.getToolsList(value).subscribe((res: any) => {
        if (res.success) {
          this.rowData = res.data;
        }
      }, error => {
        this.rowData = [];
      })
    }
  }
  showToolsTable() {
    this.isShowTable = true;
  }

  onFilterTextBoxChanged() {
    this.gridApi.setGridOption(
      "quickFilterText",
      (document.getElementById("filter-text-box") as HTMLInputElement).value,
    );
  }
  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}
