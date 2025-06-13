import { Component, OnInit } from '@angular/core';
import { UsersListService } from './users-list.service';
import { CommonModule } from '@angular/common';
import { ColDef } from 'ag-grid-community';
import { AgGridTableComponent } from '../../shared/components/ag-grid-table/ag-grid-table.component';
import { SharedService } from '../../shared/services/shared.service';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [CommonModule, AgGridTableComponent],
  templateUrl: './users-list.component.html',
  styleUrl: './users-list.component.scss',
  providers: [UsersListService]
})
export class UsersListComponent implements OnInit {


  tableData: any[] = [];
  columnDefs: ColDef[] = [
    // {
    //   field: 'avatar',
    //   headerName: '',
    //   width: 40,
    //   cellRenderer: (params: any) => {
    //     const avatarUrl = params.value;
    //     if (!avatarUrl) return '';

    //     return `<img src="${avatarUrl}" alt="avatar" style="width:32px; height:32px; border-radius:50%;" />`;
    //   },
    //   sortable: false,
    //   filter: false
    // },
    {
      field: 'name', headerName: 'Name', minWidth: 250, tooltipField: 'name', sortable: true,
      cellStyle: { 'white-space': 'nowrap', 'overflow': 'hidden !important', 'text-overflow': 'ellipsis' },
    },
    {
      field: 'email', headerName: 'Email', minWidth: 250, tooltipField: 'email',
      cellStyle: { 'white-space': 'nowrap', 'overflow': 'hidden !important', 'text-overflow': 'ellipsis' }
    },
    {
      field: 'emailVerified', headerName: 'Verified Email',
      cellRenderer: (params: any) => {
        if (params.value === true) {
          return `<span style="color: #43A047">Verified</span>`;
        } else if (params.value === false) {
          return `<span style="color: #DB2719"> Unverified</span>`;
        } else {
          return '';
        }
      }
    },
    { field: 'ranking', headerName: 'Ranking', maxWidth: 100 },
    {
      field: 'createdTime', headerName: 'Created At',
      valueFormatter: params => {
        const value = params.value;
        const date = value ? new Date(value) : null;
        return date instanceof Date && !isNaN(date.getTime())
          ? date.toLocaleDateString()
          : '';
      }
    },
    {
      field: 'updatedTime',
      headerName: 'Updated At',
      valueFormatter: params => {
        const value = params.value;
        const date = value ? new Date(value) : null;
        return date instanceof Date && !isNaN(date.getTime())
          ? date.toLocaleDateString()
          : '';
      }
    }
  ];

  constructor(private http: UsersListService, private sharedService: SharedService) {

    this.sharedService.user$.subscribe((user: any) => {

    })

  }

  ngOnInit(): void {
    this.http.getAllUSers().subscribe((res: any) => {
      console.log(res)
      if (res.status?.toLowerCase() === 'success') {
        this.tableData = res.data
      }

    })
  }
  addnewUser(value: boolean) {
  }
}
