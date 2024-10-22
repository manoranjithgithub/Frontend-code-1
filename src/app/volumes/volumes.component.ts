import { Component, OnDestroy, OnInit } from '@angular/core';
import { DeploymentsService } from '../services/deployments.service';
import { SharedService } from '../services/shared.service';
import { Subscription } from 'rxjs';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';

@Component({
  selector: 'app-volumes',
  standalone: true,
  
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent,FormControlDirective,
    FormCheckInputDirective,FormCheckLabelDirective, FormDirective, FormCheckComponent],
  providers:[DeploymentsService],
  templateUrl: './volumes.component.html',
  styleUrl: './volumes.component.scss'
})
export class VolumesComponent implements OnInit, OnDestroy {
  env:string = '';
  subscription:Subscription = new Subscription();
  constructor(private http:DeploymentsService, private sharedService:SharedService){
    this.env = JSON.parse(`${this.sharedService.getCookie('environment')}`).id; 
    this.getVolumes();
  }

  ngOnInit(): void {
    this.subscription = this.sharedService.envValueChange$.subscribe((value:any) => {
      this.env = value.id;
      this.getVolumes();
   });
    
  }

  getVolumes():void{
    this.http.getVolumesList(this.env).subscribe((res:any) => {
      console.log(res.data);
    });
  }

  ngOnDestroy():void{
    this.subscription?.unsubscribe();
  }

  goBack():void{
    window.history.back();
  }
}
