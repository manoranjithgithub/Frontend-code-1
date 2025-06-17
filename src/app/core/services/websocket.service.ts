import { Injectable } from '@angular/core';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { Observable, Subject, timer, EMPTY } from 'rxjs';
import {
  catchError,
  retryWhen,
  delayWhen,
  tap,
  share,
} from 'rxjs/operators';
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

  private connect(): void {
    if (this.isConnected || (this.socket$ && !this.socket$.closed)) {
      return;
    }

    this.socket$ = webSocket({
      url: environment.wss,
      deserializer: (msg) => {
        try {
          return JSON.parse(msg.data);
        } catch (e) {
          console.warn('Non-JSON message received:', msg.data);
          return msg.data;
        }
      },
      openObserver: {
        next: () => {
          console.log(' WebSocket connected');
          this.isConnected = true;
        },
      },
      closeObserver: {
        next: (event: CloseEvent) => {
          console.warn(`WebSocket closed: [${event.code}] ${event.reason}`);
          this.isConnected = false;
        },
      },
    });

    this.socket$
      .pipe(
        tap((msg) => console.log('Incoming message:', msg)),
        retryWhen((errors) =>
          errors.pipe(
            tap((err) => {
              console.warn('Reconnecting WebSocket...', err);
              this.isConnected = false;
            }),
            delayWhen(() => timer(5000))
          )
        ),
        catchError((err) => {
          console.error('WebSocket fatal error:', err);
          this.isConnected = false;
          return EMPTY;
        }),
        share()
      )
      .subscribe({
        next: (msg) => this.messagesSubject$.next(msg),
        error: (err) => console.error('Stream error:', err),
      });
  }

  public sendMessage(message: any): void {
    const userId = localStorage.getItem('userId');
    const payload = { userId, ...message };

    if (this.socket$ && !this.socket$.closed) {
      this.socket$.next(payload);
    } else {
      console.warn('WebSocket not connected. Reconnecting...');
      this.connect();
      setTimeout(() => {
        if (this.socket$ && !this.socket$.closed) {
          this.socket$.next(payload);
        }
      }, 1000);
    }
  }

  public getMessages(): Observable<any> {
    return this.messagesSubject$.asObservable();
  }

  public closeConnection(): void {
    if (this.socket$ && !this.socket$.closed) {
      this.socket$.complete();
    }
    this.isConnected = false;
  }

  public reconnect(): void {
    this.closeConnection();
    this.connect();
  }
}
