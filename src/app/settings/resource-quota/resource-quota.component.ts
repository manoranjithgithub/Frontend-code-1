import { Component,OnInit  } from '@angular/core';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import {  FormsModule, ReactiveFormsModule, Validators, FormBuilder,FormControl,FormGroup } from '@angular/forms';
import { DeploymentsService } from 'src/app/services/deployments.service';
import { SharedService } from 'src/app/services/shared.service';


interface ResourceQuota {
  currentRAM: number;
  minRAM: number;
  maxRAM: number;
  currentCPU: number;
  minCPU: number;
  maxCPU:number;
  currentStorage:number;
  minStorage:number;
  maxStorage:number;
}



@Component({
  selector: 'app-resource-quota',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent,FormControlDirective,FormsModule,
    FormCheckInputDirective,FormCheckLabelDirective, FormDirective, FormCheckComponent,ReactiveFormsModule,
    ],
  providers:[DeploymentsService],
  templateUrl: './resource-quota.component.html',
  styleUrl: './resource-quota.component.scss'
})


export class ResourceQuotaComponent implements OnInit{
  resourceQuotaForm!:FormGroup;
  envId : string = '';
  resourceQuota:ResourceQuota = {
    currentRAM : 0,
    minRAM : 0,
    maxRAM : 0,
    currentCPU : 0,
    minCPU : 0,
    maxCPU : 0,
    currentStorage:0,
    minStorage:0,
    maxStorage:0
  };
  
  constructor(private http:DeploymentsService, private shared:SharedService, private fb:FormBuilder){
    this.envId = JSON.parse(`${this.shared.getCookie('environment')}`).id;
    this.initializeForm();
  }

  initializeForm():void{
    this.resourceQuotaForm = this.fb.group({
      currentRAM :  [''],
      currentCPU :  [''],
      currentStorage : [''],
    });
  }

  ngOnInit() : void{
    this.http.getResourceQuota(this.envId).subscribe(
      (res: any) => {
          
          this.resourceQuota = {
            currentRAM : this.roundToOneDecimal(res.data.ram.current_ram),
            minRAM : res.data.ram.min_ram,
            maxRAM : res.data.ram.max_ram,
            currentCPU : this.roundToOneDecimal(res.data.cpu.current_cpu),
            minCPU : res.data.cpu.min_cpu,
            maxCPU : res.data.cpu.max_cpu,
            currentStorage:50,
            minStorage:0,
            maxStorage:100
           };
       },
      error => {
        console.error('Error:', error);
      });
  }

  roundToOneDecimal(value:any) : number {
    if (value % 1 !== 0) {
        return parseFloat(value.toFixed(1)); 
    }
    return value; 
}

  updateRAM(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.resourceQuota.currentRAM = Number(value);     
  }

    updateCPU(event: Event){
      const value = (event.target as HTMLInputElement).value; 
      this.resourceQuota.currentCPU = Number(value); 
   }

   updateStorage(event: Event){
    const value = (event.target as HTMLInputElement).value; 
    this.resourceQuota.currentStorage = Number(value);
    }

    onSubmit():void{
      console.log(this.resourceQuotaForm.value);
    }
}
