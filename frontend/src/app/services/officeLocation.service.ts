import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface AttendancePayload {
    latitude: number | string;
    longitude: number | string;
    attendanceDate: string | null; // ISO string format typically, e.g., 'YYYY-MM-DD'
}

export interface LeavePayload {
    startDate: string | null;
    endDate: string | null;
    leaveType: string;
    reason: string;
}

@Injectable({
    providedIn: 'root'
})
export class OfficeLocationService {

    private apiUrl = environment.apiUrl;

    constructor(private http: HttpClient) { }

    getOfficeLocation(): Observable<any> {
        const url = `${this.apiUrl}/tenant-branches`;
        return this.http.get(url);
    }

    addOfficeLocation(payload: any): Observable<any> {
        const url = `${this.apiUrl}/tenant-branches`;
        return this.http.post(url, payload);
    }

    updateOfficeLocation(id: string, payload: any): Observable<any> {
        const url = `${this.apiUrl}/tenant-branches/${id}`;
        return this.http.post(url, payload);
    }

    deleteOfficeLocation(id: string, transferToId?: string): Observable<any> {
        const url = `${this.apiUrl}/tenant-branches/${id}/delete`;
        const payload = { transferToId: transferToId || null };
        return this.http.post(url, payload);
    }

    activateOfficeLocation(id: string): Observable<any> {
        const url = `${this.apiUrl}/tenant-branches/${id}/activate`;
        return this.http.post(url, {});
    }
}

