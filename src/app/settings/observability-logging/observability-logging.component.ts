import { Component } from '@angular/core';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import { FormBuilder, FormGroup, ReactiveFormsModule, } from '@angular/forms';
import { NgForOf } from '@angular/common';


@Component({
  selector: 'app-observability-logging',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent,FormControlDirective,NgForOf,
    FormCheckInputDirective,FormCheckLabelDirective, FormDirective, FormCheckComponent,ReactiveFormsModule,
    ],
  templateUrl: './observability-logging.component.html',
  styleUrl: './observability-logging.component.scss'
})
export class ObservabilityLoggingComponent {

 
  options: string[] = ['Option 1', 'Option 2', 'Option 3'];

 
}
