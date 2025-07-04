import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination';
import { HighlightPipe } from '../../pipes/highlight.pipe';

@Component({
  selector: 'app-log-viewer',
  standalone: true,
  imports: [NgxPaginationModule, CommonModule, FormsModule, HighlightPipe, ReactiveFormsModule],
  templateUrl: './log-viewer.component.html',
  styleUrl: './log-viewer.component.scss'
})
export class LogViewerComponent implements OnInit, AfterViewInit, OnChanges {
  @Input() logs: any[] = [];
  @Input() itemsPerPage = 5;
  @Input() pageSizes: number[] = [5, 10, 20];
  @Input() isLightMode = true;
  filteredLogs: any[] = [];

  currentPage = 1;
  @ViewChild('scrollContainer') scrollContainer!: ElementRef<HTMLDivElement>;
  filterForm!: FormGroup;
  constructor(private fb: FormBuilder) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['logs'] && changes['logs'].currentValue) {
      this.filteredLogs = this.logs;
      // this.scrollToBottom();
    }
  }

  ngOnInit(): void {
    this.filterForm = this.fb.group({
      searchText: ['']
    });
    this.filterForm.get('searchText')?.valueChanges.subscribe(search => {
      const keyword = (search || '').toLowerCase();
      this.filteredLogs = this.logs.filter(log =>
        log.message.toLowerCase().includes(keyword)
      );
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.scrollToBottom(), 0);
  }

  scrollToBottom(): void {
    const container = this.scrollContainer.nativeElement;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth'
    });
  }
}
