import { Injectable } from '@angular/core';
import Casdoor from 'casdoor-js-sdk';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CasdoorService {
  private casdoor: Casdoor;

  constructor() {
    this.casdoor = new Casdoor({
      serverUrl: 'https://casdoor.dev.nimbuz.cloud',
      clientId: '86de869cdf28f17b0e71',
      appName: 'nimbuz-local',
      organizationName: 'built-in',
      redirectPath: '/'
    });

  }

  getLoginUrl(): string {
    return this.casdoor.getSigninUrl();
  }
  geAccesssToken() {
    return this.casdoor.signin('http://localhost:80/user-management/v1');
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
