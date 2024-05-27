import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-deployments',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterOutlet],
  templateUrl: './deployments.component.html',
  styleUrl: './deployments.component.scss'
})
export class DeploymentsComponent implements OnInit{
  
  constructor(){}

  ngOnInit(): void {
    throw new Error('Method not implemented.');
  }

}
