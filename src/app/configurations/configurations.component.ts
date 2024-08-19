import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { ListItem } from '../shared/modal/list-item.model';
import { Store, select } from '@ngrx/store';
import { selectSelectedValue } from '../shared/store/dropdown.selectors';

@Component({
  selector: 'app-configurations',
  standalone: true,
  imports: [],
  templateUrl: './configurations.component.html',
  styleUrl: './configurations.component.scss'
})
export class ConfigurationsComponent implements OnInit{

  selectedValue$: Observable<ListItem | null>;

 constructor(private store: Store){
  this.selectedValue$ = this.store.pipe(select(selectSelectedValue));
 }

 ngOnInit(): void {
  this.selectedValue$.subscribe(value => {
    if (value) {
    }
  });
 }
}
