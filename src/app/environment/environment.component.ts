import { Component, OnInit } from '@angular/core';
import{ RouterLink, RouterOutlet } from '@angular/router'
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-environment',
  standalone: true,
  imports: [ RouterLink, RouterOutlet, ReactiveFormsModule ],
  templateUrl: './environment.component.html',
  styleUrl: './environment.component.scss'
})

export class EnvironmentComponent implements OnInit {

  environmentForm !:FormGroup;
  constructor(
    private fb:FormBuilder,
  ){}

  ngOnInit(): void {
    this.environmentForm = this.fb.group({
      environmentName :['']
    })
  }

  createEnvironment(){
    console.log("environment created");
  }

}
