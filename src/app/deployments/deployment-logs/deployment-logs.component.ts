import { Component } from '@angular/core';
import {Router} from '@angular/router';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
} from '@coreui/angular';

@Component({
  selector: 'app-deployment-logs',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent],
  templateUrl: './deployment-logs.component.html',
  styleUrl: './deployment-logs.component.scss'
})
export class DeploymentLogsComponent {

  isChecked = false;
  
  constructor(private router:Router){

  }

  onCheckboxChange(event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    console.log('Checkbox checked:', checkbox.checked);
  }

  goToDeployments():void{
    this.router.navigate(['/deployment']);
  }

  isToggled: boolean = false;

  // Toggle the switch state
  toggle() {
    this.isToggled = !this.isToggled;
    console.log('Toggle state:', this.isToggled);
  }


}
