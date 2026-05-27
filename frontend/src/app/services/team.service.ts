import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root'
})
export class TeamService {

    private apiUrl = environment.apiUrl;

    constructor(private http: HttpClient) { }

    /**
     * Fetches all team members.
     * @returns An Observable with the list of team members.
     */
    getTeamMembers(): Observable<any> {
        const url = `${this.apiUrl}/users`;
        return this.http.get(url);
    }

    /**
     * Fetches a single team member by ID.
     * @param id The ID of the team member.
     * @returns An Observable with the team member details.
     */
    getTeamMemberById(id: string): Observable<any> {
        const url = `${this.apiUrl}/users/${id}`;
        return this.http.get(url);
    }

    /**
     * Creates a new team member.
     * @param teamMemberData The team member details.
     * @returns An Observable with the API response.
     */
    createTeamMember(teamMemberData: any): Observable<any> {
        const url = `${this.apiUrl}/users`;
        return this.http.post(url, teamMemberData);
    }

    /**
     * Updates an existing team member's details.
     * @param id The ID of the team member to update.
     * @param updateData The updated team member details.
     * @returns An Observable with the API response.
     */
    updateTeamMember(id: string, updateData: any): Observable<any> {
        const url = `${this.apiUrl}/users/${id}`;
        return this.http.post(url, updateData);
    }

    /**
     * Deactivates a team member.
     * @param id The ID of the team member to deactivate.
     * @param transferToUserId The ID of the user to whom leads should be transferred.
     * @returns An Observable with the API response.
     */
    deactivateTeamMember(id: string, transferToUserId: string): Observable<any> {
        const url = `${this.apiUrl}/users/${id}/deactivate`;
        const payload = { transferToUserId: transferToUserId || null };
        return this.http.post(url, payload);
    }

    /**
     * Activates a team member.
     * @param id The ID of the team member to activate.
     * @returns An Observable with the API response.
     */
    activateTeamMember(id: string): Observable<any> {
        const url = `${this.apiUrl}/users/${id}/activate`;
        return this.http.post(url, {});
    }
}
