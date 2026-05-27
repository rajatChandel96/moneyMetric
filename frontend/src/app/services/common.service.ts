import { Injectable } from '@angular/core';
import { ActionSheetController, AlertController, LoadingController, ModalController, ToastController } from '@ionic/angular/standalone';
import { Preferences } from '@capacitor/preferences';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { HttpClient } from '@angular/common/http';
import { LocalNotifications } from '@capacitor/local-notifications';

@Injectable({
    providedIn: 'root'
})
export class CommonService {
    private loadingElement: HTMLIonLoadingElement | null = null;
    private isLoadingSubject = new BehaviorSubject<boolean>(false);
    private loadingMessageSubject = new BehaviorSubject<string>('Please wait...');


    isLoading$ = this.isLoadingSubject.asObservable();
    loadingMessage$ = this.loadingMessageSubject.asObservable();
    private apiUrl = environment.apiUrl;

    private selectedEmployeeData = new BehaviorSubject<any>(null);
    selectedEmployeeData$ = this.selectedEmployeeData.asObservable();

    private officeLocations = new BehaviorSubject<any>(null);
    officeLocations$ = this.officeLocations.asObservable();

    constructor(
        private toastController: ToastController,
        private alertController: AlertController,
        private loadingController: LoadingController,
        private http: HttpClient
    ) { }

    /**
     * Displays a toast notification.
     * @param message The message to display.
     * @param color The color of the toast (success, danger, warning, primary, etc.).
     * @param position The position of the toast (top, bottom, middle).
     * @param duration Duration in milliseconds.
     */
    async presentToast(message: string, color: string = 'dark', position: 'top' | 'bottom' | 'middle' = 'bottom', duration: number = 2000) {
        const toast = await this.toastController.create({
            message,
            duration,
            position,
            color
        });
        await toast.present();
    }

    /**
     * Displays an alert box.
     * @param header The header text.
     * @param message The message body.
     * @param buttons Optional buttons array.
     */
    async presentAlert(header: string, message: string, buttons: any[] = ['OK']) {
        const alert = await this.alertController.create({
            header,
            message,
            buttons
        });
        await alert.present();
    }

    /**
     * Schedules a local notification.
     * @param title Notification title.
     * @param body Notification body.
     * @param id Optional notification ID.
     */
    async scheduleNotification(title: string, body: string, id?: number) {
        try {
            const hasPermission = await LocalNotifications.checkPermissions();
            if (hasPermission.display !== 'granted') {
                await LocalNotifications.requestPermissions();
            }

            await LocalNotifications.schedule({
                notifications: [
                    {
                        title,
                        body,
                        id: id || Math.floor(Math.random() * 100000),
                        schedule: { at: new Date(Date.now() + 500) },
                        sound: 'default'
                    }
                ]
            });
        } catch (e) {
            console.error('Local notifications not supported or error:', e);
        }
    }

    /**
     * Shows a loading spinner.
     * @param message Optional message to display.
     */
    async showLoading(message: string = 'Please wait...') {
        this.loadingMessageSubject.next(message);
        this.isLoadingSubject.next(true);

        // Optional: Keep fallback to standard Ionic loader if needed, 
        // but here we prefer our custom one managed by the subject.
        /*
        this.loadingElement = await this.loadingController.create({
            message,
            spinner: 'crescent'
        });
        await this.loadingElement.present();
        */
    }

    /**
     * Hides the loading spinner.
     */
    async hideLoading() {
        this.isLoadingSubject.next(false);
        /*
        if (this.loadingElement) {
            await this.loadingElement.dismiss();
            this.loadingElement = null;
        }
        */
    }

    /**
     * Sets a value in Capacitor Preferences storage.
     * @param key The key to store.
     * @param value The value to store (will be stringified if it's an object).
     */
    async setStorage(key: string, value: any) {
        const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
        await Preferences.set({ key, value: stringValue });
    }

    /**
     * Gets a value from Capacitor Preferences storage.
     * @param key The key to retrieve.
     */
    async getStorage(key: string): Promise<any> {
        const { value } = await Preferences.get({ key });
        return value;
    }

    /**
     * Removes a value from Capacitor Preferences storage.
     * @param key The key to remove.
     */
    async removeStorage(key: string) {
        await Preferences.remove({ key });
    }

    /**
     * Clears all values from Capacitor Preferences storage.
     */
    async clearStorage() {
        await Preferences.clear();
    }

    getInitials(name: string) {
        return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    }

    /**
 * Fetches all office locations.
 * @returns An Observable with the list of office locations.
 */
    getOfficeLocations(): Observable<any> {
        const url = `${this.apiUrl}/tenant-branches`;
        return this.http.get(url);
    }

    setOfficeLocation(data: any) {
        this.officeLocations.next(data);
    }

    getOfficeLocation() {
        return this.officeLocations.value;
    }

    getOfficeLocationById(id: any) {
        if (!id || !this.officeLocations.value || !Array.isArray(this.officeLocations.value)) return '';
        const found = this.officeLocations.value.find((l: any) => String(l.id) === String(id));
        return found ? found.name : '';
    }

    setEmployeeData(data: any) {
        this.selectedEmployeeData.next(data);
    }

    getEmployeeData() {
        return this.selectedEmployeeData.value;
    }

    getNotifications(): Observable<any> {
        const url = `${this.apiUrl}/admin/notifications`;
        return this.http.get(url);
    }

    getStats(): Observable<any> {
        const url = `${this.apiUrl}/dashboard/stats`;
        return this.http.get(url);
    }

    getTodaysNews(): Observable<any> {
        const url = `${this.apiUrl}/news`;
        return this.http.get(url);
    }

    getAllUsers(): Observable<any> {
        const url = `${this.apiUrl}/users/all`;
        return this.http.get(url);
    }

    getConnectorAncestors(id: string | number): Observable<any> {
        const url = `${this.apiUrl}/connectors/${id}/ancestors`;
        return this.http.get(url);
    }
}
