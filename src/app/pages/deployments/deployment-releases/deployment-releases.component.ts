import { Component, OnInit } from '@angular/core';
import {
  AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective,
  CalloutComponent
} from '@coreui/angular';
import { DeploymentsService } from '../deployment.service';
import { AgGridTableComponent } from '../../../shared/components/ag-grid-table/ag-grid-table.component';
import { AgGridModule } from 'ag-grid-angular';
import { ColDef } from 'ag-grid-community';
import { SharedService } from 'src/app/shared/services/shared.service';
import { ToastrService } from 'ngx-toastr';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-deployment-releases',
  standalone: true,
  imports: [AccordionComponent,
    AccordionItemComponent,
    TemplateIdDirective,
    AccordionButtonDirective,
    CalloutComponent,AgGridModule, AgGridTableComponent,CommonModule],
  providers:[DeploymentsService],
  templateUrl: './deployment-releases.component.html',
  styleUrl: './deployment-releases.component.scss'
})
export class DeploymentReleasesComponent implements OnInit{

  tableData : any = [];
  deploymentdetails : any;
  createdAt : string = '';
  constructor(private deploymentService:DeploymentsService, private sharedService:SharedService, private toaster: ToastrService,){}

  ngOnInit(): void {
    this.sharedService.deploymentData$.subscribe(data => {
      this.deploymentdetails = data;
      this.getReleasesByDeploymentId();
    });
  }

  onOptionSelected(event: Event): void {
    const moreOptions = event.target as HTMLSelectElement;
    const selectedValue = moreOptions.value;
    this.onActionSelected(selectedValue);
    if (selectedValue !== "three-dots") {
      moreOptions.options[0].text = '⋮';
      moreOptions.value = "three-dots";
    }
  }

  onActionSelected(action: any): void {
    switch (action) {
      case 'view':
        break;
      case 'redeploy':
        this.redeployDeployment();
        break;
      case 'pause':
        break;
    }
  }

  columnDefs: ColDef[] = [
      {
        headerName: 'Name', field: 'deployment_id', sortable: true, filter: true, flex: 1, width: 100,
      
      },
      {
        headerName: 'Actions',  sortable: true, filter: true, flex: 1, width: 100,
        cellRenderer: (params: any) => {
          return `<button class="btn btn-sm btn-primary">Redeploy</button>`;
        },
        onCellClicked: (params: any) => {
          console.log('Row data:', params.data);
          this.redeployDeployment();
        }
      },
    ]

  redeployDeployment() : void{
    const req ={
      stageToExecute: "Redeploy",
    }
    this.deploymentService.updateDeployment(this.deploymentdetails?.id,req).subscribe((res: any) => {
      if(res.status === "Success"){
        this.toaster.success(res.message);
      }  
    },
    err => {
      this.toaster.error('Error redeploying deployment');
      console.error(err);
    });
  } 

  getReleasesByDeploymentId() :void{
    this.deploymentService.getReleasesByDeploymentId(this.deploymentdetails?.id).subscribe((res:any) =>{
        //this.tableData = res.data;
        this.createdAt = res.data[0].created_at;
    });
  }
}
