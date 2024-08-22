import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions, GridApi, CellClickedEvent } from 'ag-grid-community';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
} from '@coreui/angular';
import { DeploymentsService } from '../services/deployments.service';
import { Observable, Subscription } from 'rxjs';
import { ListItem } from '../shared/modal/list-item.model';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';
import { ToastrService } from 'ngx-toastr';
import { SharedService } from '../services/shared.service';

@Component({
  selector: 'app-endpoints',
  standalone: true,
  imports: [
    CommonModule, RouterLink, RouterOutlet, AgGridModule,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, InputGroupComponent,
    InputGroupTextDirective, FormControlDirective, CardGroupComponent, CardComponent, FormCheckInputDirective,
    FormCheckLabelDirective, CardBodyComponent, FormDirective, FormCheckComponent, CommonModule
  ],
  templateUrl: './endpoints.component.html',
  styleUrls: ['./endpoints.component.scss'],
  providers: [DeploymentsService]
})
export class EndpointsComponent implements OnInit {
  paginationPageSize = 20;
  gridApi!: GridApi;
  gridOptions: GridOptions = {
    overlayLoadingTemplate: `
      <div class="ag-overlay-loading-center">
        <div class="spinner"></div>
      </div>
    `,
    onGridReady: params => this.onGridReady(params),
  };
  columnDefs: ColDef[] = [
    {
      headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1,
      cellStyle: { cursor: 'pointer',textDecoration: 'underline', color: '#39f' },
      onCellClicked: (event: CellClickedEvent) =>
        this.gotoAction(event.data)
    },
    {
      headerName: 'Endpoint', field: 'host', sortable: true, flex: 1,
      cellStyle: { cursor: 'pointer', textDecoration: 'underline', color: '#39f' },
      onCellClicked: (event: CellClickedEvent) =>
        this.openHost(event.data)
    },
    {
      headerName: 'Authentication',
      field: 'authentication',
      sortable: true,
      flex: 1,
      cellRenderer: (params: any) => {
        const status = params.value
          ? { text: 'Authenticated', class: 'badge-success' }
          : { text: 'Not Authenticated', class: 'badge-danger' };

        return `<span class="badge ${status.class}">${status.text}</span>`;
      },
      cellStyle: { textAlign: 'left' }
    },

  ];

  rowData: any[] = [];
  selectedValue$: Observable<ListItem | null>;
  envId = '';
  tableTheme = 'ag-theme-alpine';

  private subscription: Subscription | undefined;

  constructor(
    private http: DeploymentsService,
    private store: Store,
    private toaster: ToastrService,
    private router: Router,
    private sharedService: SharedService
  ) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
    this.tableTheme = JSON.parse(`${localStorage.getItem('selectedTheme')}`)
  }

  ngOnInit(): void {

    this.subscription = this.selectedValue$.subscribe(value => {
      if (value) {
        this.envId = value.id;
        this.getEnvironment();
      }
    })
    this.sharedService.valueChange$.subscribe(value => {
      this.tableTheme = value;
    });
  }

  getEnvironment(): void {
    if (this.envId) {
      this.http.getEndPoints(this.envId).subscribe((res: any) => {
        this.gridApi.showLoadingOverlay();
        setTimeout(() => {
          if (res.success) {
            this.rowData = res.data;

          }
          this.gridApi.hideOverlay();
        }, 100);
      }, () => {
        this.gridApi.hideOverlay();
        this.rowData = [];
      });
    }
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

  addEnvironment(): void {
    this.router.navigate(['/create-endpoint'])
  }
  statusCellStyle(params: any): { backgroundColor?: string; color?: string } {
    const authentication = params.data.authentication;
    const style: { backgroundColor?: string; color?: string } = {};

    if (authentication) {
      style.color = 'darkgreen';
    } else {
      style.color = 'red';
    }

    return style;
  }
  gotoAction(params: any) {
    this.router.navigate(['/create-endpoint'], { queryParams: { id: params.name } })
  }
  openHost(params: any) {
    window.open(`https://${params?.host}`, '_blank');
  }
  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}