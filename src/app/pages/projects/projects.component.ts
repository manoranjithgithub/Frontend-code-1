import { Component, OnInit } from '@angular/core';
import { ProjectsService } from './projects.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-projects',
    standalone:true,
    imports: [CommonModule,RouterModule,FormsModule],
    providers: [ProjectsService],
    templateUrl: './projects.component.html',
    styleUrl: './projects.component.scss'
})
export class ProjectsComponent implements OnInit{
  projectList :any;
  regionList : any;
  environmentList : any;
  environmentsList : any;
  selectedProjectId : string = '';
  selectedEnvId : string = '';
  selectedRegion : string = '';

  constructor(private projectService: ProjectsService){}
   
  ngOnInit(): void {
    this.getAllProjects();
  }


  getAllProjects():void{
    this.projectService.getAllProjects().subscribe((res: any) => {
      this.projectList = res?.data || [];
      if(this.projectList?.length){
      this.selectedProjectId = this.projectList[0].id;
      this.extractRegions(this.projectList);
      this.environmentList = this.projectList.flatMap((project:any) => project.environments || []);
      this.selectedEnvId = this.environmentList[0].id;
      }
    });
  }

  extractRegions(data: any[]) {
    const regions = new Set<string>();
    data.forEach(project => {
      project.environments?.forEach((env:any) => {
        if (env?.region) {
          regions.add(env?.region);
        }
      });
    });
  
    this.regionList = Array.from(regions); 
    this.selectedRegion = this.regionList[0];
  }

  filterEnvironments() {
    const copiedList = [...this.environmentList];
    this.environmentsList = copiedList.filter((env:any) => env.project_id === this.selectedProjectId && env.region === this.selectedRegion);
    this.selectedEnvId = this.environmentsList[0].id;
  }
}
