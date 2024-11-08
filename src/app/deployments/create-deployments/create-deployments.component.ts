import { Component } from '@angular/core';
import { CardGroupComponent, CardComponent, CardBodyComponent} from '@coreui/angular';

@Component({
  selector: 'app-create-deployments',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent],
  templateUrl: './create-deployments.component.html',
  styleUrl: './create-deployments.component.scss'
})
export class CreateDeploymentsComponent {

  goToDeployments():void{
    window.history.back();
  }
}
