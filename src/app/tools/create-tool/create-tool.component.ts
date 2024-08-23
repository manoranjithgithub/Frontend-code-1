import { Component, OnDestroy, OnInit } from '@angular/core';
import { DeploymentsService } from 'src/app/services/deployments.service';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../../shared/store/dropdown.selectors';
import { Observable, Subscription } from 'rxjs';
import { FormField, ListItem } from 'src/app/shared/modal/list-item.model';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import {
  ContainerComponent, ShadowOnScrollDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective, FormCheckLabelDirective,
} from '@coreui/angular';
import { ToastrService } from 'ngx-toastr';
@Component({
  selector: 'app-create-tool',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, ContainerComponent, ShadowOnScrollDirective, CardGroupComponent, CardComponent, CardBodyComponent],
  templateUrl: './create-tool.component.html',
  styleUrl: './create-tool.component.scss',
  providers: [DeploymentsService]
})
export class CreateToolComponent implements OnInit, OnDestroy {

  selectedValue$: Observable<ListItem | null>;
  private subscription: Subscription | undefined;

  form: FormGroup = this.fb.group({});
  formStructure: FormField[] = [];
  submitted: boolean = false;
  isShowForm: boolean = false;
  imgList: any = [];
  env: string = '';
  toolDetails: any;

  constructor(private http: DeploymentsService, private store: Store, private ac: ActivatedRoute,
    private route: Router, private fb: FormBuilder, private toastr:ToastrService
  ) {
    // this.ac.queryParams.subscribe(params => {

    // });
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
  }

  ngOnInit(): void {
    this.subscription = this.selectedValue$.subscribe(value => {
      if (value) {
        this.env = value?.id;
      }
    });
    this.http.getAvailableToolsList().subscribe((res: any) => {
      this.imgList = res.data
    })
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
        default_value: ''
      },
      ...schema
    };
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
      this.http.createTools(this.env, req).subscribe((res:any) => {
        if(res.success){
          this.toastr.success('Created successfully');
          this.route.navigate(['/tools'])
        }
      })
    } else {
      this.submitted = true;
      return
    }
  }
  onImageClick(value: any) {
    this.isShowForm = true;
    this.http.getFormDetailsByTool(value.id).subscribe((res: any) => {
      this.toolDetails = res.data;
      const modifiedSchema = this.addNameField(res.data?.schema);
      this.createForm(modifiedSchema);
    })
  }
  showToolsTable() {
    this.route.navigate(['/tools'])
  }
  showIconList() {
    this.isShowForm = false;
    this.formStructure = [];
  }
  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}
