import { Component, OnDestroy, OnInit } from '@angular/core';
import { DeploymentsService } from '../services/deployments.service';
import { ListItem } from '../shared/modal/list-item.model';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';
import { Observable, Subscription } from 'rxjs';
import { Router, RouterLink } from '@angular/router';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective, FormCheckLabelDirective,
  FormDirective, FormCheckComponent,
} from '@coreui/angular';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions } from 'ag-grid-community';
import { SharedService } from '../services/shared.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-configurations',
  standalone: true,
  imports: [RouterLink, DefaultHeaderComponent, AgGridModule,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, CardGroupComponent, 
    CardComponent, CardBodyComponent,CommonModule],
  templateUrl: './configurations.component.html',
  styleUrl: './configurations.component.scss',
  providers: [DeploymentsService]
})
export class ConfigurationsComponent implements OnInit, OnDestroy{

  selectedValue$: Observable<ListItem | null>;
  paginationPageSize = 20;
  gridApi: any;
  gridOptions: GridOptions = {
    overlayLoadingTemplate: `
      <div class="ag-overlay-loading-center">
        <div class="spinner"></div>
      </div>
    `,
    onGridReady: (params) => this.onGridReady(params),
  };
  envId: string = '';
  tableTheme = 'ag-theme-alpine';

  columnDefs: ColDef[] = [
    { headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1,
      cellStyle: { cursor: 'pointer',textDecoration: 'underline', color: '#39f' }
     },
    {
      headerName: 'Created At',
      field: 'createdAt',
      sortable: true,
      filter: false,
      flex: 1,
      valueFormatter: (params: any) => this.formatDate(params.value)
    },
    {
      headerName: 'Actions',
      cellRenderer: (params:any) => this.createActionButtons(params.data),
      width: 150
    }
  ];

  rowData = [];
  private subscription: Subscription | undefined;
  
  constructor(private http: DeploymentsService, private store: Store, private router:Router,
    private sharedService:SharedService
  ) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
    this.tableTheme = JSON.parse(`${localStorage.getItem('selectedTheme')}`)
  }

  ngOnInit(): void {
    this.subscription= this.selectedValue$.subscribe(value => {
      if (value) {
        this.getAvailableSecrets(value);
      }
    });
    this.sharedService.valueChange$.subscribe(value => {
      this.tableTheme = value;
    });
  }
  getAvailableSecrets(value: any) {
    this.envId = value.id
    if (this.envId) {
      this.http.getConfigList(this.envId).subscribe((res: any) => {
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
  onFilterTextBoxChanged() {
    this.gridApi.setGridOption(
      "quickFilterText",
      (document.getElementById("filter-text-box") as HTMLInputElement).value,
    );
  }
  onGridReady(params: any) {
    this.gridApi = params.api;
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  createActionButtons(data: any): HTMLElement {
    const container = document.createElement('div');
    container.className = 'action-buttons';

    const editButton = this.createButton('btn bi bi-pencil text-dark', () => this.router.navigate(['/create-config'],{ queryParams: { id: data.name, view:false } }));
    const viewButton = this.createButton('btn bi bi-eye text-info', () => this.router.navigate(['/create-config'],{ queryParams: { id: data.name, view:true } }));

    container.appendChild(editButton);
    container.appendChild(viewButton);

    return container;
  }
  createButton(className: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.className = className;
    button.addEventListener('click', onClick);
    return button;
  }
  createConfig(){
    this.router.navigate(['/create-config']);
  }
  ngOnDestroy(): void {
      this.subscription?.unsubscribe();
    }
}
