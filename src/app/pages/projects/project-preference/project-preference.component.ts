import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import {
  AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective,
  CalloutComponent
} from '@coreui/angular';

@Component({
  selector: 'app-project-preference',
  standalone: true,
  imports: [ RouterModule ,   AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective, CalloutComponent ],
  templateUrl: './project-preference.component.html',
  styleUrl: './project-preference.component.scss'
})
export class ProjectPreferenceComponent {

}