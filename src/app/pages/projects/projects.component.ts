import { Component, OnInit } from '@angular/core';
import { ProjectsService } from './projects.service';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SharedService } from '../../shared/services/shared.service';
import { AuthService } from '../../core/services/auth.service';
import { SidebarService } from '../../shared/services/sidebar.service';
import { ToastrService } from 'ngx-toastr';
import { AlertComponent } from '@coreui/angular';

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, AlertComponent],
  providers: [ProjectsService],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent implements OnInit {
  projectList: any = [];
  regionList: any;
  environmentList: any;
  // environmentsList: any;
  selectedProjectId: string = '';
  selectedEnvId: string = '';
  selectedRegion: string = '';
  deploymentResourceExhausted: boolean = false;
  resourceQuota = [
    {
      "resource_type": "projects",
      "current_usage": 31,
      "default_limit": 2,
      "unit": "count",
      "max_limit": 2,
      "remaining": 0
    },
    {
      "resource_type": "environments",
      "current_usage": 73,
      "default_limit": 5,
      "unit": "count",
      "max_limit": 5,
      "remaining": 0
    },
    {
      "resource_type": "deployments",
      "current_usage": 0,
      "default_limit": 20,
      "unit": "count",
      "max_limit": 20,
      "remaining": 20
    },
    {
      "resource_type": "pods",
      "current_usage": 6,
      "default_limit": 50,
      "unit": "count",
      "max_limit": 50,
      "remaining": 44
    },
    {
      "resource_type": "endpoints",
      "current_usage": 5,
      "default_limit": 20,
      "unit": "count",
      "max_limit": 20,
      "remaining": 15
    },
    {
      "resource_type": "config_map",
      "current_usage": 8,
      "default_limit": 50,
      "unit": "count",
      "max_limit": 50,
      "remaining": 42
    },
    {
      "resource_type": "secrets",
      "current_usage": 19,
      "default_limit": 50,
      "unit": "count",
      "max_limit": 50,
      "remaining": 31
    },
    {
      "resource_type": "CPU",
      "current_usage": 1.35,
      "default_limit": 2,
      "unit": "core",
      "max_limit": 2,
      "remaining": 2
    },
    {
      "resource_type": "RAM",
      "current_usage": 4.6875,
      "default_limit": 2,
      "unit": "gb",
      "max_limit": 2,
      "remaining": 2
    },
    {
      "resource_type": "ephemeral_storage",
      "current_usage": 14,
      "default_limit": 100,
      "unit": "gb",
      "max_limit": 100,
      "remaining": 86
    }
  ];
  

  constructor(private projectService: ProjectsService, private sharedService: SharedService,
    private authService: AuthService, private router: Router, private sideNavService: SidebarService,
    private toastr: ToastrService
  ) { }

  ngOnInit(): void {



    if (this.authService.isTokenReady()) {
      this.getAllProjects();
      this.getResourceUsage();
      if (this.sharedService.getCookie('resourceUsage')) {
        const resourceUsage = JSON.parse(this.sharedService.getCookie('resourceUsage'));
        const deploymentResource = resourceUsage.find(
          (res: any) => res.resource_type === 'projects'
        );
        this.deploymentResourceExhausted = deploymentResource?.remaining === 0;
      }
    } else {
      this.authService.tokenReady$.subscribe((ready) => {
        if (ready) {
          this.getAllProjects();
          this.getResourceUsage();
          if (this.sharedService.getCookie('resourceUsage')) {
            const resourceUsage = JSON.parse(this.sharedService.getCookie('resourceUsage'));
            const deploymentResource = resourceUsage.find(
              (res: any) => res.resource_type === 'projects'
            );
            this.deploymentResourceExhausted = deploymentResource?.remaining === 0;
          }
        }
      });
    }

  }

  getResourceUsage(): void {
    // this.projectService.getResourceUsage().subscribe((res: any) => {
    //   if (res.status) {
    //     if(res.data)
    //      {
    //     console.log("get resource usage");
    //     this.sharedService.setCookie('resourceUsage', JSON.stringify(res.data), 10);
    //      }
    //   }
    // });
    this.sharedService.setCookie('resourceUsage', JSON.stringify(this.resourceQuota), 10);
  }

  getAllProjects(): void {
    this.sharedService.show();
    this.projectService.getAllProjects().subscribe((res: any) => {
      this.projectList = res?.data || [];
      this.sideNavService.setProject(this.projectList);
      if (!this.projectList.length) return;
      const projectCookie = this.safeParseJSON(this.sharedService.getCookie('project'));
      const matchedProject = this.projectList.find((p: any) => p.id === projectCookie?.id);
      this.selectedProjectId = matchedProject?.id || this.projectList[0].id;
      if (!projectCookie && this.selectedProjectId) {
        this.onProjectChange(this.projectList[0])
      }
      this.environmentList = this.getEnvironmentsByProjectId(this.selectedProjectId)
      // this.environmentList = this.projectList.flatMap((p: any) => p.environments || []);
      this.extractRegions(this.projectList);

      // console.log( this.environmentList)
      // this.filterEnvironments();
    });
  }


  private safeParseJSON(json: string | null): any {
    try {
      return json ? JSON.parse(json) : null;
    } catch {
      return null;
    }
  }

  extractRegions(data: any[]) {
    const regions = new Set<string>();
    data.forEach(project => {
      project.environments?.forEach((env: any) => {
        if (env?.region) {
          regions.add(env?.region);
        }
      });
    });

    this.regionList = Array.from(regions);

    const regionFromCookie = this.sharedService.getCookie('region');
    this.selectedRegion = this.regionList.includes(regionFromCookie) ? regionFromCookie : this.regionList[0];

    if (!regionFromCookie) {
      this.onRegionChange(this.regionList[0])
    } else { this.filterEnvironments(); }
  }

  onProjectChange(project: any) {
    this.selectedProjectId = project.id;
    this.sharedService.setCookie('project', JSON.stringify(project), 10);
    this.environmentList = this.getEnvironmentsByProjectId(this.selectedProjectId)
    this.onRegionChange(this.selectedRegion);
    // this.filterEnvironments();
  }

  onRegionChange(region: string) {
    this.selectedRegion = region;
    this.sharedService.setCookie('region', region, 10);

    this.filterEnvironments();
  }

  onEnvironmentChange(env: any) {
    this.selectedEnvId = env?.id;
    this.sharedService.setCookie('environment', JSON.stringify(env), 10);
    // this.filterEnvironments();
  }

  filterEnvironments() {
    const copiedList = [...(this.environmentList ?? [])];
    console.log(this.environmentList)
    // this.environmentsList = copiedList.filter((env: any) => env.project_id === this.selectedProjectId && env.region === this.selectedRegion);
    const envCookie = this.safeParseJSON(this.sharedService.getCookie('environment'));

    const matchedEnv = this.environmentList.find((e: any) => e.id === envCookie?.id);
    this.selectedEnvId = matchedEnv?.id || this.environmentList[0]?.id;
    if (!envCookie) {
      this.onEnvironmentChange(this.environmentList[0]);
    } else {
      this.onEnvironmentChange(matchedEnv);
    }

  }
  getEnvironmentsByProjectId(projectId: string) {
    const project = this.projectList.find((p: any) => p.id === projectId);
    if (project) {
      return project.environments;
    }
    return [];
  }
  updateCookies() {
    // this.sharedService.setCookie('region', region, 10);
    // this.sharedService.setCookie('environment', JSON.stringify(env), 10);
    // this.sharedService.setCookie('project', JSON.stringify(project), 10);
    this.router.navigate(['/deployment'])
  }

  navigateToProjectPreference() {
    this.router.navigate(['/project-preference'], {
      queryParams: { projectId: this.selectedProjectId }
    });
  }

  gotoEnvironment() {
    if (this.projectList.length > 0) {
      this.router.navigate(['/create-environment'])
    } else {
      this.toastr.warning('Please create a project before creating an environment.');
    }
  }
    gotoViewEnvironment() {
    if (this.selectedEnvId) {
      const selectedEnv = this.environmentList.find((env: any) => env.id === this.selectedEnvId);
      if (selectedEnv) {
        this.router.navigate(['/environment-preferences'], {
          queryParams: {
            envName: selectedEnv.name,
            region: selectedEnv.region,
            envId: selectedEnv.id, 
            projectId: this.selectedProjectId 
          }
        });
      } else {
        this.toastr.error('Selected environment not found');
      }
    } else {
      this.toastr.error('Please select an environment to view');
    }
  }
}
