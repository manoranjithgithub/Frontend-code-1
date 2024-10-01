import { Component,OnInit  } from '@angular/core';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import {  FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DeploymentsService } from 'src/app/services/deployments.service';
import { SharedService } from 'src/app/services/shared.service';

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

  envId : string = '';
  currentRAM:number = 0;
  minRAM:number=0;
  maxRAM:number=0;

  currentCPU:number = 0;
  minCPU:number = 0;
  maxCPU:number =0;

  currentStorage:number = 50;
  minStorage:number = 0;
  maxStorage:number =100;
  
  constructor(private http:DeploymentsService, private shared:SharedService){
    this.envId = JSON.parse(`${this.shared.getCookie('environment')}`).id;
  }

  ngOnInit() : void{
    this.http.getResourceQuota(this.envId).subscribe(
      (res: any) => {
          console.log(res);
          this.currentRAM = this.roundToOneDecimal(res.data.ram.current_ram);
          this.minRAM = res.data.ram.min_ram;
          this.maxRAM = res.data.ram.max_ram;

          this.currentCPU = this.roundToOneDecimal(res.data.cpu.current_cpu);
          this.minCPU = res.data.cpu.min_cpu;
          this.maxCPU = res.data.cpu.max_cpu;
          //this.currentStorage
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
    this.currentRAM = Number(value);     
  }

    updateCPU(event: Event){
      const value = (event.target as HTMLInputElement).value; 
      this.currentCPU = Number(value); 
   }

   updateStorage(event: Event){
    const value = (event.target as HTMLInputElement).value; 
    this.currentStorage = Number(value);
    }

}
