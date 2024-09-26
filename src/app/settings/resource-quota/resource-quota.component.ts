import { Component  } from '@angular/core';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import {  FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';


@Component({
  selector: 'app-resource-quota',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent,FormControlDirective,FormsModule,
    FormCheckInputDirective,FormCheckLabelDirective, FormDirective, FormCheckComponent,ReactiveFormsModule,
    ],
  templateUrl: './resource-quota.component.html',
  styleUrl: './resource-quota.component.scss'
})
export class ResourceQuotaComponent {

  currentRAM:number = 60;
  currentCPU:number = 15;
  currentStorage:number = 50;
  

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
