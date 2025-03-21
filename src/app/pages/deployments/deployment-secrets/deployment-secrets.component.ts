import { Component } from '@angular/core';
import { CardBodyComponent,CardComponent,CardGroupComponent} from '@coreui/angular';

@Component({
  selector: 'app-deployment-secrets',
  standalone: true,
  imports: [CardBodyComponent,CardComponent,CardGroupComponent],
  templateUrl: './deployment-secrets.component.html',
  styleUrl: './deployment-secrets.component.scss'
})
export class DeploymentSecretsComponent {

}
