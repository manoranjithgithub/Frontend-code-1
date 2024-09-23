import { Component, OnInit } from '@angular/core';
import {Router} from '@angular/router';
import { CardBodyComponent,CardComponent,CardGroupComponent,NavComponent, NavItemComponent, NavLinkDirective, TabContentRefDirective, TabContentComponent, RoundedDirective, TabPaneComponent,
  FormControlDirective,  FormCheckInputDirective,
  FormCheckLabelDirective, FormDirective, FormCheckComponent
 } from '@coreui/angular';
import { MatSliderModule } from '@angular/material/slider';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CardGroupComponent, CardComponent, CardBodyComponent, NavComponent, NavItemComponent, NavLinkDirective,
    TabContentRefDirective, TabContentComponent, TabPaneComponent,MatSliderModule,FormControlDirective,
    FormCheckInputDirective,FormCheckLabelDirective, FormDirective, FormCheckComponent,ReactiveFormsModule,
    ],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss'
})
export class SettingsComponent implements OnInit {

  settingsForm !:FormGroup ;
  
  minValue: number = 0;
  maxValue: number = 100;
  options: string[] = ['Option 1', 'Option 2', 'Option 3'];

  constructor(private fb: FormBuilder){
    this.initializeForm();
  }

  ngOnInit(): void {
    this.updateSliderLimits();
  }

  updateSliderLimits() {
    const min = this.settingsForm.get('min')?.value;
    const max = this.settingsForm.get('max')?.value;
    this.minValue = Math.min(min, max);
    this.maxValue = Math.max(min, max);
  }

  goBack():void{
    window.history.back();
  }

  initializeForm():void{
    this.settingsForm = this.fb.group({
      //name:['',[Validators.required]],
       min: [this.minValue],
      max: [this.maxValue],
      option: ['']
      }
    );
  }
}
