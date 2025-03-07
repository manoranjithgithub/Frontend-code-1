import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ProjectsService } from './projects.service';
import { HttpClient } from '@angular/common/http';
import { ToastrService,ToastrModule  } from 'ngx-toastr';

describe('ProjectsService', () => {
  let service: ProjectsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule,ToastrModule.forRoot()], 
      providers: [ProjectsService,ToastrService]
    });
    service = TestBed.inject(ProjectsService);
    httpMock = TestBed.inject(HttpTestingController); 
  });

  afterEach(() => {
    httpMock.verify();  
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  //getAllProjects
  it('should fetch data successfully', () => {
    const mockData = { projectId: 1, projectName: 'Test' };

    service.getAllProjects().subscribe((data) => {
      expect(data).toEqual(mockData); 
    });

    // Mock the HTTP request
    const req = httpMock.expectOne('https://api.dev.nimbuz.cloud/project-management/v1/projects');
    expect(req.request.method).toBe('GET'); 
    req.flush(mockData); 

    httpMock.verify(); 
  });

  //CreateProject
  it('should create a project with the provided data', () => {
    const projectData = {
      name: 'default',
      description: '',
      envName: 'default',
      region: 'ap-south-1',
    };

    // Mock response data
    const mockResponse = {
      success: true,
      message: 'Project created successfully',
      project:{
        id:'28e087a3-993a-421d-b322',
        name:'default',
        description:'',
        envName:'default',
        region:'ap-south-1'
      }
    };

    // Call the createProject method
    service.createProject(projectData).subscribe((response : any) => {
      expect(response.success).toBe(true); 
      expect(response.message).toBe('Project created successfully'); 
      expect(response.project).toEqual({
        id: '28e087a3-993a-421d-b322',
        name: 'default',
        description: '',
        envName: 'default',
        region: 'ap-south-1',
      });
    });

    // Mock the HTTP request
    const req = httpMock.expectOne('https://api.dev.nimbuz.cloud/project-management/v1/projects/');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(projectData); 

    req.flush(mockResponse); 
  });

  //UpdateProject
  it('should update a project and return the updated project data', () => {
    const projectId = '28e087a3-993a-421d-b322';
    const req = {
      projectName: 'ProjectName',
      description: 'Updated project description',
    };

    const mockResponse = {
      status: 'success',
      message: 'Project updated successfully',
      data:{
        id: '28e087a3-993a-421d-b322',
        name: 'ProjectName',
        description: 'Updated project description',
      }
    };

    service.updateProject(projectId, req).subscribe((response : any) => {
      expect(response.data.id).toBe(projectId); 
      expect(response.data.name).toBe(req.projectName); 
      expect(response.data.description).toBe(req.description); 
    });

    const reqMock = httpMock.expectOne(`https://api.dev.nimbuz.cloud/project-management/v1/projects/${projectId}`);
    expect(reqMock.request.method).toBe('PUT');
    expect(reqMock.request.body).toEqual(req); 

    reqMock.flush(mockResponse); 
  });

  //DeleteProject
  it('should delete a project and return a success message', () => {
    const projectId = '28e087a3-993a-421d-b322'; 

    const mockResponse = {
      success: true,
      message: 'Project deleted successfully',
    };

    service.deleteProject(projectId).subscribe((response : any) => {
      expect(response.success).toBe(true); 
      expect(response.message).toBe('Project deleted successfully'); 
    });

    const reqMock = httpMock.expectOne(`https://api.dev.nimbuz.cloud/project-management/v1/projects/${projectId}`);
    expect(reqMock.request.method).toBe('DELETE'); 
    reqMock.flush(mockResponse); 
  });


  //DeleteEnvironment
  it('should delete a environment and return a success message', () => {
    const mockReq = { projectId:'981ceeac-ba33-4331-a186-255f75b7a560',envId: 'envhlk'};

    const mockResponse = {
      success: true,
      message: 'Environment deleted successfully.',
    };

    service.deleteEnvironment(mockReq.projectId,mockReq.envId).subscribe((response : any) => {
      expect(response.success).toBe(true); 
      expect(response.message).toBe('Environment deleted successfully.'); 
    });

    const reqMock = httpMock.expectOne(`https://api.dev.nimbuz.cloud/project-management/v1/projects/${mockReq.projectId}/environments/${mockReq.envId}`);
    expect(reqMock.request.method).toBe('DELETE'); 
    reqMock.flush(mockResponse); 
  });
});
