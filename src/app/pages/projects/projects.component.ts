import { Component, OnInit } from '@angular/core';
import { ProjectsService } from './projects.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SharedService } from '../../shared/services/shared.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  providers: [ProjectsService],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent implements OnInit {
  projectList: any;
  regionList: any;
  environmentList: any;
  environmentsList: any;
  selectedProjectId: string = '';
  selectedEnvId: string = '';
  selectedRegion: string = '';

  constructor(private projectService: ProjectsService, private sharedService: SharedService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {

    if (this.authService.isTokenReady()) {
      this.getAllProjects();
    } else {
      this.authService.tokenReady$.subscribe((ready) => {
        if (ready) {
          this.getAllProjects();
        }
      });
    }

  }

  getAllProjects(): void {
    this.projectService.getAllProjects().subscribe((res: any) => {
      this.projectList = res?.data || [];
      if (!this.projectList.length) return;
      this.environmentList = this.projectList.flatMap((p: any) => p.environments || []);
      this.extractRegions(this.projectList);
      const projectCookie = this.safeParseJSON(this.sharedService.getCookie('project'));
      if (!projectCookie) {
           this.onProjectChange(this.projectList[0])
        }
      const matchedProject = this.projectList.find((p: any) => p.id === projectCookie?.id);
      this.selectedProjectId = matchedProject?.id || this.projectList[0].id;
      this.filterEnvironments();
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
    if (!regionFromCookie) {
      this.onRegionChange(this.regionList[0])
    }
    this.selectedRegion = this.regionList.includes(regionFromCookie) ? regionFromCookie : this.regionList[0];
  }

  onProjectChange(project: any) {
    this.selectedProjectId = project.id;
    this.sharedService.setCookie('project', JSON.stringify(project), 10);
  }

  onRegionChange(region: string) {
    this.selectedRegion = region;
    this.sharedService.setCookie('region', region, 10);
  }

  onEnvironmentChange(env: any) {
    this.selectedEnvId = env.id;
    this.sharedService.setCookie('environment', JSON.stringify(env), 10);
  }

  filterEnvironments() {
    const copiedList = [...this.environmentList];
    this.environmentsList = copiedList.filter((env: any) => env.project_id === this.selectedProjectId && env.region === this.selectedRegion);
    const envCookie = this.safeParseJSON(this.sharedService.getCookie('environment'));
    if (!envCookie) {
      this.onEnvironmentChange(this.environmentsList[0]);
    }

    const matchedEnv = this.environmentsList.find((e: any) => e.id === envCookie?.id);
    //this.selectedEnvId = matchedEnv?.id || this.environmentsList[0]?.id;
    if(!matchedEnv){
      this.onEnvironmentChange(this.environmentsList[0]);
    }
    else{
      this.selectedEnvId = matchedEnv?.id;
    }
  }
}
