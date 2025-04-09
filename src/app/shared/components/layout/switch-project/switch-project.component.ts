/* eslint-disable @typescript-eslint/no-unused-expressions */
import { Component, ViewChild, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DropdownComponent } from '@coreui/angular';

import { ModalComponent } from '../../model/model.component';
import { ListItem } from '../../../../core/models/list-item.model';
import { AuthService } from '../../../../core/services/auth.service';
import { CasdoorService } from '../../../../core/services/casdoor.service';
import { ProjectsService } from '../../../../pages/projects/projects.service';
import { DeploymentsService } from '../../../services/deployments.service';
import { SharedService } from '../../../services/shared.service';

@Component({
  selector: 'app-switch-project',
  standalone: true,
  imports: [
    ModalComponent,
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    DropdownComponent
  ],
  templateUrl: './switch-project.component.html',
  styleUrl: './switch-project.component.scss',
  providers: [DeploymentsService, ProjectsService]
})
export class SwitchProjectComponent implements OnInit {
  @ViewChild('showEnvironmentModel') private showEnvironmentModel!: ModalComponent;

  form!: FormGroup;
  projectId = '';
  selectedProject = '';
  selectedRegion = '';
  selectedEnvironment = '';
  listOfProjects: ListItem[] = [];
  listOfRegions: ListItem[] = [];
  listOfEnviroinments: ListItem[] = [];
  showEnvironmentConfig = {
    modalTitle: 'Switch project and environment',
    width: '800px',
    height: 'auto',
    hideDismissButton: () => false,
    hideCloseButton: () => false
  };

  private projectSubscription?: Subscription;
  private envSubscription?: Subscription;

  selectedEnvironmentObj: any;

  constructor(
    private authService: AuthService,
    private sharedService: SharedService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private projectService: ProjectsService,
    private casdoorService: CasdoorService,
    private fb: FormBuilder
  ) {
    this.form = this.fb.group({
      project: [''],
      region: ['']
    });
  }

  ngOnInit(): void {
    this.initAuth();
    this.projectSubscription = this.sharedService.projectDDChange$.subscribe((projects: any[]) => {
      this.listOfProjects = projects || [];
      this.getSelectedProject(projects[0]);
    });

    this.envSubscription = this.sharedService.envDDChange$.subscribe((envs: any[]) => {
      this.listOfEnviroinments = envs || [];
      this.getSelectedEnv(envs[0]);
    });

    this.form.get('project')?.valueChanges.subscribe(val => this.getSelectedProject(val));
    this.form.get('region')?.valueChanges.subscribe(val => this.getSelectedRegion(val));
  }

  private initAuth(): void {
    const token = localStorage.getItem('casdoor_token');

    if (window.location.href.includes('code')) {
      this.activatedRoute.queryParams.subscribe(params => {
        if (!token) {
          this.casdoorService.getCasdoorToken(params['code']).subscribe((res: any) => {
            res.status === 'success' ? this.handleAuthSuccess(res.data) : this.authService.logout();
          });
        } else {
          this.getBasicInfo();
        }
      });
    } else {
      token ? this.getBasicInfo() : window.location.href = this.casdoorService.getLoginUrl();
    }
  }

  private handleAuthSuccess(token: string): void {
    this.authService.setAccessToken(token);
    this.getBasicInfo();
  }

  private getBasicInfo(): void {
    const savedProject = this.sharedService.getCookie('project');
    const savedRegion = this.sharedService.getCookie('region');
    const savedEnvironment = this.sharedService.getCookie('environment');

    this.projectService.getAllProjects().subscribe((res: any) => {
      this.listOfProjects = res?.data || [];
      const projectFromCookie = this.listOfProjects.find(p => p.name === JSON.parse(savedProject || '{}')?.name);
      this.selectedProject = projectFromCookie?.name || this.listOfProjects[0]?.name;
      this.selectedRegion = JSON.parse(savedRegion).name;
      this.selectedEnvironment = JSON.parse(savedEnvironment).name;

      this.getSelectedProject(projectFromCookie || this.listOfProjects[0]);
    });
  }

  private getEnvironment(): void {
    if (!this.projectId) return;

    this.projectService.getEnvironmentsByProject(this.projectId).subscribe((res: any) => {
      const envs = res?.data || [];
      this.listOfEnviroinments = envs;
      this.getSelectedEnv(envs[0]);
    }, () => {
      this.selectedEnvironment = '';
      this.listOfEnviroinments = [];
    });
  }

  private getRegionsAndEnvironment(): void {
    if (!this.projectId) return;

    this.projectService.getProjectById(this.projectId, true).subscribe((res: any) => {
      const data = res?.data;
      this.listOfRegions = data?.regions || [];
      this.getSelectedRegion(data?.regions?.[0]);
    }, () => this.clearEnvAndRegion());
  }

  private clearEnvAndRegion(): void {
    this.selectedRegion = '';
    this.listOfRegions = [];
    this.selectedEnvironment = '';
    this.listOfEnviroinments = [];
  }

  getSelectedProject(project: any): void {
    if (!project) return;

    this.projectId = project.id;
    this.form.get('project')?.setValue(project, { emitEvent: false });


    this.getEnvironment();
    this.getRegionsAndEnvironment();
  }

  getSelectedRegion(region: any): void {
    if (!region) return;
    this.form.get('region')?.setValue(region, { emitEvent: false });
    this.listOfEnviroinments = region.environments || [];
    this.getSelectedEnv(region.environments?.[0]);
  }

  getSelectedEnv(env: any): void {
    if (!env) return;
    console.log(env)
    this.selectedEnvironmentObj = env;
    this.selectedEnvironment = this.selectedEnvironmentObj?.name;
  }

  showEnvironment(): void {
    this.showEnvironmentModel.open();
  }

  closeModal(): void {
    this.showEnvironmentModel.close();
  }

  updateEnvSelection(): void {
    // const project = ''
    this.selectedProject = this.form.value.project?.name;
    this.sharedService.setCookie('project', JSON.stringify(this.form.value.project), 10);
    this.sharedService.emitProjectValueChange(this.form.value.project);
    // const env = {}
    this.selectedEnvironment = this.selectedEnvironmentObj?.name;
    this.sharedService.setCookie('environment', JSON.stringify(this.selectedEnvironmentObj), 10);
    this.sharedService.emitEnvValueChange(this.selectedEnvironmentObj);
    this.closeModal();
  }

  logout(): void {
    this.authService.logout();
  }

  isSelectedEnv(item: any): boolean {
    return this.selectedEnvironmentObj?.name === item.name;
  }

  isSelectedRegion(item: any): boolean {
    return this.selectedRegion === item.name;
  }

  isSelectedProject(item: any): boolean {
    return this.selectedProject === item.name;
  }
}