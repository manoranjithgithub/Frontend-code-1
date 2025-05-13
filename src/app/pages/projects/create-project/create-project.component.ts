import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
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

@Component({
  selector: 'app-create-project',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, CardGroupComponent, CardComponent, CardBodyComponent,
    AccordionButtonDirective, AccordionComponent, AccordionItemComponent, TemplateIdDirective, TooltipDirective
  ],
  providers: [ProjectsService],
  templateUrl: './create-project.component.html',
  styleUrl: './create-project.component.scss'
})
export class CreateProjectComponent implements OnInit {
  projectForm !: FormGroup;
  resourceQuotaForm !: FormGroup;
  isConfigure: boolean = false;
  nameValidation: string = "Name must be alphanumeric & may contain hyphen. No special characters allowed.";
  tableTheme = 'ag-theme-alpine';
  showButtonInChild = false;
  regionOptions: any = REGION_OPTIONS;

  constructor(
    private fb: FormBuilder,
    private route: Router,
    private toastr: ToastrService,
    private shared: SharedService,
    private project: ProjectsService) {
    this.tableTheme = this.shared.getCookie('theme');
  }

  ngOnInit(): void {
    this.projectForm = this.fb.group({
      projectName: ['', this.shared.isValidName()],
      projectDesc: [''],
      environmentName: ['default', this.shared.isValidName()],
      region: [this.regionOptions[0].name],
    })

    this.resourceQuotaForm = this.fb.group({
      cpu: this.fb.group({
        current_cpu: [{ value: '', disabled: true }],
        min_cpu: [''],
        max_cpu: [''],
        unit: ['']
      }),
      ram: this.fb.group({
        current_ram: [{ value: '', disabled: true }],
        min_ram: [''],
        max_ram: [''],
        unit: ['']
      }),
      storage: this.fb.group({
        current_storage: [{ value: '', disabled: true }],
        min_storage: [''],
        max_storage: [''],
        unit: ['']
      })
    });

    this.getPlanLimits();
  }

  createProject() {
    if (this.projectForm.value.region == "ap-south-1 (Mumbai) - Default") {
      this.projectForm.value.region = 'ap-south-1';
    }
    if (this.projectForm.value.projectName == "") {
      this.projectForm.value.projectName = 'default';
    }
    if (this.projectForm.value.environmentName == "") {
      this.projectForm.value.environmentName = 'default';
    }
    const req = {
      name: this.projectForm.value.projectName,
      description: this.projectForm.value.projectDesc,
      envName: this.projectForm.value.environmentName,
      region: this.projectForm.value.region
    }
    this.project.createProject(req).subscribe((res: any) => {
      if (res.status?.toLowerCase() == 'success') {
        this.toastr.success(res.message);
        this.project.getAllProjects().subscribe((projectRes: any) => {
          this.shared.emitProjectDDChange(projectRes.data);
          this.shared.setCookie('project', JSON.stringify(projectRes.data[0]), 10);
          this.shared.emitProjectValueChange(projectRes.data[0]);
          this.shared.setCookie('environment', JSON.stringify(projectRes.data[0]?.environments[0]), 10);
          this.shared.emitProjectValueChange(projectRes.data[0]?.environments[0]);
          this.route.navigate(['/project']);
        });
      }

    },
      error => {
        this.toastr.error(error);

      });

  }

  goBack() {
    this.route.navigate(['/project']);
  }

  getPlanLimits() {
    const plan = 'Trial';
    this.project.getPlanLimits(plan).subscribe(
      (res: any) => {
        this.resourceQuotaForm.get('cpu.current_cpu')?.setValue(res.data.details[0]?.default_limit);
        this.resourceQuotaForm.get('cpu.min_cpu')?.setValue(0);
        this.resourceQuotaForm.get('cpu.max_cpu')?.setValue(res.data.details[0]?.max_limit);
        this.resourceQuotaForm.get('cpu.unit')?.setValue(res.data.details[0]?.unit);

        this.resourceQuotaForm.get('ram.current_ram')?.setValue(res.data.details[1]?.default_limit);
        this.resourceQuotaForm.get('ram.min_ram')?.setValue(0);
        this.resourceQuotaForm.get('ram.max_ram')?.setValue(res.data.details[1]?.max_limit);
        this.resourceQuotaForm.get('ram.unit')?.setValue(res.data.details[1]?.unit);

        this.resourceQuotaForm.get('storage.current_storage')?.patchValue(res.data.details[2]?.default_limit);
        this.resourceQuotaForm.get('storage.min_storage')?.patchValue(0);
        this.resourceQuotaForm.get('storage.max_storage')?.patchValue(res.data.details[2]?.max_limit);
        this.resourceQuotaForm.get('storage.unit')?.setValue(res.data.details[2]?.unit);
      },
      error => {
        console.error('Error:', error);
      });
  }

}
