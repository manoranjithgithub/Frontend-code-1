import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { DefaultHeaderComponent } from 'src/app/layout';
import {
  ContainerComponent, ShadowOnScrollDirective, InputGroupComponent, InputGroupTextDirective,
  FormControlDirective, CardGroupComponent, CardComponent, CardBodyComponent, FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
} from '@coreui/angular';
import { CommonModule } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { DeploymentsService } from 'src/app/services/deployments.service';
import { ListItem } from 'src/app/shared/modal/list-item.model';
import { Observable } from 'rxjs';

import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../../shared/store/dropdown.selectors';

interface DataFormGroup {
  key: FormControl<string | null>;
  value: FormControl<any>;
}

type DataFormArray = FormArray<FormGroup<DataFormGroup>>;

@Component({
  selector: 'app-create-config',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, RouterLink, RouterOutlet,
    DefaultHeaderComponent, ContainerComponent, ShadowOnScrollDirective, InputGroupComponent,
    InputGroupTextDirective, FormControlDirective, CardGroupComponent, CardComponent, FormCheckInputDirective,
    FormCheckLabelDirective, CardBodyComponent, FormDirective, FormCheckComponent],
  templateUrl: './create-config.component.html',
  styleUrl: './create-config.component.scss',
  providers: [DeploymentsService]
})
export class CreateConfigComponent {
  form!: FormGroup;
  formId: string = '';
  selectedValue$: Observable<ListItem | null>;
  env: any;
  isView: boolean = false;

  constructor(private activatedRoute: ActivatedRoute, private fb: FormBuilder, private router: Router,
    private toaster: ToastrService, private http: DeploymentsService, private store: Store,
  ) {
    this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
    this.initializeForm();
    this.activatedRoute.queryParams.subscribe(params => {
      this.formId = params['id'];
      this.isView = params['view'] === 'true';
      if (params['view'] === 'true') {
        this.form.disable();
      }
    });
  }
  ngOnInit(): void {
    this.selectedValue$.subscribe(value => {
      if (value) {
        this.env = value.id
        if (this.formId) {
          this.http.getConfigByName(this.env, this.formId).subscribe((res: any) => {
            console.log(res.data)
            this.populateForm(res.data);
            if (this.isView) {
              const dataArray = this.form.get('data') as FormArray;
              dataArray.controls.forEach(group => {
                (group as FormGroup).disable();
              });
            }

          })
        }
      }
    });
  }

  initializeForm(): void {
    this.form = this.fb.group({
      name: ['', Validators.required],
      data: this.fb.array([this.createDataGroup()])
    });


  }
  get data(): FormArray {
    return this.form.get('data') as FormArray;
  }

  createDataGroup(): FormGroup {
    return this.fb.group({
      key: [''],
      value: ['']
    });
  }

  addData(): void {
    this.data.push(this.createDataGroup());
  }

  removeData(index: number): void {
    const dataFormArray = this.data;
    if (dataFormArray.length > 1) {
      dataFormArray.removeAt(index);
    } else {
      this.toaster.warning('Cannot remove the last item.');
    }
  }


  onSubmit(): void {
    if (!this.form.valid) {
      this.toaster.error('Fill the missing fields');
      return
    }
    const formValue = this.form.value;
    const transformedData = this.transformData(formValue.data);

    const req = {
      name: formValue.name,
      data: transformedData
    };
    if (this.formId) {
      this.http.updateConfig(this.env, this.formId, req).subscribe((res: any) => {
        if (res.success) {
          this.toaster.success('Created Successfully');
          this.router.navigate(['/configs'])
          console.log(res);
        } else {
          this.toaster.error(res.message);
        }
      })
    } else {
      this.http.createConfig(this.env, req).subscribe((res: any) => {
        if (res.success) {
          this.toaster.success('Created Successfully');
          this.router.navigate(['/configs'])
          console.log(res);
        } else {
          this.toaster.error(res.message);
        }
      })
    }
  }

  goToBack(): void {
    this.router.navigate(['/configs']);
  }
  private transformData(dataArray: any[]): { [key: string]: string } {
    const result: { [key: string]: string } = {};
    dataArray.forEach(item => {
      if (item.key && item.value) {
        result[item.key] = item.value;
      }
    });
    return result;
  }

  populateForm(response: any) {
    const name = response.name;
    const data = response.data;

    const dataArray = this.form.get('data') as DataFormArray;
    dataArray.clear();

    this.form.patchValue({
      name: name
    });

    Object.keys(data).forEach(key => {
      const formGroup = this.fb.group({
        key: [key],
        value: [data[key]]
      }) as FormGroup<DataFormGroup>;

      dataArray.push(formGroup);
    })
  }
}
