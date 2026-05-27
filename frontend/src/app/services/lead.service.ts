import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { CommonService } from './common.service';

@Injectable({
  providedIn: 'root'
})
export class LeadService {
  private apiUrl = `${environment.apiUrl}/leads`;

  constructor(private http: HttpClient, private common: CommonService) { }

  /**
   * Creates a new lead.
   * @param leadData The lead data to create.
   * @returns An Observable with the response.
   */
  createLead(leadData: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, leadData);
  }

  /**
   * Updates an existing lead.
   * @param id The ID of the lead to update.
   * @param leadData The updated lead data.
   * @returns An Observable with the response.
   */
  updateLead(id: string, leadData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/update`, leadData);
  }

  /**
   * Fetches all leads.
   * @returns An Observable with the list of leads.
   */
  getLeads(userId?: string): Observable<any> {
    let url = this.apiUrl;
    if (userId) {
      url += `?userId=${userId}`;
    }
    return this.http.get<any>(url);
  }

  /**
   * Fetches a single lead by ID.
   * @param id The ID of the lead to fetch.
   * @returns An Observable with the lead data.
   */
  getLeadById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  /**
   * Deletes a lead.
   * @param id The ID of the lead to delete.
   * @returns An Observable with the response.
   */
  deleteLead(id: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/delete`, {});
  }

  /**
   * Updates the status of a lead.
   * @param id The ID of the lead.
   * @param statusData Data containing the new status and optional remarks.
   */
  updateLeadStatus(id: string, statusData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/status?status=${statusData.status}&remarks=${statusData.remarks}`, {});
  }

  /**
   * Assigns a lead to an employee.
   * @param id The ID of the lead.
   * @param assignData Data containing the employeeId.
   */
  assignLead(id: string, assignData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/assign`, assignData);
  }

  /**
   * Fetches the assignment history of a lead.
   * @param id The ID of the lead.
   */
  getLeadAssignHistory(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}/assign-history`);
  }

  /**
   * Adds a new charge to a lead.
   * @param id The ID of the lead.
   * @param chargeData The charge details.
   */
  addLeadCharge(id: string, chargeData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/charges`, chargeData);
  }

  /**
   * Updates an existing charge for a lead.
   * @param id The ID of the lead.
   * @param chargeId The ID of the charge to update.
   * @param chargeData The updated charge details.
   */
  updateLeadCharge(id: string, chargeId: string, chargeData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/charges/${chargeId}/update`, chargeData);
  }

  /**
   * Deletes a charge/expense/commission/referral for a lead.
   * @param id The ID of the lead.
   * @param chargeId The ID of the charge to delete.
   */
  deleteLeadCharge(id: string, chargeId: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/charges/${chargeId}/delete`, {});
  }
}
