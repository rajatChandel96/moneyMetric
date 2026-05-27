import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar,
  IonButtons, IonBackButton, IonIcon, IonRow, IonCol, IonList, IonItem, IonNote, IonLabel, IonBadge, IonButton,
  AlertController,
  ToastController,
  ActionSheetController
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { LocationService } from '../location-service';
import { AttendanceService } from '../services/attendance.service';
import { addIcons } from 'ionicons';
import { fingerPrintOutline, locationSharp, enterOutline, timerOutline, calendarClearOutline, locateOutline, businessOutline, refreshOutline, medkitOutline, cafeOutline, closeOutline, calendarOutline, chevronForwardOutline, checkmarkCircleOutline, logOutOutline, wifiOutline } from 'ionicons/icons';
import { CommonService } from '../services/common.service';
import { OfficeLocationService } from '../services/officeLocation.service';

@Component({
  selector: 'app-mark-attendence',
  templateUrl: './mark-attendence.component.html',
  styleUrls: ['./mark-attendence.component.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule,
    IonButtons, IonBackButton, IonIcon, IonRow, IonCol, IonList, IonItem, IonNote, IonLabel, IonBadge, IonButton
  ]
})
export class MarkAttendenceComponent {
  currentTime!: Date;
  officeLocations: any[] = [];
  ALLOWED_DISTANCE = 100;
  markedIn = false;
  currentAddress: any = '';

  markedInTime: string | null = null;
  markedOutTime: string | null = null;
  workingHours: string = '0h 00m';
  isAttendanceComplete: boolean = false;
  isOutsideOffice: boolean = false;
  isCheckingLocation: boolean = true;
  isOnLeave: boolean = false;
  leaveType: string = '';
  leaveStatus: string = '';

  // Timer reference
  intervalId: any;
  startTime: number = 0;
  userId: string = '';
  employeeId: any;
  employeeName: any;
  branchId: any;

  constructor(private router: Router, private locationService: LocationService,
    private alertCtrl: AlertController,
    private common: CommonService,
    private toastCtrl: ToastController,
    private actionSheetCtrl: ActionSheetController,
    private officeLocationService: OfficeLocationService,
    private attendanceService: AttendanceService) {
    addIcons({ fingerPrintOutline, locationSharp, wifiOutline, enterOutline, timerOutline, calendarClearOutline, locateOutline, businessOutline, refreshOutline, medkitOutline, cafeOutline, closeOutline, calendarOutline, chevronForwardOutline, checkmarkCircleOutline, logOutOutline });
  }

  async ionViewWillEnter() {
    this.currentTime = new Date();
    setInterval(() => {
      this.currentTime = new Date();
    }, 1000);
    const id = await this.common.getStorage('userId');
    if (id) this.userId = id;
    const employeeId = await this.common.getStorage('employeeId');
    if (employeeId) this.employeeId = employeeId;
    const employeeName = await this.common.getStorage('userName');
    if (employeeName) this.employeeName = employeeName;
    const branchId = await this.common.getStorage('branchId');
    if (branchId) this.branchId = branchId;
    this.loadDailyAttendance();
    this.fetchOfficeLocations();
  }

  fetchOfficeLocations() {
    this.officeLocationService.getOfficeLocation().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.officeLocations = res.data;
          this.common.setOfficeLocation(res.data);
        }
      }
    });
  }

  loadDailyAttendance() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const startDate = `${year}-${month}-${day}`;

    this.attendanceService.getDailyAttendance(startDate, null, this.userId).subscribe({
      next: (res) => {
        if (res && res.success && res.data) {
          // APIs yielding history typically return an array
          const rawData = Array.isArray(res.data) ? res.data[0] : res.data;
          if (!rawData) {
            this.loadLocation();
            return;
          }
          const data = rawData;
          const status = (data.leaveStatus || 'PENDING').toUpperCase();
          if ((data.leaveType || data.attendanceType === 'Leave') && (status === 'APPROVED' || status === 'PENDING')) {
            this.isOnLeave = true;
            this.leaveType = data.leaveType || data.attendanceType;
            this.leaveStatus = status;
          } else {
            if (data.checkInTime) {
              // Safely parse ISO string from backend
              const inDate = new Date(data.checkInTime);
              this.markedInTime = inDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

              if (data.checkOutTime) {
                const outDate = new Date(data.checkOutTime);
                this.markedOutTime = outDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
              }

              this.markedIn = !data.checkOutTime;

              if (this.markedIn) {
                // If they are currently active, recalculate working timer from backend punch-in time
                this.startTime = new Date(data.checkInTime).getTime();
                this.startTimer();
              }
            }
            if (data.workingHours) {
              this.workingHours = data.workingHours;
            }
            if (this.markedInTime && this.markedOutTime && this.workingHours) {
              this.isAttendanceComplete = true;
            }
            else {
              this.loadLocation();
            }
          }
        }
      },
      error: (err) => {
        console.error('Failed to fetch daily attendance', err);
      }
    });
  }

  async loadLocation() {
    this.isCheckingLocation = true;
    try {
      const permissionGranted = await this.locationService.checkAndRequestLocation();
      if (!permissionGranted) {
        this.showAlert(
          'Location Required',
          'Please allow location permission to mark attendance.'
        );
        this.common.hideLoading();
        return;
      }
      const isEnabled = await this.locationService.isLocationEnabled();
      if (!isEnabled) {
        this.isOutsideOffice = true;
        this.isCheckingLocation = false;
        this.showAlert(
          'Turn On Location',
          'Please enable GPS/location services to mark attendance.'
        );
        return;
      }

      const position = await this.locationService.getCurrentLocation();
      let currLng = position.coords.longitude;
      let currLat = position.coords.latitude;

      let isInsideAny = false;
      for (const loc of this.officeLocations) {
        if (String(loc.id) === String(this.branchId)) {
          const distance = this.getDistance(loc.latitude, loc.longitude, currLat, currLng);
          if (distance <= this.ALLOWED_DISTANCE) {
            isInsideAny = true;
            break;
          }
        }
      }

      this.isOutsideOffice = !isInsideAny;

      const res = await this.locationService.getAddress();
      this.currentAddress = res.display_name;
    }
    catch (e) {
      this.isOutsideOffice = true;
    } finally {
      this.isCheckingLocation = false;
    }
  }

  back() {
    this.router.navigate(['/profile']);
  }

  async markAttendance() {
    this.common.showLoading();
    const permissionGranted = await this.locationService.checkAndRequestLocation();
    if (!permissionGranted) {
      this.showAlert(
        'Location Required',
        'Please allow location permission to mark attendance.'
      );
      this.common.hideLoading();
      return;
    }

    const isEnabled = await this.locationService.isLocationEnabled();
    if (!isEnabled) {
      this.showAlert(
        'Turn On Location',
        'Please enable GPS/location services to mark attendance.'
      );
      this.common.hideLoading();
      return;
    }

    const position = await this.locationService.getCurrentLocation();
    let currLng = position.coords.longitude;
    let currLat = position.coords.latitude;

    let isInsideAny = false;
    for (const loc of this.officeLocations) {
      if (String(loc.id) === String(this.branchId)) {
        const d = this.getDistance(loc.latitude, loc.longitude, currLat, currLng);
        if (d <= this.ALLOWED_DISTANCE) {
          isInsideAny = true;
          break;
        }
      }
    }

    if (isInsideAny) {

      const locationPayload = {
        latitude: currLat,
        longitude: currLng,
        attendanceDate: null,
        branchId: this.branchId
      };

      if (!this.markedIn) {
        // Punch In API Hit
        this.attendanceService.checkIn(locationPayload).subscribe({
          next: (res) => {
            if (res.data && res.data.checkInTime) {
              const inDate = new Date(res.data.checkInTime);
              this.markedInTime = inDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
              this.startTime = inDate.getTime();
            } else {
              this.markedInTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
              this.startTime = Date.now();
            }
            this.markedIn = true;
            this.startTimer();
            this.showToast('✅ Punched In Successfully');
            this.common.hideLoading();
          },
          error: (err) => {
            this.showToast('❌ Failed to Punch In');
            console.error(err);
            this.common.hideLoading();
          }
        });
      } else {
        // Punch Out API Hit
        this.attendanceService.checkOut(locationPayload).subscribe({
          next: (res) => {
            this.markedIn = false;
            clearInterval(this.intervalId);
            if (res.data && res.data.checkOutTime) {
              const outDate = new Date(res.data.checkOutTime);
              this.markedOutTime = outDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            } else {
              this.markedOutTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            }
            if (res.data && res.data.workingHours) {
              this.workingHours = res.data.workingHours;
            }
            if (this.markedInTime && this.markedOutTime && this.workingHours) {
              this.isAttendanceComplete = true;
            }
            this.showToast('✅ Punched Out Successfully');
            this.common.hideLoading();
          },
          error: (err) => {
            this.showToast('❌ Failed to Punch Out');
            console.error(err);
            this.common.hideLoading();
          }
        });
      }
    } else {
      this.showAlert(
        'Not in Office',
        '❌ You are outside office location'
      );
      this.common.hideLoading();
    }
  }

  viewHistory() {
    this.common.setEmployeeData({
      id: this.userId,
      employeeId: this.employeeId,
      name: this.employeeName
    });
    this.router.navigate(['/attendance-history']);
  }

  openLeaveOptions() {
    this.router.navigate(['/apply-leave']);
  }

  updateWorkingHours() {
    const elapsed = Date.now() - this.startTime;
    const hours = Math.floor(elapsed / (1000 * 60 * 60));
    const minutes = Math.floor((elapsed % (1000 * 60 * 60)) / (1000 * 60));
    this.workingHours = `${hours}h ${minutes.toString().padStart(2, '0')}m`;
  }

  startTimer() {
    this.updateWorkingHours(); // Update immediately
    this.intervalId = setInterval(() => {
      this.updateWorkingHours();
    }, 60000); // Update every minute
  }

  getDistance(lat1: any, lon1: any, lat2: any, lon2: any) {
    const R = 6371e3; // meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) *
      Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  async showAlert(header: string, message: string) {
    const alert = await this.alertCtrl.create({
      header,
      message,
      buttons: ['OK']
    });
    await alert.present();
  }

  async showToast(message: string) {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2000,
      position: 'bottom'
    });
    await toast.present();
  }
}
