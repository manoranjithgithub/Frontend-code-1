import { Component, OnDestroy, OnInit  } from '@angular/core';
import { DeploymentsService } from '../../../shared/services/deployments.service';
import { FormField, } from '../../../core/models/list-item.model';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import {
  ContainerComponent, ShadowOnScrollDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective, FormCheckLabelDirective,
} from '@coreui/angular';
import { ToastrService } from 'ngx-toastr';
import { SharedService } from '../../../shared/services/shared.service';
import {MarkdownModule} from 'ngx-markdown';
import { Subscription } from 'rxjs';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';

@Component({
    selector: 'app-create-tool',
    standalone:true,
    imports: [CommonModule, ReactiveFormsModule, FormsModule, ContainerComponent, ShadowOnScrollDirective, CardGroupComponent, CardComponent, CardBodyComponent, MarkdownModule, LoaderComponent],
    templateUrl: './create-tool.component.html',
    styleUrl: './create-tool.component.scss',
    providers: [DeploymentsService]
})
export class CreateToolComponent implements OnInit, OnDestroy {

  form!: FormGroup;
  formStructure: FormField[] = [];
  submitted: boolean = false;
  isShowForm: boolean = false;
  imgList: any = [];
  env: string = '';
  toolDetails: any;
  isInstall: boolean = false;
  isEdit:boolean = false;
  toolName:string = '';
  private subscription: Subscription = new Subscription();

  constructor(private http: DeploymentsService, private ac: ActivatedRoute,
    private route: Router, private fb: FormBuilder, private toastr: ToastrService, 
    private sharedService:SharedService
  ) {
    this.form = this.fb.group({})
    const storedValue = this.sharedService.getCookie('environment');
    if (storedValue) {
      this.env = JSON.parse(storedValue).id;
    }
   
    this.ac.queryParams.subscribe(params => {
      this.toolName = params['name'];
  })
}

  ngOnInit(): void {
    this.subscription = this.sharedService.envValueChange$.subscribe(value => {
      this.route.navigate(['/tools']);
   });
    //edit
    if(this.toolName){
      this.http.getToolsValuesToUpdate(this.env,this.toolName).subscribe((res:any)=>{
        this.toolDetails = res.data;
        this.isShowForm = true;
        this.isEdit = true;
        const modifiedSchema = this.addNameField(this.toolDetails.schema)
        this.populateForm(modifiedSchema);
      })
    }
    else{
      this.http.getAvailableToolsList().subscribe((res: any) => {
        this.imgList = res.data
      })
    }
  }

  createForm(fields: { [key: string]: FormField }): void {
    const group: { [key: string]: FormControl } = {};

    for (const key in fields) {
      if (fields.hasOwnProperty(key)) {
        const field = fields[key];
        const control = new FormControl(
          field.default_value || '',
          Validators.required
        );
        group[field.key] = control;
        this.formStructure.push(field);
      }
    }
    this.form = this.fb.group(group);
  }

  addNameField(schema: FormField): any {
    return {
      name: {
        key: 'name',
        type: 'text',
        label: 'Name',
        children: {},
        depends_on: null,
        default_value: '',
        value:this.toolDetails.name
      },
      ...schema
    };
  }

  populateForm(fields: { [key: string]: FormField }): void {
    const group: { [key: string]: FormControl } = {};

    for (const key in fields) {
      if (fields.hasOwnProperty(key)) {
        const field = fields[key];
       
        const control = new FormControl(
          field.value || '',
          Validators.required
        );
        if(key == 'name') 
          control.disable();
        group[field.key] = control;
        this.formStructure.push(field);
      }
    }
    this.form = this.fb.group(group);
  }


  onSubmit(): void {
    const { name, ...formValues } = this.form.getRawValue();

    if (this.form.valid) {
      const req = {
        name: name,
        chart: this.toolDetails.chart,
        version: this.toolDetails.version,
        repository: this.toolDetails.repository,
        values: formValues
      }
    if(this.toolName){
      req.name = this.toolDetails.name;
      this.http.updateTools(this.env,this.toolName,req).subscribe((res:any) => {
        if (res.success) {
          this.toastr.success('Updated successfully');
          this.route.navigate(['/tools'])
        }
      })
    }
    else{
      this.http.createTools(this.env, req).subscribe((res: any) => {
        if (res.success) {
          this.toastr.success('Created successfully');
          this.route.navigate(['/tools'])
        }
      })
    }
    } else {
      this.submitted = true;
      return
    }
  }


  onImageClick(value: any) {
    this.isInstall = true;
    this.isShowForm = false;
    this.http.getFormDetailsByTool(value.id).subscribe((res: any) => {
      this.toolDetails = res.data;
    });
  }

  install(){
    this.isInstall = false;
    this.isShowForm = true;
    const modifiedSchema = this.addNameField(this.toolDetails.schema);
    this.createForm(modifiedSchema);
  }

  showToolsTable() {
    this.route.navigate(['/tools'])
  }
  showIconList() {
    if(this.isEdit){
      window.history.back();
    }
    this.isShowForm = false;
    this.formStructure = [];
  }

  ngOnDestroy() {
    this.subscription?.unsubscribe();
  }
  }

