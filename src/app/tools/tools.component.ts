import { Component, OnDestroy, OnInit } from '@angular/core';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions, GridApi } from 'ag-grid-community';
import { IAthlete, ListItem } from '../shared/modal/list-item.model';
import { DeploymentsService } from '../services/deployments.service';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';
import { Observable, Subscription } from 'rxjs';
import { NgForOf, NgIf } from '@angular/common';
import { CardGroupComponent, CardComponent, CardBodyComponent
} from '@coreui/angular';
@Component({
  selector: 'app-tools',
  standalone: true,
  imports: [NgIf,NgForOf, AgGridModule, CardGroupComponent, CardComponent, CardBodyComponent],
  providers: [DeploymentsService],
  templateUrl: './tools.component.html',
  styleUrl: './tools.component.scss'
})
export class ToolsComponent implements OnInit, OnDestroy{

  envId: string = '';
  selectedValue$: Observable<ListItem | null>;
  rowData = [];
  isShowForm = false;
  paginationPageSize = 20;
  imgList : any = [];
  loadDynamicForm = false;
  gridOptions: GridOptions = {
    overlayLoadingTemplate: `
      <div class="ag-overlay-loading-center">
        <div class="spinner"></div>
      </div>
    `,
    onGridReady: (params) => this.onGridReady(params),
  };
  private subscription: Subscription | undefined;

  constructor(private http: DeploymentsService, private store: Store) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
  }

  ngOnInit(): void {
    this.subscription = this.selectedValue$.subscribe(value => {
      if (value) {
        this.envId = value.id;
        // this.getToolsByEnv();
      }
    });

  }

  private gridApi!: GridApi<IAthlete>;
  onGridReady(params: any): void {
    this.gridApi = params.api;
  }

  columnDefs: ColDef[] = [
    { headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1 },
    { headerName: 'Status', field: 'status', sortable: true, filter: true, flex: 1 },
    {
      headerName: 'Action', field: 'action',
      cellRenderer: (params: any) => {
        const container = document.createElement('div');
        container.className = 'action-buttons';

        const editButton = document.createElement('button');
        editButton.innerText = 'Edit';
        editButton.className = 'edit-btn';
        editButton.addEventListener('click', () => this.onEdit(params.data));

        const viewButton = document.createElement('button');
        viewButton.innerText = 'View';
        viewButton.className = 'view-btn';
        viewButton.addEventListener('click', () => this.onView(params.data));

        container.appendChild(editButton);
        container.appendChild(viewButton);

        return container;
      },
      width: 150
    }
  ];

  addTools() {

  }

  onView(id: any) {
    console.log(id)
  }
  onEdit(id: any) {
    console.log(id)
  }

  getAvailableTools(value: any): void {
    this.envId = value.id
    if (this.envId) {
      this.http.getToolsList(this.envId).subscribe((res: any) => {
        this.gridApi?.showLoadingOverlay();
        setTimeout(() => {
          if (res.success) {
            this.rowData = res.data;
          }
          this.gridApi.hideOverlay();
          this.isShowForm = false;
          this.loadDynamicForm = false;
        }, 2000);
      }, error => {
        this.gridApi.hideOverlay();
        this.rowData = [];
      })
    }
  }
  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
