import { Component, OnInit } from '@angular/core';
import { ProjectsService } from '../projects.service';
import { SharedService } from '../../../shared/services/shared.service';
import {
  CardGroupComponent, CardComponent, CardBodyComponent, AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective,
  TooltipDirective
} from '@coreui/angular';
import { REGION_OPTIONS } from '../../../shared/constants/nimbuz.constant';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { RegionOptions } from '../../../core/constants/create-environment.constant';

@Component({
  selector: 'app-view-environment',
  standalone: true,
  imports: [ ReactiveFormsModule, CommonModule, CardGroupComponent, CardComponent, CardBodyComponent,
      AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective, TooltipDirective ],
  templateUrl: './view-environment.component.html',
  styleUrl: './view-environment.component.scss'
})
export class ViewEnvironmentComponent implements OnInit {
  environmentForm!: FormGroup;
  tableTheme = 'ag-theme-alpine';
  isOpen: boolean = false;
  projectName: string = '';
  projectId: string = '';
  regionOptions = RegionOptions;
  envName: string = '';
  region: string = '';

  constructor(
    private fb: FormBuilder, private project: ProjectsService, private shared: SharedService,
    private toaster: ToastrService, private router: Router, private route: ActivatedRoute  ) {

    this.tableTheme = this.shared.getCookie('theme');
    this.isOpen = true;
    const storedValue = this.shared.getCookie('project');
    if (storedValue) {
      this.projectName = JSON.parse(storedValue).name;
      this.projectId = JSON.parse(storedValue).id;
    }
  }
 
  ngOnInit(): void {
    this.environmentForm = this.fb.group({
      project: [{ value: this.projectName, disabled: true }],
      name: ['default', this.shared.isValidName()],
      region: [this.regionOptions[0].name]
    });
      this.route.queryParams.subscribe(params => {
      this.envName = params['envName'] || '';
      this.region = params['region'] || '';
      console.log('envName:', this.envName);
      console.log('region:', this.region);
    });
  }

  cancel() {
    this.isOpen = false;
    this.router.navigate(['/project']);
  }
  goBack() {
    this.router.navigate(['/project']);
  }
}
