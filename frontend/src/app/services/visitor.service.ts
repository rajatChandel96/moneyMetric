import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root'
})
export class VisitorService {

    private apiUrl = environment.apiUrl;

    constructor(private http: HttpClient) { }

    /**
     * Checks in a new visitor.
     * @param visitorData The visitor details.
     * @returns An Observable with the API response.
     */
    checkInVisitor(visitorData: any): Observable<any> {
        const url = `${this.apiUrl}/visitors`;
        return this.http.post(url, visitorData);
    }

    /**
     * Fetches visitors for a specific date.
     * @param date Date in YYYY-MM-DD format.
     * @returns An Observable with the list of visitors.
     */
    getVisitorsByDate(date: string): Observable<any> {
        const url = `${this.apiUrl}/visitors/getVisitorsByDate`;
        const payload = { startDate: date };
        return this.http.post(url, payload);
    }

    /**
     * Checks out a visitor.
     * @param visitorId The ID of the visitor to check out.
     * @returns An Observable with the API response.
     */
    checkOutVisitor(visitorId: string): Observable<any> {
        const url = `${this.apiUrl}/visitors/${visitorId}/check-out`;
        return this.http.post(url, {});
    }

    /**
     * Updates a visitor's details.
     * @param visitorData The updated visitor details.
     * @returns An Observable with the API response.
     */
    updateVisitor(visitorData: any): Observable<any> {
        const url = `${this.apiUrl}/visitors/update/${visitorData.id}`;
        return this.http.post(url, visitorData);
    }
}
