import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DeploymentsService } from './deployment.service';
import { ToastrService,ToastrModule  } from 'ngx-toastr';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { DeploymentsComponent } from './deployments.component';
import { ActivatedRoute } from '@angular/router';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations'; 

describe('DeploymentsService', () => {
  let service: DeploymentsService;
  let fixture: ComponentFixture<DeploymentsComponent>;
  let httpMock: HttpTestingController;
  let deploymentComponent : DeploymentsComponent;
  const activatedRouteMock = {
    snapshot: {
      paramMap: new Map([
        ['id', 'mock-id'] // or mock any params you need
      ])
    }
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
          imports: [HttpClientTestingModule,ToastrModule.forRoot(),BrowserAnimationsModule], 
          providers: [DeploymentsService,ToastrService,
            { provide: ActivatedRoute, useValue: activatedRouteMock }
          ]
        });
        fixture = TestBed.createComponent(DeploymentsComponent);
        service = TestBed.inject(DeploymentsService);
        httpMock = TestBed.inject(HttpTestingController);
        deploymentComponent = fixture.componentInstance;
      });

      afterEach(() => {
        httpMock.verify();  
      });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should fetch environment deployments successfully', () => {
    const mockEnv = { id: 'env-pkas3u', name: 'dev' };
    const mockResponse = {
      "status": "success",
      "message": "Deployments retrieved successfully",
      "data": [
          {
              "id": "cdc28c12-2161-44de-9742-524d11f24016",
              "user_id": "cdc28c12-2161-44de-9742-524d11f24016",
              "name": "Apex",
              "environment_id": "env-a123b",
              "type": "Type A",
              "provider": "deployment.Provider.Gitlab",
              "repo_url": "Repo",
              "branch_name": "Apex",
              "zip_file_name": "Apex-elite",
              "replicas": "no replicas",
              "instance_type": "instance",
              "build_command": "build",
              "start_command": "start",
              "ephemeral_storage": "storage access",
              "storage": "storage apex",
              "status": "Active",
              "created_at": "2025-03-20T05:10:53.265Z",
              "created_by": "Apex",
              "updated_by": "Apex",
              "updated_at": "2025-03-20T05:10:53.265Z",
              "deleted_at": null
          }
      ]
  }

    deploymentComponent.getEnvironment(mockEnv);
    const req = httpMock.expectOne(`https://api.dev.nimbuz.cloud/deployment-management/v1/${mockEnv.id}/deployments`);
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse); 

    expect(deploymentComponent.tableData).toEqual(mockResponse.data);
    httpMock.verify();
  });
});
