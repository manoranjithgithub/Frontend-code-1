import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ViewToolComponent } from './view-tool.component';
import { ToolsService } from '../tools.service';
import { SharedService } from '../../../shared/services/shared.service';
import { ActivatedRoute, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { HttpClientTestingModule } from '@angular/common/http/testing';

describe('ViewToolComponent', () => {
  let component: ViewToolComponent;
  let fixture: ComponentFixture<ViewToolComponent>;
  let toolsService: jasmine.SpyObj<ToolsService>;
  let sharedService: Partial<SharedService>;
  let router: jasmine.SpyObj<Router>;
  let activatedRoute: Partial<ActivatedRoute>;

  let queryParamsSubject: Subject<any>;
  let fragmentSubject: Subject<string>;

  beforeEach(async () => {
    localStorage.setItem('environment', JSON.stringify({ id: 'env1' }));

    queryParamsSubject = new Subject<any>();
    fragmentSubject = new Subject<string>();

    toolsService = jasmine.createSpyObj('ToolsService', ['getToolDetailsById', 'getInstanceTypes']);
    toolsService.getInstanceTypes.and.returnValue(of([
      { instanceType: 't2.micro', cpuVcpu: '1', memoryGb: '1', instanceHourRate: 1 }
    ]));
    toolsService.getToolDetailsById.and.returnValue(of({
      data: { name: 'tool1', schema: { field1: { ui: true, key: 'field1', type: 'text', help: '', children: [], depends_on: null, value: '' } } }
    }));

    router = jasmine.createSpyObj('Router', ['navigate']);
    const envChangeSubject = new Subject<any>();
    sharedService = {
      envValueChange$: envChangeSubject,
      getCurrency: () => 'USD',
      convertAmount: (value: number) => value
    };

    activatedRoute = {
      queryParams: queryParamsSubject,
      fragment: fragmentSubject
    };

    await TestBed.configureTestingModule({
      imports: [ViewToolComponent, HttpClientTestingModule],
      providers: [
        { provide: ToolsService, useValue: toolsService },
        { provide: SharedService, useValue: sharedService },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: activatedRoute },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['error', 'success']) }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    TestBed.overrideComponent(ViewToolComponent as any, {
      set: {
        providers: [
          { provide: ToolsService, useValue: toolsService }
        ]
      }
    });

    await TestBed.compileComponents();

    fixture = TestBed.createComponent(ViewToolComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });


  afterEach(() => {
    localStorage.clear();
  });

  it('should create component', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle visibility', () => {
    const key = 'password';
    expect(component.hide[key]).toBeUndefined();
    component.toggleVisibility(key);
    expect(component.hide[key]).toBeTrue();
    component.toggleVisibility(key);
    expect(component.hide[key]).toBeFalse();
  });

  it('should format currency correctly', () => {
    const formatted = component.formatCurrency(100);
    expect(formatted).toContain('$');
  });

  it('should open modal', () => {
    component.showToolsModel = jasmine.createSpyObj('ModalComponent', ['open', 'close']);
    component.showTools();
    expect(component.showToolsModel.open).toHaveBeenCalled();
  });

  it('should navigate to tools table', () => {
    component.showToolsTable();
    expect(router.navigate).toHaveBeenCalledWith(['/tools']);
  });

  it('should clean up subscription on destroy', () => {
    spyOn(component['subscription'], 'unsubscribe');
    component.ngOnDestroy();
    expect(component['subscription'].unsubscribe).toHaveBeenCalled();
  });

  it('should calculate monthlyInstanceRate from hourlyInstanceRate', () => {
    component.selectedResource = { someKey: { instanceHourRate: 2 } } as any;
    expect(component.monthlyInstanceRate).toBe(1460);
  });

  it('should build form with disabled controls from schema', fakeAsync(() => {
    const schema = {
      fieldA: { ui: true, key: 'fieldA', type: 'text', label: 'A', value: 'valA', help: '', children: [], depends_on: null },
      instanceType: { ui: true, key: 'instanceType', type: 'text', label: 'Instance Type', value: 't2.micro', function: 'resource', help: '', children: [], depends_on: null }
    } as any;

    component.resources = [{ instanceType: 't2.micro', cpuVcpu: '1', memoryGb: '1', instanceHourRate: 3 }];

    component.createForm(schema);
    tick();
    expect(component.form.controls['fieldA']).toBeDefined();
    expect(component.form.controls['fieldA'].disabled).toBeTrue();
    expect(component.selectedResource['Instance Type']?.instanceHourRate).toBe(3);
  }));

  it('should populate toolDetails and create form on viewToolDetails', fakeAsync(() => {
    const createFormSpy = spyOn(component, 'createForm');
    component.selectedView = 'tool1';
    component.viewToolDetails();
    tick();
    expect(toolsService.getToolDetailsById).toHaveBeenCalledWith('env1', 'tool1');
    expect(createFormSpy).toHaveBeenCalled();
  }));

  it('should handle missing query params without throwing', fakeAsync(() => {
    expect(() => {
      queryParamsSubject.next({});
      tick();
    }).not.toThrow();
  }));

  it('should auto-select Networking tab (index 2) when fragment is network-section', fakeAsync(() => {
    fragmentSubject.next('network-section');
    tick();
    expect(component.selectedTabIndex).toBe(2);
  }));

  it('should propagate error when getToolDetailsById fails', fakeAsync(() => {
    toolsService.getToolDetailsById.and.returnValue(throwError(() => new Error('service-fail')));
    component.selectedView = 'tool1';
    expect(() => {
      component.viewToolDetails();
      tick();
    }).toThrowError('service-fail');
  }));

  it('should switch selectedSdkTab when setSdkTab is called', () => {
    expect(component.selectedSdkTab).toBe('curl');
    component.setSdkTab('python');
    expect(component.selectedSdkTab).toBe('python');
    component.setSdkTab('javascript');
    expect(component.selectedSdkTab).toBe('javascript');
  });

  it('should return correct host, ports display, and database credentials', () => {
    component.toolDetails = {
      data: {
        name: 'my-postgres-tool',
        chart: 'postgresql',
        publicHost: 'https://postgres.example.com',
        privateHost: 'postgres-internal',
        ports: [{ publicPort: 5432, privatePort: 5432 }]
      }
    };
    component.selectNetworkType('public');
    expect(component.toolHost).toBe('postgres.example.com');
    expect(component.toolPortsDisplay).toBe('Priv: 5432 / Pub: 5432');
    expect(component.toolPort).toBe(5432);
    expect(component.toolChart).toBe('postgresql');

    component.selectNetworkType('private');
    expect(component.toolHost).toBe('postgres-internal');
    expect(component.toolPort).toBe(5432);
  });

  it('should return dynamic connection guide titles and subtitles based on chart', () => {
    component.toolDetails = { data: { chart: 'postgresql' } };
    expect(component.integrationTitle).toBe('PostgreSQL Connection Guide');
    expect(component.integrationSubtitle).toContain('PostgreSQL');

    component.toolDetails = { data: { chart: 'mysql' } };
    expect(component.integrationTitle).toBe('MySQL Connection Guide');
    expect(component.integrationSubtitle).toContain('MySQL');

    component.toolDetails = { data: { chart: 'mongodb' } };
    expect(component.integrationTitle).toBe('MongoDB Connection Guide');
  });

  it('should generate correct connection snippets for PostgreSQL', () => {
    component.toolDetails = {
      data: {
        name: 'my-pg',
        chart: 'postgresql',
        publicHost: 'pg.example.com',
        privateHost: 'pg-private.internal',
        ports: [{ publicPort: 5432, privatePort: 5433 }]
      }
    };
    component.selectNetworkType('public');
    component.setSdkTab('curl');
    expect(component.curlSnippet).toContain('psql "postgresql://postgres:<YOUR_PASSWORD>@pg.example.com:5432/postgres"');
    
    component.setSdkTab('python');
    expect(component.pythonSnippet).toContain('import psycopg');
    expect(component.pythonSnippet).toContain('host="pg.example.com"');

    component.setSdkTab('javascript');
    expect(component.jsSnippet).toContain("import pg from 'pg'");

    component.setSdkTab('php');
    expect(component.phpSnippet).toContain('$dsn = "pgsql:host=$host;port=$port;dbname=$db;"');
    expect(component.phpSnippet).toContain("$host = 'pg.example.com';");

    component.selectNetworkType('private');
    component.setSdkTab('curl');
    expect(component.curlSnippet).toContain('psql "postgresql://postgres:<YOUR_PASSWORD>@pg-private.internal:5433/postgres"');
    
    component.setSdkTab('php');
    expect(component.phpSnippet).toContain("$host = 'pg-private.internal';");
  });

  it('should copy current snippet and show success toast', () => {
    const mockClipboard = jasmine.createSpyObj('Clipboard', ['writeText']);
    Object.defineProperty(navigator, 'clipboard', {
      value: mockClipboard,
      writable: true
    });
    
    component.toolDetails = {
      data: {
        name: 'generic-tool',
        chart: 'nginx',
        publicHost: 'nginx.example.com'
      }
    };
    component.selectNetworkType('public');
    component.setSdkTab('curl');
    component.copyCurrentSnippet();
    
    expect(mockClipboard.writeText).toHaveBeenCalledWith("curl -X GET 'https://nginx.example.com'");
    const toastrSpy = TestBed.inject(ToastrService) as jasmine.SpyObj<ToastrService>;
    expect(toastrSpy.success).toHaveBeenCalledWith('Code copied to clipboard');
  });
});
