import { Component } from '@angular/core';
import{ RouterLink, RouterOutlet } from '@angular/router'

@Component({
  selector: 'app-environment',
  standalone: true,
  imports: [ RouterLink, RouterOutlet ],
  templateUrl: './environment.component.html',
  styleUrl: './environment.component.scss'
})

export class EnvironmentComponent {

}
