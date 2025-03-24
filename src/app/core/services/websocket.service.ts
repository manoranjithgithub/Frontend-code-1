import { Injectable } from '@angular/core';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class WebsocketService {
    private socket$: WebSocketSubject<any>;

    constructor() {
        this.socket$ = webSocket(environment.wss);
    }

    sendMessage(message: any) {
        this.socket$.next(message);
    }

    getMessages(): Observable<any> {
        return this.socket$.asObservable();
    }

    closeConnection() {
        this.socket$.complete();
    }
}
