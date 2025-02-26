import { Injectable } from '@angular/core';
import Casdoor from 'casdoor-js-sdk';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CasdoorService {
  private casdoor: Casdoor;
  private config = environment.casdoorConfig;

  constructor() {
    this.casdoor = new Casdoor(this.config);

  }

  getLoginUrl(): string {
    return this.casdoor.getSigninUrl();
  }
  geAccesssToken() {
    return this.casdoor.signin('https://api.dev.nimbuz.cloud/user-management/v1/users');
  }

  async handleCallback(code: string) {
    const tokenResponse = await this.casdoor.refreshAccessToken(code);
    const token = tokenResponse.access_token
    localStorage.setItem('casdoor_token', token);
  }
  async getUserInfo() {
    const token = localStorage.getItem('casdoor_token');
    if (!token) return null;
    return this.casdoor.getUserInfo(token);
  }

  logout() {
    localStorage.removeItem('casdoor_token');
  }
}
