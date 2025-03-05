import { Component,OnInit, OnDestroy  } from '@angular/core';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import {  FormsModule, ReactiveFormsModule, Validators, FormBuilder,FormControl,FormGroup } from '@angular/forms';
import { DeploymentsService } from '../../../shared/services/deployments.service';
import { SharedService } from '../../../shared/services/shared.service';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-resource-quota',
    standalone:true,
    imports: [CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
        TabContentRefDirective, TabContentComponent, TabPaneComponent, FormControlDirective, FormsModule,
        FormCheckInputDirective, FormCheckLabelDirective, FormDirective, FormCheckComponent, ReactiveFormsModule,
    ],
    providers: [DeploymentsService],
    templateUrl: './resource-quota.component.html',
    styleUrl: './resource-quota.component.scss'
})


export class ResourceQuotaComponent implements OnInit, OnDestroy{
  resourceQuotaForm!:FormGroup;
  envId : string = '';
  private subscription: Subscription = new Subscription();
  
  constructor(private http:DeploymentsService, private shared:SharedService, private fb:FormBuilder){
    const storedValue = this.shared.getCookie('environment');
    if (storedValue && storedValue !== "undefined") {
      this.envId = JSON.parse(storedValue).id;
    }
    this.initializeForm();
    this.getResourceQuota(this.envId);
  }

  initializeForm():void{
    this.resourceQuotaForm = this.fb.group({
      cpu:this.fb.group({
      current_cpu:[''],
      min_cpu:[''],
      max_cpu:['']
      }),
      ram:this.fb.group({
      current_ram:[''],
      min_ram:[''],
      max_ram:['']
      }),
      storage:this.fb.group({
      current_storage:[''],
      min_storage:[''],
      max_storage:['']
      })
      });
  }

  ngOnInit() : void{
    this.subscription = this.shared.envValueChange$.subscribe((value:any) => {
      this.envId = value.id;
      this.getResourceQuota(this.envId);
   });
  }

  getResourceQuota(env:string){
    this.http.getResourceQuota(env).subscribe(
      (res: any) => {
        this.resourceQuotaForm.get('cpu.current_cpu')?.setValue(this.roundToOneDecimal(res.data.cpu.current_cpu));
        this.resourceQuotaForm.get('cpu.min_cpu')?.setValue(res.data.cpu.min_cpu);
        this.resourceQuotaForm.get('cpu.max_cpu')?.setValue(res.data.cpu.max_cpu);
        
        this.resourceQuotaForm.get('ram.current_ram')?.setValue(this.roundToOneDecimal(res.data.ram.current_ram));
        this.resourceQuotaForm.get('ram.min_ram')?.setValue(res.data.ram.min_ram);
        this.resourceQuotaForm.get('ram.max_ram')?.setValue(res.data.ram.max_ram);

        this.resourceQuotaForm.get('storage.current_storage')?.patchValue(50);
        this.resourceQuotaForm.get('storage.min_storage')?.patchValue(0);
         this.resourceQuotaForm.get('storage.max_storage')?.patchValue(100);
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
    this.resourceQuotaForm.get('current_ram')?.patchValue(Number(value));     
  }

    updateCPU(event: Event){
      const value = (event.target as HTMLInputElement).value; 
      this.resourceQuotaForm.get('current_cpu')?.patchValue(Number(value)); 
   }

   updateStorage(event: Event){
    const value = (event.target as HTMLInputElement).value; 
      this.resourceQuotaForm.get('current_storage')?.patchValue(Number(value));
    }

    onSubmit():void{
      console.log(this.resourceQuotaForm.value);
    }

    ngOnDestroy() {
      this.subscription?.unsubscribe();
    }
}
