import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
  IonButton, IonIcon, IonSelect, IonSelectOption,
  IonDatetime, IonDatetimeButton, IonModal, IonTextarea, ToastController
} from '@ionic/angular/standalone';
import { AttendanceService } from '../services/attendance.service';
import { CommonService } from '../services/common.service';

@Component({
  selector: 'app-apply-leave',
  templateUrl: './apply-leave.page.html',
  styleUrls: ['./apply-leave.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule,
    IonButtons, IonBackButton, IonButton, IonIcon,
    IonSelect, IonSelectOption, IonDatetime, IonDatetimeButton, IonModal, IonTextarea
  ]
})
export class ApplyLeavePage implements OnInit {
  leaveData = {
    startDate: '',
    endDate: '',
    leaveType: '',
    reason: ''
  };

  minDate: string = '';
  hasAttemptedSubmit: boolean = false;

  // Array to hold applied leaves from API
  appliedLeaves: any[] = [];

  constructor(
    private attendanceService: AttendanceService,
    private common: CommonService,
    private toastCtrl: ToastController
  ) { }

  ngOnInit() {
    // Ensuring dates are localized to today's date in local time
    const now = new Date();
    const localDate = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString();

    this.leaveData.startDate = localDate;
    this.leaveData.endDate = localDate;
    this.minDate = localDate;

    this.loadLeaveHistory();
  }

  onStartDateChange() {
    // When start date changes, reset end date to match start date
    this.leaveData.endDate = this.leaveData.startDate;
  }

  loadLeaveHistory() {
    this.attendanceService.getLeaveHistory().subscribe({
      next: (res) => {
        const data = res?.data || (Array.isArray(res) ? res : []);
        this.appliedLeaves = data.map((item: any) => ({
          startDate: item.startDate,
          endDate: item.endDate,
          leaveType: item.leaveType,
          leaveStatus: item.leaveStatus || 'Pending',
          reason: item.reason
        }));
      },
      error: (err) => {
        console.error('Failed to load leave history', err);
      }
    });
  }

  submitLeave() {
    this.hasAttemptedSubmit = true;

    if (!this.leaveData.leaveType) {
      this.showToast('⚠️ Please select a leave type', 'warning');
      return;
    }

    if (!this.leaveData.reason || this.leaveData.reason.trim() === '') {
      this.showToast('⚠️ Please enter a reason', 'warning');
      return;
    }

    if (new Date(this.leaveData.endDate) < new Date(this.leaveData.startDate)) {
      this.showToast('⚠️ End date cannot be before start date', 'warning');
      return;
    }

    this.common.showLoading();
    // Parse the ISO strings to YYYY-MM-DD
    const sD = new Date(this.leaveData.startDate);
    const startDateStr = `${sD.getFullYear()}-${String(sD.getMonth() + 1).padStart(2, '0')}-${String(sD.getDate()).padStart(2, '0')}`;

    const eD = new Date(this.leaveData.endDate);
    const endDateStr = `${eD.getFullYear()}-${String(eD.getMonth() + 1).padStart(2, '0')}-${String(eD.getDate()).padStart(2, '0')}`;

    const payload = {
      startDate: startDateStr,
      endDate: endDateStr,
      leaveType: this.leaveData.leaveType,
      reason: this.leaveData.reason
    };

    this.attendanceService.markLeave(payload).subscribe({
      next: (res) => {
        this.common.hideLoading();
        this.showToast(`✅ ${this.leaveData.leaveType} applied successfully`, 'success');

        // Add to local mock history
        this.appliedLeaves.unshift({
          startDate: startDateStr,
          endDate: endDateStr,
          leaveType: this.leaveData.leaveType,
          leaveStatus: 'Pending',
          reason: this.leaveData.reason
        });

        // Reset form
        this.leaveData.leaveType = '';
        this.leaveData.reason = '';
        this.hasAttemptedSubmit = false;
      },
      error: (err) => {
        this.common.hideLoading();
        this.hasAttemptedSubmit = false;
        this.showToast(err.error.message, 'danger');
        console.error(err);
      }
    });
  }

  async showToast(msg: string, color: string) {
    const toast = await this.toastCtrl.create({
      message: msg,
      duration: 2000,
      color: color,
      position: 'bottom'
    });
    toast.present();
  }
}
