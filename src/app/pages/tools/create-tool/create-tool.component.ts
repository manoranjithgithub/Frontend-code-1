import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormField, ResourceInfo, } from '../../../core/models/list-item.model';
import { ActivatedRoute, Router } from '@angular/router';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { ShadowOnScrollDirective } from '@coreui/angular';
import { ToastrService } from 'ngx-toastr';
import { SharedService } from '../../../shared/services/shared.service';
import { MarkdownModule } from 'ngx-markdown';
import { Subscription } from 'rxjs';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { ToolsService } from '../tools.service';
import { ModalComponent } from '../../../shared/components/model/model.component';
import { SHARED_IMPORTS } from '../../../shared/shared-imports';
@Component({
  selector: 'app-create-tool',
  standalone: true,
  imports: [ShadowOnScrollDirective, MarkdownModule, LoaderComponent, ModalComponent, SHARED_IMPORTS],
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
  isInstall: boolean = true;
  toolName: string = '';
  private subscription: Subscription = new Subscription();
  private dependencySubscriptions: Subscription[] = [];
  private fieldControls: { [key: string]: FormControl } = {};
  private fieldValidators: { [key: string]: ValidatorFn[] } = {};
  allFieldKeyValues: any = [];
  markdownText: string = '';
  selectedTool: string = '';
  showToolsConfig = {
    modalTitle: 'View details',
    width: '700px',
    height: '416px',
    hideDismissButton: () => false,
    hideCloseButton: () => false
  };
  toolNames: any = [];
  hide: { [key: string]: boolean } = {};
  selectedResource: { [key: string]: ResourceInfo | undefined } = { key: { cpuVcpu: '', memoryGb: '', instanceHourRate: 0 } };
  resources: any[] = [];

  constructor(private http: ToolsService, private ac: ActivatedRoute,
    private route: Router, private fb: FormBuilder, private toastr: ToastrService,
    private sharedService: SharedService
  ) {
    this.form = this.fb.group({})
    const storedValue = localStorage.getItem('environment');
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
    this.http.getAvailableToolsList().subscribe((res: any) => {
      this.imgList = Object.values(res.data);
    })
    const availableTools = JSON.parse(localStorage.getItem('availableTools') || '{}');
    if (availableTools.length > 0) {
      this.toolNames = availableTools;
    }
    this.http.getInstanceTypes().subscribe((res: any) => {
      const items = Array.isArray(res?.data) ? res.data.slice() : [];
      items.sort((a: any, b: any) => {
        const pa = parseFloat(String(a.price || a.instanceHourRate || '').replace(/[^0-9.]/g, '')) || 0;
        const pb = parseFloat(String(b.price || b.instanceHourRate || '').replace(/[^0-9.]/g, '')) || 0;
        return pa - pb;
      });
      this.resources = items;

    })
  }

  private gigabyteValidator(control: FormControl) {
    const value = control.value;
    const regex = /^\d+(\.\d+)?$/;
    if (value && !regex.test(value)) {
      return { gigabyteValidator: true };
    }
    return null;
  }

  createForm(fields: { [key: string]: FormField }): void {
    const group: { [key: string]: FormControl } = {};

    this.dependencySubscriptions.forEach(subscription => subscription.unsubscribe());
    this.dependencySubscriptions = [];
    this.fieldControls = {};
    this.fieldValidators = {};
    this.formStructure = [];

    for (const key in fields) {
      if (fields.hasOwnProperty(key)) {
        if (fields[key].ui || fields[key].depends_on || key === 'n8n.db.type') {
          const field = fields[key];
          field.key = field.key ?? key;
          if (this.isN8nEnabledField(field.key)) continue;

          const validators = [Validators.required];
          if (field.key === 'name') {
            validators.push(
              Validators.maxLength(30),
              this.regexValidator(
                new RegExp("^(?!\\d)(?!.*[-]{2})(?!.*[A-Z])[a-z0-9]+(?:-[a-z0-9]+)*$"),
                "Name must not start with a number. Only lowercase letters, numbers, and separators (., -) are allowed. No consecutive separators or uppercase letters. Dots (.) are not allowed"
              ),
              this.uniqueNameValidator(this.toolNames)
            );
            if (this.selectedTool === 'mysql') {
              validators.push((control: AbstractControl) => {
                const value = control.value || '';
                return value.includes('mysql')
                  ? { forbiddenName: 'Name cannot include "mysql".' }
                  : null;
              });
            }
          }

          if (field.validation?.regex) {
            validators.push(this.regexValidator(new RegExp(field.validation.regex), field.validation.error_message));
          }

          if (field.append === 'Gi') {
            validators.push(this.gigabyteValidator);
          }

          if (field.type === 'password') {
            this.hide[field.key] = true;
          }
          if (field.function === 'resource') {
            field.default_value = field.options[0];
            this.selectedResource[field.label] = this.resources.find(resource => resource.instanceType === field.options[0]) || { cpuVcpu: '', memoryGb: '', instanceHourRate: 0 };
          }
          this.fieldValidators[field.key] = validators;
          const defaultValue = field.key === 'n8n.db.type'
            ? field.default_value || field.options?.find((option: any) => option === 'sqlite') || field.options?.[0] || ''
            : field.default_value || '';
          const control = new FormControl({
            value: defaultValue,
            disabled: !!field.disabled || !!field.depends_on && !this.hasDependencyValue(field.depends_on, group)
          }, validators);

          group[field.key] = control;
          this.fieldControls[field.key] = control;
          this.formStructure.push(field);
        }
      }
    }
    this.form = this.fb.group(group);

    const databaseControl = this.form.controls['n8n.db.type'];
    if (this.isN8nTool() && databaseControl) {
      this.dependencySubscriptions.push(
        databaseControl.valueChanges.subscribe(() => this.updateDependentFields())
      );
    }

    this.formStructure
      .filter(field => field.depends_on)
      .forEach(field => {
        const dependencyKey = this.getDependencyKey(field.depends_on);
        const dependencyControl = dependencyKey ? this.form.controls[dependencyKey] : null;
        if (dependencyControl) {
          this.dependencySubscriptions.push(
            dependencyControl.valueChanges.subscribe(() => this.updateDependentFields())
          );
        }
      });
    this.updateDependentFields();
  }

  isFieldVisible(field: FormField): boolean {
    const selectedDatabase = this.form.controls['n8n.db.type']?.value;
    if (this.isN8nTool()) {
      if (field.key.startsWith('n8n.main.') && selectedDatabase !== 'sqlite') return false;
      if (field.key.startsWith('n8n.postgresql.') && !this.isPostgresDatabase(selectedDatabase)) return false;
    }

    const dependency = this.getDependency(field.depends_on);
    if (!dependency) return true;

    const value = this.form.controls[dependency.key]?.value;
    return value !== undefined && value !== null && value !== '' &&
      (dependency.expectedValue === undefined || this.matchesDependencyValue(value, dependency.expectedValue));
  }

  private hasDependencyValue(dependency: FormField['depends_on'], controls: { [key: string]: FormControl }): boolean {
    const dependencyInfo = this.getDependency(dependency);
    if (!dependencyInfo) return false;

    const value = controls[dependencyInfo.key]?.value;
    return value !== undefined && value !== null && value !== '' &&
      (dependencyInfo.expectedValue === undefined || this.matchesDependencyValue(value, dependencyInfo.expectedValue));
  }

  private getDependency(dependency: FormField['depends_on']): { key: string; expectedValue?: any } | null {
    if (typeof dependency === 'string') {
      const [key, expectedValue] = dependency.split('=').map(value => value.trim());
      return key ? { key, ...(expectedValue ? { expectedValue } : {}) } : null;
    }
    if (Array.isArray(dependency)) {
      const key = dependency.find(value => typeof value === 'string');
      if (typeof key !== 'string') return null;
      const expectedValue = dependency.find(value => value !== key && typeof value !== 'object');
      return { key, ...(expectedValue !== undefined ? { expectedValue } : {}) };
    }
    if (dependency && typeof dependency === 'object') {
      const dependencyObject = dependency as any;
      const key = dependencyObject.key || dependencyObject.field || dependencyObject.name;
      if (typeof key === 'string') {
        return { key, expectedValue: dependencyObject.value ?? dependencyObject.expectedValue ?? dependencyObject.values };
      }
      const objectKey = Object.keys(dependencyObject)[0];
      if (objectKey) return { key: objectKey, expectedValue: dependencyObject[objectKey] };
      const nestedDependency = Object.values(dependencyObject).find(value =>
        typeof value === 'string' || Array.isArray(value) || (value && typeof value === 'object')
      );
      if (nestedDependency && nestedDependency !== dependency) {
        return this.getDependency(nestedDependency as FormField['depends_on']);
      }
    }
    return null;
  }

  private getDependencyKey(dependency: FormField['depends_on']): string | null {
    return this.getDependency(dependency)?.key || null;
  }

  private matchesDependencyValue(value: any, expectedValue: any): boolean {
    return Array.isArray(expectedValue)
      ? expectedValue.includes(value)
      : String(value).toLowerCase() === String(expectedValue).toLowerCase();
  }

  private isPostgresDatabase(value: any): boolean {
    const databaseType = String(value || '').toLowerCase();
    return databaseType === 'postgres' || databaseType === 'postgresdb' || databaseType === 'postgresql';
  }

  private isN8nTool(): boolean {
    const toolName = String(this.selectedTool || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return toolName === 'n8n' || toolName.startsWith('n8n');
  }

  private isN8nEnabledField(fieldKey: string): boolean {
    return this.isN8nTool() &&
      (fieldKey === 'n8n.main.enabled' || fieldKey === 'n8n.postgresql.enabled');
  }

  private updateDependentFields(): void {
    this.formStructure
      .filter(field => field.depends_on || (this.isN8nTool() &&
        (field.key.startsWith('n8n.main.') || field.key.startsWith('n8n.postgresql.'))))
      .forEach(field => {
        const control = this.form.controls[field.key] || this.fieldControls[field.key];
        if (!control) return;
        const isVisible = this.isFieldVisible(field);
        if (this.isN8nDatabaseField(field)) {
          if (isVisible) {
            control.setValidators(this.fieldValidators[field.key] || []);
            if (!this.form.contains(field.key)) {
              this.form.addControl(field.key, control);
            }
          } else {
            control.reset('', { emitEvent: false });
            control.clearValidators();
            control.setErrors(null);
            if (this.form.contains(field.key)) {
              this.form.removeControl(field.key);
            }
            return;
          }
        }
        if (isVisible) {
          control.enable({ emitEvent: false });
          control.updateValueAndValidity({ emitEvent: false });
        } else {
          control.reset('', { emitEvent: false });
          control.setErrors(null);
          control.disable({ emitEvent: false });
        }
      });
  }

  private isN8nDatabaseField(field: FormField): boolean {
    return this.isN8nTool() &&
      (field.key.startsWith('n8n.main.') || field.key.startsWith('n8n.postgresql.'));
  }
  onFieldBlur(fieldKey: string) {
    if (fieldKey === 'name') {
      const nameValue = this.form.get('name')?.value;
      if (fieldKey) {
        this.form.get(fieldKey)?.updateValueAndValidity();
      }
      const nameExists = this.toolNames.some((name: any) => name === nameValue);
    }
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
        value: this.toolDetails.name,
        options: [],
        validation: {},
        placeholder: '',
        ui: true
      },
      ...schema
    };
  }

  onSubmit(): void {
    this.updateDependentFields();
    const { name, ...formValues } = this.form.getRawValue();

    if (this.form.valid) {
      const instanceTypeField = this.formStructure.find(field => field.function === 'resource');
      const instanceType = instanceTypeField ? formValues[instanceTypeField.key] : undefined;

      this.formStructure.forEach(field => {
        if (field.append && formValues.hasOwnProperty(field.key)) {
          formValues[field.key] = formValues[field.key] + field.append;
        }
      });
      const selectedDatabase = formValues['n8n.db.type'];

      if (this.isN8nTool()) {
        Object.keys(formValues).forEach(key => {
          const isSqliteField = key.startsWith('n8n.main.');
          const isPostgresField = key.startsWith('n8n.postgresql.');
          if ((isSqliteField && selectedDatabase !== 'sqlite') ||
            (isPostgresField && !this.isPostgresDatabase(selectedDatabase))) {
            delete formValues[key];
          }
        });
      }

      const req = {
        name: name,
        chart: this.toolDetails.chart,
        version: this.toolDetails.version,
        repository: this.toolDetails.repository,
        values: formValues,
        instanceType: instanceType,
        environmentId: this.env,
        projectId: JSON.parse(localStorage.getItem('project') || '{}').id
      }
      if (this.env) {
        this.http.createTools(req).subscribe((res: any) => {
          if (res.status) {
            this.toastr.success('Created successfully');
            this.route.navigate(['/tools'])
          }
        })
      }
    }
    else {
      this.submitted = true;
      return
    }
  }

  onImageClick(value: any) {
    this.selectedTool = value.name;
    this.isInstall = true;
    this.isShowForm = false;
    this.http.getFormDetailsByTool(value.id).subscribe((res: any) => {
      this.toolDetails = res.data;
      this.install()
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

  getmarkData(description: any) {
    return description
      .replace(/\\n/g, '\n')
      .replace(/\\#/g, '#');
  }

  ngOnDestroy() {
    this.subscription?.unsubscribe();
    this.dependencySubscriptions.forEach(subscription => subscription.unsubscribe());
  }

  toolsListBack() {
    this.isInstall = true;
    this.isShowForm = false;
  }

  showTools(toolDetails: any): void {
    this.toolDetails = toolDetails;
    this.showToolsModel.open();
  }

  closeTools(): void {
    this.showToolsModel.close();
  }
  regexValidator(pattern: RegExp, errorMessage: string): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      if (!control.value) return null; // skip empty value
      return pattern.test(control.value) ? null : { regex: errorMessage };
    };
  }

  toggleVisibility(key: string): void {
    this.hide[key] = !this.hide[key];
  }

  getSelectedDBtype(_event: Event): void {
    this.updateDependentFields();
  }

  onFieldChange(event: Event, field: any, key: string): void {
    const value = (event.target as HTMLSelectElement).value;
    if (field === 'resource') {
      this.selectedResource[key] = this.resources.find(resource => resource.instanceType === value);
      // console.log('Selected resource for key', key, ':', this.selectedResource);
    }
  }
  uniqueNameValidator(existingNames: string[]): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const nameExists = existingNames.some(
        name => name.toLowerCase() === control.value.toLowerCase()
      );
      return nameExists ? { uniqueName: true } : null;
    };
  }

  get hourlyInstanceRate(): number {
    const resource = Object.values(this.selectedResource).find(res => res?.instanceHourRate);
    return resource ? Number(resource.instanceHourRate) : 0;
  }

  get monthlyInstanceRate(): number {
    return this.hourlyInstanceRate * 730;
  }

  getMonthlyRate(fieldKey: string): number {
    const rate = Number(this.selectedResource[fieldKey]?.instanceHourRate ?? 0);
    return rate * 730;
  }

  formatCurrency(value: any | undefined, fromCurrency?: string): string {
    if (value == null || isNaN(Number(value))) return '';
    const target = this.sharedService.getCurrency() || 'USD';
    const converted = this.sharedService.convertAmount(Number(value), fromCurrency, target);
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: target,
        minimumFractionDigits: 4,
      }).format(converted);
    } catch (e) {
      return String(converted);
    }
  }
  getInstanceTypes(options: string[]): any[] {
    const items = this.resources.filter(resource =>
      options.includes(resource.instanceType)
    );
    return items;
  }
}


