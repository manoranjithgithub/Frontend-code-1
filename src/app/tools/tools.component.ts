import { Component, OnDestroy, OnInit } from '@angular/core';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions, GridApi, CellClickedEvent } from 'ag-grid-community';
import { IAthlete, ListItem } from '../shared/modal/list-item.model';
import { DeploymentsService } from '../services/deployments.service';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';
import { Observable, Subscription } from 'rxjs';
import { NgForOf, NgIf } from '@angular/common';
import {
  CardGroupComponent, CardComponent, CardBodyComponent
} from '@coreui/angular';
import { Router } from '@angular/router';
@Component({
  selector: 'app-tools',
  standalone: true,
  imports: [NgIf, NgForOf, AgGridModule, CardGroupComponent, CardComponent, CardBodyComponent],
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

  constructor(private http: DeploymentsService, private store: Store,
    private router: Router
  ) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
  }

  ngOnInit(): void {
    this.subscription = this.selectedValue$.subscribe(value => {
      if (value) {
        this.envId = value.id;
        this.getAvailableTools(value.id);
      }
    });
   
  }

  private gridApi!: GridApi<IAthlete>;
  onGridReady(params: any): void {
    this.gridApi = params.api;
  }

  columnDefs: ColDef[] = [
    {
      headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1,
      cellStyle: { cursor: 'pointer' },
      onCellClicked: (event: CellClickedEvent) =>
        this.gotoAction(event.data)
    },
    { headerName: 'Status', field: 'status', sortable: true, filter: true, flex: 1 },

  ];

  addTools() {
    this.router.navigate(['/create-tool'])
  }
  gotoAction(params: any) {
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
 
  getToolsByEnv() {

  }
  showToolsTable() {
    this.isShowTable = true;
  }
}
