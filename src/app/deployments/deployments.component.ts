import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { ReactiveFormsModule,FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef, GridOptions  } from 'ag-grid-community'; 
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent,ShadowOnScrollDirective
} from '@coreui/angular';
import { ModalComponent } from '../shared/model/model.component';
import { DeploymentsService } from '../services/deployments.service';
@Component({
  selector: 'app-deployments',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, RouterLink, RouterOutlet,AgGridModule,
    DefaultHeaderComponent,ContainerComponent,ShadowOnScrollDirective,ModalComponent,
  ],
  templateUrl: './deployments.component.html',
  styleUrl: './deployments.component.scss',
  providers:[DeploymentsService]
})

export class DeploymentsComponent implements OnInit{
  
  deploymentForm: FormGroup;
  deployments: any[] = [];
  paginationPageSize = 20;
  gridApi: any;

  columnDefs: ColDef[] = [
    { headerName: 'Name', field: 'name', sortable: true, filter: true, flex: 1 },
    {
      headerName: 'Status',
      field: 'availableReplicas',
      sortable: true,
      filter: false,
      flex: 1,
      cellRenderer: (params: any) => {
        const availableReplicas = params.data.availableReplicas;
        const replicas = params.data.replicas;

        if (availableReplicas === replicas) {
          return `Running`;
        } else if (availableReplicas !== replicas && availableReplicas > 0) {
          return `Degraded`;
        } else if (availableReplicas === null) {
          return 'Down';
        } else {
          return 'Unknown';
        }
      },
      cellStyle: (params: any) => {
        const availableReplicas = params.data.availableReplicas;
        const replicas = params.data.replicas;
        const style: { backgroundColor?: string; color?: string } = {};

        if (availableReplicas === replicas) {
          style.color = 'darkgreen';
        } else if (availableReplicas !== replicas && availableReplicas > 0) {
          style.color = 'darkred';
        } else if (availableReplicas === null) {
          style.color = 'red';
        }

        return style;
      }
    },
    { headerName: 'Replicas', field: 'replicas', sortable: true, filter: false, flex: 1 },
    { headerName: 'Created At', field: 'createdAt', sortable: true, filter: false, flex: 1,
      valueFormatter: (params: any) => {
        const date = new Date(params.value);
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
      }
     }
  ];

  rowData = [];
  
  @ViewChild('createEnvironmentModel') private createEnvironmentModel!: ModalComponent;

  public createEnvironmentConfig: any = {
    modalTitle: 'Create Environment',
    width:'500px',
    hideDismissButton: () => {
      return true;
    },
    hideCloseButton: () => {
      return true;
    },
  };
  environmentForm !:FormGroup;
  submitted = false;
  gridOptions: GridOptions = {
    overlayLoadingTemplate: `
      <div class="ag-overlay-loading-center">
        <div class="spinner"></div>
      </div>
    `
  };

  constructor(private fb: FormBuilder, private http:DeploymentsService) {
    this.deploymentForm = this.fb.group({
      name: ['', Validators.required],
      status: ['', Validators.required],
      instanceCount: ['', [Validators.required, Validators.min(1)]],
      ingressUrl: ['', Validators.required],
      createdTime: ['', Validators.required]
    });
    this.environmentForm = this.fb.group({
      environmentName :['',Validators.required]
    })
  }
  ngOnInit(): void {
   
  }

  addDeployment() {
    if (this.deploymentForm.valid) {
      this.deployments.push(this.deploymentForm.value);
      this.deploymentForm.reset();
      // ('#deploymentModal').modal('hide'); // Hide the modal after adding deployment
    }
  }
  getEnvironment(env:any){
    console.log(env);
    if(env){
      this.gridApi.showLoadingOverlay();
      this.http.getDeployments(env.id).subscribe((res:any) =>{
        setTimeout(() => {
        if(res.success){
          this.rowData  = res.data;
        }
        this.gridApi.hideOverlay();
      }, 2000);
      })
    }else{
      this.createEnvironmentModel.open()
    }
  }
  createEnvironment(){
    this.submitted = true;
    if (this.environmentForm.valid) {
      this.closeModal();
    }
  }

  closeModal(){
    this.createEnvironmentModel.close()
  }

  onGridReady(params: any) {
    this.gridApi = params.api;
  }

}
