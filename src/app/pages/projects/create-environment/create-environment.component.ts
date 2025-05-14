import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import {
  CardGroupComponent, CardComponent, CardBodyComponent, AccordionButtonDirective,
  AccordionComponent,
  AccordionItemComponent,
  TemplateIdDirective,
  TooltipDirective, AlertComponent
} from '@coreui/angular';
import { SharedService } from '../../../shared/services/shared.service';
import { ToastrService } from 'ngx-toastr';
import { ProjectsService } from '../projects.service';
import { Router } from '@angular/router';
import { RegionOptions } from '../../../core/constants/create-environment.constant';

@Component({
  selector: 'app-create-environment',
  standalone: true,
  providers: [ProjectsService],
  imports: [ReactiveFormsModule, CommonModule, CardGroupComponent, CardComponent, CardBodyComponent,
    AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective, TooltipDirective, AlertComponent],
  templateUrl: './create-environment.component.html',
  styleUrl: './create-environment.component.scss'
})

export class CreateEnvironmentComponent implements OnInit{
  environmentForm!: FormGroup;
  tableTheme = 'ag-theme-alpine';
  isOpen: boolean = false;
  projectName: string = '';
  projectId: string = '';
  regionOptions = RegionOptions;
  environmentExhausted:boolean = false;

  constructor(
    private fb: FormBuilder, private project: ProjectsService, private shared: SharedService,
    private toaster: ToastrService, private router: Router
  ) {
    this.tableTheme = this.shared.getCookie('theme');
    this.isOpen = true;
    const storedValue = this.shared.getCookie('project');
    if (storedValue) {
      this.projectName = JSON.parse(storedValue).name;
      this.projectId = JSON.parse(storedValue).id;
    }
    const resourceUsage = JSON.parse(this.shared.getCookie('resourceUsage'));
    const environmentResource = resourceUsage.find(
      (res:any) => res.resource_type === 'environments'
    );
    this.environmentExhausted = environmentResource?.remaining === 0;
  }

  ngOnInit(): void {
    this.environmentForm = this.fb.group({
      project: [{ value: this.projectName, disabled: true }],
      name: ['default', this.shared.isValidName()],
      region: [this.regionOptions[0].name]
    })
  }
  createEnvironment() {
    if (this.environmentForm.valid) {
      if (this.environmentForm.value.region == "ap-south-1 (Mumbai) - Default") {
        this.environmentForm.value.region = 'ap-south-1';
      }
      if (this.environmentForm.value.name == '')
        this.environmentForm.value.name = 'default';
      const req = {
        name: this.environmentForm.value.name,
        region: this.environmentForm.value.region
      }
      this.project.createEnvironment(this.projectId, req).subscribe((res: any) => {
        if (res.status) {
          this.toaster.success(res.message);
          this.project.getEnvironmentsByProject(this.projectId).subscribe((envRes: any) => {
            this.shared.emitEnvDDChange(envRes.data);
          });
          this.shared.setCookie('environment', JSON.stringify(res?.data), 10);
          this.shared.emitEnvValueChange(res?.data);
          this.router.navigate(['/project']);
        }
        else {
          this.toaster.error("Environment creation failed");
          console.error(res.message);
        }
      });
    }
  }
  cancel() {
    this.isOpen = false;
    this.router.navigate(['/project']);
  }
  goBack() {
    this.router.navigate(['/project']);
  }
}
