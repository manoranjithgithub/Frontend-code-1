import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-endpoints',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterOutlet],
  templateUrl: './endpoints.component.html',
  styleUrl: './endpoints.component.scss'
})
export class EndpointsComponent implements OnInit {
  constructor(){}
  ngOnInit(): void {
    throw new Error('Method not implemented.');
  }
}

