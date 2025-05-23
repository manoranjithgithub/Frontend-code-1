import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-url-cell-renderer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './url-cell-renderer.component.html',
  styleUrl: './url-cell-renderer.component.scss'
})
export class UrlCellRendererComponent {
  public publicUrl!: string;
  public privateUrl?: string;

  agInit(params: any): void {
    const data = params.data;
    this.publicUrl = data?.is_custom_dns
      ? data?.custom_domain
      : data?.custom_domain || data?.app_ingress_domain || null;
    this.privateUrl = data?.name || null;
  }

  refresh(): boolean {
    return false;
  }
}
