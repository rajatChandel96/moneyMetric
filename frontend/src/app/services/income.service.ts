import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class IncomeService {

  private apiUrl = `${environment.apiUrl}/income`;

  constructor(private http: HttpClient) { }

  createIncome(incomeData: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, incomeData);
  }

  updateIncome(id: number, incomeData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}`, incomeData);
  }

  getAllIncome(startDate: string, endDate: string, userId?: string): Observable<any> {
    let url = `${this.apiUrl}?startDate=${startDate}&endDate=${endDate}`;
    if (userId) {
      url += `&userId=${userId}`;
    }
    return this.http.get<any>(url);
  }

  getIncomeById(id: string | number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  deleteIncome(id: string | number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/delete`, {});
  }
}
