import { Component, OnInit } from '@angular/core';
import { DeploymentsService } from '../services/deployments.service';
import { Router, RouterLink } from '@angular/router';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective,
  CardGroupComponent, CardComponent, CardBodyComponent
} from '@coreui/angular';

import { SharedService } from '../services/shared.service';
import { CommonModule } from '@angular/common';
import {  Subscription } from 'rxjs';
import { CellClickedEvent, ColDef } from 'ag-grid-community';
import { AgGridTableComponent } from '../shared/ag-grid-table/ag-grid-table.component';
@Component({
  selector: 'app-configurations',
  standalone: true,
  imports: [RouterLink, DefaultHeaderComponent,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, CardGroupComponent,
    CardComponent, CardBodyComponent, CommonModule, AgGridTableComponent],
  templateUrl: './configurations.component.html',
  styleUrl: './configurations.component.scss',
  providers: [DeploymentsService]
})
export class ConfigurationsComponent implements OnInit {

  tableData = [];
  private subscription: Subscription | undefined;

  constructor(private http: DeploymentsService, private router: Router, private sharedService: SharedService) {
    const storedValue = localStorage.getItem('selectedEnvironment');
    if (storedValue) {
      this.getAvailableConfigs(JSON.parse(storedValue));
    }
  }

  ngOnInit(): void {

   this.subscription = this.sharedService.envValueChange$.subscribe(value => {
      this.getAvailableConfigs(value);
    });
  }
  getAvailableConfigs(value: any) {
    if (value.id) {
      this.http.getConfigList(value.id).subscribe((res: any) => {
        if (res.success) {
          this.tableData = res.data;
        }
      }, error => {
        this.tableData = [];
      })
    }
  }

  createConfig() {
    this.router.navigate(['/create-config']);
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
      headerName: 'Created At',
      field: 'createdAt',
      sortable: true,
      filter: false,
      flex: 1,
      sort: 'desc',
      valueFormatter: (params: any) => this.sharedService.formatDate(params.value)
    },

  ];

  gotoAction(value:any){
    this.router.navigate(['/create-config'],{ queryParams: { id: value.name} })
  }
}
