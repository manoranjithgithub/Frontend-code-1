import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { SHARED_IMPORTS } from '../../../shared/shared-imports';

@Component({
  selector: 'app-tool-how-to-use',
  standalone: true,
  imports: [SHARED_IMPORTS],
  templateUrl: './tool-how-to-use.component.html',
  styleUrls: ['./tool-how-to-use.component.scss']
})
export class ToolHowToUseComponent implements OnChanges {
  @Input() toolDetails: any;

  howToUseObj: any = null;
  supportedLanguages: string[] = [];
  selectedSdkTab = '';

  constructor(private toastr: ToastrService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['toolDetails']) {
      this.parseHowToUse();
    }
  }

  get integrationTitle(): string {
    return this.howToUseObj?.title || '';
  }

  get integrationSubtitle(): string {
    return this.howToUseObj?.description || '';
  }

  get currentSnippet(): string {
    if (this.howToUseObj?.languages?.[this.selectedSdkTab]) {
      return this.howToUseObj.languages[this.selectedSdkTab].code || '';
    }
    return '';
  }

  setSdkTab(tab: string): void {
    this.selectedSdkTab = tab;
  }

  copyCurrentSnippet(): void {
    const code = this.currentSnippet;
    if (!code) return;
    navigator.clipboard.writeText(code);
    this.toastr.success('Code copied to clipboard');
  }

  private parseHowToUse(): void {
    const rawHowTo = this.toolDetails?.data?.howToUse;
    if (!rawHowTo) {
      this.resetHowTo();
      return;
    }

    try {
      this.howToUseObj = typeof rawHowTo === 'string' ? JSON.parse(rawHowTo) : rawHowTo;
      if (this.howToUseObj?.languages && typeof this.howToUseObj.languages === 'object') {
        this.supportedLanguages = Object.keys(this.howToUseObj.languages);
        this.selectedSdkTab = this.supportedLanguages.length > 0 ? this.supportedLanguages[0] : '';
        return;
      }
    } catch (e) {
      console.error('Error parsing howToUse JSON', e);
    }

    this.resetHowTo();
  }

  private resetHowTo(): void {
    this.howToUseObj = null;
    this.supportedLanguages = [];
    this.selectedSdkTab = '';
  }
}
