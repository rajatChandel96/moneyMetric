import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root'
})
export class LoginService {

    // Replace this with your actual API base URL, e.g., from environment.ts
    private apiUrl = environment.apiUrl;

    constructor(private http: HttpClient) { }

    /**
     * Sends an OTP to the given mobile number.
     * @param mobile The mobile number to send the OTP to.
     * @returns An Observable with the API response.
     */
    sendOtp(mobile: string): Observable<any> {
        const payload = {
            mobile: mobile
        };

        const url = this.apiUrl ? `${this.apiUrl}/auth/send-otp` : '/auth/send-otp';
        return this.http.post(url, payload);
    }

    /**
     * Verifies the OTP and logs the user in.
     * @param mobile The mobile number of the user.
     * @param otp The 6-digit OTP code.
     * @returns An Observable with the API response.
     */
    loginOtp(mobile: string, otp: string): Observable<any> {
        const payload = {
            mobile: mobile,
            otp: otp.toString()
        };

        const url = this.apiUrl ? `${this.apiUrl}/auth/login-otp` : '/auth/login-otp';
        return this.http.post(url, payload);
    }
}
