import { Injectable } from '@angular/core';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class WebsocketService {
    private socket$: WebSocketSubject<any>;

    constructor() {
        this.socket$ = webSocket({
            url: environment.wss,
            deserializer: (msg) => {
                try {
                    return JSON.parse(msg.data);
                } catch (e) {
                    console.warn("Received non-JSON message:", msg.data);
                    return msg.data; 
                }
            }
        });
    }

    sendMessage(message: any) {
        const userId = localStorage.getItem('userId');
        const payload = { userId, ...message };
        this.socket$.next(payload);
    }

    getMessages(): Observable<any> {
        return this.socket$.asObservable().pipe(
            tap(msg => console.log("Received:", msg))
        );
    }


    closeConnection() {
        this.socket$.complete();
    }
}
