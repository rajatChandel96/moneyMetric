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
export class AttendanceService {

  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  /**
   * Hits the check-in API with location and date.
   */
  checkIn(payload: AttendancePayload): Observable<any> {
    const url = `${this.apiUrl}/attendance/check-in`;
    return this.http.post(url, payload);
  }

  /**
   * Hits the check-out API with location and date.
   */
  checkOut(payload: AttendancePayload): Observable<any> {
    const url = `${this.apiUrl}/attendance/check-out`;
    return this.http.post(url, payload);
  }

  /**
   * Hits the mark-leave API with date and leave type.
   */
  markLeave(payload: LeavePayload): Observable<any> {
    const url = `${this.apiUrl}/leaves/apply`;
    return this.http.post(url, payload);
  }

  getLeaveHistory(): Observable<any> {
    const url = `${this.apiUrl}/leaves/my-history`;
    return this.http.get(url);
  }

  getEmployeeMonthlyAttendance(month: string, year: string): Observable<any> {
    const url = `${this.apiUrl}/attendance/admin/monthly-overview`;
    return this.http.post(url, { month, year });
  }

  /**
   * Fetches daily attendance data.
   * Expected response includes check-in time, check-out time, 
   * leave status (if marked), date, and total working hours.
   * @param date Date in 'YYYY-MM-DD' format
   */
  getDailyAttendance(startDate: string, endDate: string | null = null, userId: string): Observable<any> {
    const url = `${this.apiUrl}/attendance/my-history`;
    return this.http.post(url, { startDate, endDate, userId });
  }

  getAllLeave(payload: any): Observable<any> {
    const url = `${this.apiUrl}/leaves/admin/list`;
    return this.http.post(url, payload);
  }

  approveLeave(id: any): Observable<any> {
    const url = `${this.apiUrl}/leaves/${id}/approve`;
    return this.http.post(url, {});
  }

  rejectLeave(id: any): Observable<any> {
    const url = `${this.apiUrl}/leaves/${id}/reject`;
    return this.http.post(url, {});
  }

  changeStatus(id: string, targetDate: string, status: String): Observable<any> {
    const payload = {
      userId: id,
      targetDate: targetDate,
      status: status
    }
    const url = `${this.apiUrl}/attendance/admin/mark`;
    return this.http.post(url, payload);
  }
}

