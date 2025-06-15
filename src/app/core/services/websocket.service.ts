import { Injectable } from '@angular/core';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { Observable, Subject, timer } from 'rxjs';
import { catchError, retryWhen, delayWhen, tap, share } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class WebsocketService {
  private socket$!: WebSocketSubject<any>;
  private messagesSubject$ = new Subject<any>();
  private isConnected = false;

  constructor() {
    this.connect();
  }

  private connect() {
    if (this.isConnected) return;

    this.socket$ = webSocket({
      url: environment.wss,
      deserializer: (msg) => {
        try {
          return JSON.parse(msg.data);
        } catch (e) {
          console.warn('Received non-JSON message:', msg.data);
          return msg.data;
        }
      },
      openObserver: {
        next: () => {
          console.log('WebSocket connection opened');
          this.isConnected = true;
        },
      },
      closeObserver: {
        next: (event: CloseEvent) => {
          console.warn(`WebSocket closed. Code: ${event.code}, Reason: ${event.reason}`);
          this.isConnected = false;
        },
      },
    });

    this.socket$.pipe(
      tap((msg) => console.log('Received:', msg)),
      catchError((err, caught) => {
        console.error('WebSocket error:', err);
        this.isConnected = false;
        throw err;
      })
    ).subscribe(this.messagesSubject$);
  }

  sendMessage(message: any) {
    const userId = localStorage.getItem('userId');
    const payload = { userId, ...message };
    if (this.socket$) {
      this.socket$.next({ test: true });
    } else {
      console.warn('WebSocket not connected. Message not sent.');
    }
  }

  getMessages(): Observable<any> {
    return this.messagesSubject$.asObservable();
  }

  closeConnection() {
    if (this.socket$ && !this.socket$.closed) {
      this.socket$.complete();
    }
    this.isConnected = false;
  }
}
