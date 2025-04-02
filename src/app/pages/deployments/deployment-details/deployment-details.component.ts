import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { CardBodyComponent, CardComponent, CardGroupComponent, NavComponent, NavItemComponent, NavLinkDirective, TabContentComponent, TabContentRefDirective, TabPaneComponent } from '@coreui/angular';

@Component({
  selector: 'app-deployment-details',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, CommonModule, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent],
  templateUrl: './deployment-details.component.html',
  styleUrl: './deployment-details.component.scss'
})
export class DeploymentDetailsComponent implements OnInit {




  constructor() { }

  ngOnInit(): void {
    console.log('details')
  }


}
