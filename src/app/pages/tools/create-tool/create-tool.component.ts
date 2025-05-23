import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormField, } from '../../../core/models/list-item.model';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import {
  ContainerComponent, ShadowOnScrollDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective, FormCheckLabelDirective
} from '@coreui/angular';
import { ToastrService } from 'ngx-toastr';
import { SharedService } from '../../../shared/services/shared.service';
import { MarkdownModule } from 'ngx-markdown';
import { Subscription } from 'rxjs';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { ToolsService } from '../tools.service';
import { ModalComponent } from '../../../shared/components/model/model.component';
@Component({
  selector: 'app-create-tool',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, ContainerComponent, ShadowOnScrollDirective,
    CardGroupComponent, CardComponent, CardBodyComponent, MarkdownModule, LoaderComponent, ModalComponent],
  templateUrl: './create-tool.component.html',
  styleUrl: './create-tool.component.scss',
  providers: [ToolsService]
})
export class CreateToolComponent implements OnInit, OnDestroy {

  @ViewChild('showToolsModel') private showToolsModel!: ModalComponent;

  form!: FormGroup;
  formStructure: FormField[] = [];
  submitted: boolean = false;
  isShowForm: boolean = false;
  imgList: any = [];
  env: string = '';
  toolDetails: any;
  isInstall: boolean = false;
  isEdit: boolean = false;
  toolName: string = '';
  private subscription: Subscription = new Subscription();
  allFieldKeyValues: any = [];
  markdownText: string = '';
  selectedTool: boolean = true;
  showToolsConfig = {
    modalTitle: 'View details',
    width: '700px',
    height: '416px',
    hideDismissButton: () => false,
    hideCloseButton: () => false
  };

  constructor(private http: ToolsService, private ac: ActivatedRoute,
    private route: Router, private fb: FormBuilder, private toastr: ToastrService,
    private sharedService: SharedService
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
    if (this.toolName) {
      this.http.getToolsValuesToUpdate(this.env, this.toolName).subscribe((res: any) => {
        this.toolDetails = res.data;
        this.isShowForm = true;
        this.isEdit = true;
        const modifiedSchema = this.addNameField(this.toolDetails.schema)
        this.populateForm(modifiedSchema);
      })
    }
    else {
      this.http.getAvailableToolsList().subscribe((res: any) => {
        this.imgList = res.data
        this.selectedTool = this.imgList[0].name;
        this.onImageClick(this.imgList[0]);
      })
    }
  }

  private lowercaseValidator(control: FormControl) {
    const value = control.value;
    return /^[a-z-]+$/.test(value) ? null : { lowercase: true };
  }

  private gigabyteValidator(control: FormControl) {
    const value = control.value;
    const regex = /^\d+(\.\d+)?$/;
    if (value && !regex.test(value)) {
      return { gigabyteValidator: true };
    }
    return null;
  }

  private passwordValidator(control: FormControl) {
    const value = control.value || '';
    const errors: any = {};
    if (value.length < 10) {
      errors.minLength = true;
    }
    if (!/[a-zA-Z]/.test(value)) {
      errors.letter = true;
    }
    if (!/[!@#$%^&*(),.?":{}|<>_\-\\[\]/+=`~;]/.test(value)) {
      errors.specialChar = true;
    }
    if (!/[0-9]/.test(value)) {
      errors.number = true;
    }
    if (/\s/.test(value)) {
      errors.noSpaces = true;
    }
    return Object.keys(errors).length ? errors : null;
  }

  createForm(fields: { [key: string]: FormField }): void {
    const group: { [key: string]: FormControl } = {};

    this.formStructure = [];

    for (const key in fields) {
      if (fields.hasOwnProperty(key)) {

        const field = fields[key];
        console.log('field', field)

        const validators = [Validators.required];

        if (
          field.key === 'name'
        ) {
          validators.push(this.lowercaseValidator);
        }

        if (
          field.key === 'root_password' ||
          field.key === 'auth.password' ||
          field.key === 'auth.postgresPassword' ||
          field.key === 'auth.rootPassword' ||
          field.key === 'auth.replicaSetKey'
        ) {
          validators.push(this.passwordValidator);
        }

        if (field.key === 'mysql.primary.persistance.size' ||
          field.key === 'postgresql.primary.persistence.size' ||
          field.key === 'mongodb.persistence.size' ||
          field.key === 'postgresql.readReplicas.persistence.size'
        ) {
          validators.push(this.gigabyteValidator);
        }

        const control = new FormControl(field.default_value || '', validators);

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
        value: this.toolDetails.name
      },
      ...schema
    };
  }

  populateForm(fields: { [key: string]: FormField }): void {
    const group: { [key: string]: FormControl } = {};

    this.formStructure = [];

    for (const key in fields) {
      if (fields.hasOwnProperty(key)) {

        const field = fields[key];
        console.log('field', field)

        const validators = [Validators.required];

        if (
          field.key === 'name'
        ) {
          validators.push(this.lowercaseValidator);
        }

        if (
          field.key === 'root_password' ||
          field.key === 'auth.password' ||
          field.key === 'auth.postgresPassword' ||
          field.key === 'auth.rootPassword' ||
          field.key === 'auth.replicaSetKey'
        ) {
          validators.push(this.passwordValidator);
        }

        if (field.key === 'mysql.primary.persistance.size' ||
          field.key === 'postgresql.primary.persistence.size' ||
          field.key === 'mongodb.persistence.size' ||
          field.key === 'postgresql.readReplicas.persistence.size'
        ) {
          validators.push(this.gigabyteValidator);
        }

        const control = new FormControl(field.default_value || '', validators);

        group[field.key] = control;
        this.formStructure.push(field);
      }
    }
    this.form = this.fb.group(group);
  }

  onSubmit(): void {
    const { name, ...formValues } = this.form.getRawValue();


    if (this.form.valid) {
      const sizeFields = [
        'mysql.primary.persistance.size',
        'postgresql.primary.persistence.size',
        'mongodb.persistence.size',
        'postgresql.readReplicas.persistence.size'
      ];

      sizeFields.forEach(path => {
        const value = this.getValueByPath(formValues, path);
        if (value && /^\d+$/.test(value)) {
          this.setValueByPath(formValues, path, `${value}Gi`);
        }
      });

      const req = {
        name: name,
        chart: this.toolDetails.chart,
        version: this.toolDetails.version,
        repository: this.toolDetails.repository,
        values: formValues
      }
      if (this.toolName) {
        req.name = this.toolDetails.name;
        this.http.updateTools(this.env, this.toolName, req).subscribe((res: any) => {
          if (res.success) {
            this.toastr.success('Updated successfully');
            this.route.navigate(['/tools'])
          }
        })
      }
      else {
        this.http.createTools(this.env, req).subscribe((res: any) => {
          if (res.status) {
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

  install() {
    this.isInstall = false;
    this.isShowForm = true;
    this.submitted = false;
    const modifiedSchema = this.addNameField(this.toolDetails.schema);
    this.createForm(modifiedSchema);
  }

  showToolsTable() {
    this.route.navigate(['/tools'])
  }

  showIconList() {
    if (this.isEdit) {
      window.history.back();
    }
    this.isShowForm = false;
    this.formStructure = [];
  }

  getmarkData(description: any) {
    return description
      .replace(/\\n/g, '\n')
      .replace(/\\#/g, '#');
  }

  getValueByPath(obj: any, path: string): any {
    return path.split('.').reduce((acc, part) => acc?.[part], obj);
  }

  setValueByPath(obj: any, path: string, value: any): void {
    const parts = path.split('.');
    const last = parts.pop()!;
    const target = parts.reduce((acc, part) => acc[part] ||= {}, obj);
    target[last] = value;
  }

  ngOnDestroy() {
    this.subscription?.unsubscribe();
  }

  toolsBack() {
    this.route.navigate(['/tools']);
  }

  toolsListBack() {
    this.isInstall = true;
    this.isShowForm = false;
  }

  showTools(): void {
    this.showToolsModel.open();
  }

  closeTools(): void {
    this.showToolsModel.close();
  }

}

