import { Component } from '@angular/core';
import { CardBodyComponent,CardComponent,CardGroupComponent,AccordionButtonDirective,
  AccordionComponent, AccordionItemComponent, TemplateIdDirective} from '@coreui/angular';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-deployment-config-maps',
  standalone: true,
  imports: [ CardBodyComponent,CardComponent,CardGroupComponent,AccordionButtonDirective,
    AccordionComponent,AccordionItemComponent,TemplateIdDirective, CommonModule],
  templateUrl: './deployment-config-maps.component.html',
  styleUrl: './deployment-config-maps.component.scss'
})
export class DeploymentConfigMapsComponent {
  isFilePath : boolean = false;

  onFileSelect(event: any): void {
    const file = event.target.files[0];
    
  }

}
