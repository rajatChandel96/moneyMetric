import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ExpenseService {

  private apiUrl = `${environment.apiUrl}/expenses`;

  constructor(private http: HttpClient) { }

  createExpense(expenseData: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, expenseData);
  }

  updateExpense(id: number, expenseData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/update`, expenseData);
  }

  getAllExpenses(startDate: string, endDate: string, userId: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/list`, { startDate, endDate, userId });
  }

  getExpensesById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  deleteExpense(id: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/delete`, {});
  }

  approveExpense(id: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/approve`, {});
  }

  rejectExpense(id: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/reject`, {});
  }
}
