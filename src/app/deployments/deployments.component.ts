import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { ReactiveFormsModule,FormBuilder, FormGroup, Validators } from '@angular/forms';


@Component({
  selector: 'app-deployments',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, RouterLink, RouterOutlet],
  templateUrl: './deployments.component.html',
  styleUrl: './deployments.component.scss'
})

export class DeploymentsComponent implements OnInit{
  
  deploymentForm: FormGroup;
  deployments: any[] = [];

  constructor(private fb: FormBuilder) {
    this.deploymentForm = this.fb.group({
      name: ['', Validators.required],
      status: ['', Validators.required],
      instanceCount: ['', [Validators.required, Validators.min(1)]],
      ingressUrl: ['', Validators.required],
      createdTime: ['', Validators.required]
    });
  }
  ngOnInit(): void {
    throw new Error('Method not implemented.');
  }

  addDeployment() {
    if (this.deploymentForm.valid) {
      this.deployments.push(this.deploymentForm.value);
      this.deploymentForm.reset();
      // ('#deploymentModal').modal('hide'); // Hide the modal after adding deployment
    }
  }
}
