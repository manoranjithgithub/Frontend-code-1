import { Component, OnInit } from '@angular/core';
import { DeploymentsService } from '../services/deployments.service';
import { ListItem } from '../shared/modal/list-item.model';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';
import { Observable } from 'rxjs';
import { RouterLink } from '@angular/router';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective, FormCheckLabelDirective,
  FormDirective, FormCheckComponent,
} from '@coreui/angular';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions } from 'ag-grid-community';

@Component({
  selector: 'app-secrets',
  standalone: true,
  imports: [RouterLink, DefaultHeaderComponent, AgGridModule,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, CardGroupComponent, CardComponent, CardBodyComponent],
  templateUrl: './secrets.component.html',
  styleUrl: './secrets.component.scss',
  providers: [DeploymentsService]
})
export class SecretsComponent implements OnInit {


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

  columnDefs: ColDef[] = [
    { headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1 },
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
      cellRenderer: (params: any) => {
        const container = document.createElement('div');
        container.className = 'action-buttons';

        const editButton = document.createElement('button');
        editButton.innerText = 'Edit';
        editButton.className = 'edit-btn';
        editButton.addEventListener('click', () => this.onEdit(params.data));

        const viewButton = document.createElement('button');
        viewButton.innerText = 'Delete';
        viewButton.className = 'delete-btn';
        viewButton.addEventListener('click', () => this.onView(params.data));

        container.appendChild(editButton);
        container.appendChild(viewButton);

        return container;
      },
      width: 150
    }
  ];

  rowData = [];

  constructor(private http: DeploymentsService, private store: Store) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
  }

  ngOnInit(): void {
    this.selectedValue$.subscribe(value => {
      if (value) {
        this.getAvailableSecrets(value);
      }
    });

  }
  getAvailableSecrets(value:any) {
    this.envId = value.id
    if (this.envId) {
      this.http.getSecretsList(this.envId).subscribe((res: any) => {
        this.gridApi?.showLoadingOverlay();
        setTimeout(() => {
          if (res.success) {
            this.rowData = res.data;
          }
          this.gridApi.hideOverlay();
        }, 2000);
      }, error => {
        this.gridApi.hideOverlay();
        this.rowData = [];
      })
    }
  }
  onGridReady(params: any) {
    this.gridApi = params.api;
  }
  onView(id: any) {
    console.log(id)
  }
  onEdit(id: any) {

  }
  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }
}
