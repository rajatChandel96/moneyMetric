import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root'
})
export class ConnectorService {

    private apiUrl = environment.apiUrl;

    constructor(private http: HttpClient) { }

    /**
     * Fetches all connectors.
     * @returns An Observable with the list of connectors.
     */
    getConnectors(): Observable<any> {
        const url = `${this.apiUrl}/connectors`;
        return this.http.get(url);
    }

    createConnector(connectorData: any): Observable<any> {
        const url = `${this.apiUrl}/connectors`;
        return this.http.post(url, connectorData);
    }

    getConnectorById(id: string): Observable<any> {
        const url = `${this.apiUrl}/connectors/${id}`;
        return this.http.get(url);
    }

    updateConnector(id: string, connectorData: any): Observable<any> {
        const url = `${this.apiUrl}/connectors/${id}`;
        return this.http.post(url, connectorData);
    }

    updateConnectorReferal(id: string, userId: any): Observable<any> {
        const url = `${this.apiUrl}/connectors/${id}/transfer`;
        return this.http.post(url, userId);
    }

}
