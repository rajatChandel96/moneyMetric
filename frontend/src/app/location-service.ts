import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Geolocation, PermissionStatus } from '@capacitor/geolocation';

@Injectable({
  providedIn: 'root',
})
export class LocationService {
  constructor(private http: HttpClient) { }

  async checkAndRequestLocation(): Promise<boolean> {
    // Check permission
    const permission: PermissionStatus = await Geolocation.checkPermissions();

    if (permission.location === 'granted') {
      return true;
    }

    // Request permission
    const request = await Geolocation.requestPermissions();

    return request.location === 'granted';
  }

  async isLocationEnabled(): Promise<boolean> {
    try {
      await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  async getCurrentLocation() {
    const postn = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true
    });

    return postn;
  }

  async getAddress() {
    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true
    });

    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;

    return this.reverseGeocode(lat, lon);
  }

  async reverseGeocode(lat: number, lon: number) {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
    return this.http.get<any>(url).toPromise();
  }
}


