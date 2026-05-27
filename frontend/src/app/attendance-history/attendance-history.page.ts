import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
  IonIcon, IonDatetime, IonPopover
} from '@ionic/angular/standalone';
import { AttendanceService } from '../services/attendance.service';
import { CommonService } from '../services/common.service';
import { addIcons } from 'ionicons';
import { ActivatedRoute } from '@angular/router';
import { calendarOutline, timeOutline, timerOutline, chatbox, enterOutline, logOutOutline, chevronDownOutline, chevronForwardOutline } from 'ionicons/icons';

@Component({
  selector: 'app-attendance-history',
  templateUrl: './attendance-history.page.html',
  styleUrls: ['./attendance-history.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule,
    IonButtons, IonBackButton, IonIcon,
    IonDatetime, IonPopover
  ]
})
export class AttendanceHistoryPage {

  currentDate: string = '';
  attendanceRecords: any[] = [];
  selectedMonthName: string = '';
  employeeName: string = 'Employee';
  employeeId: string = '---';
  userId: string = '';
  defaultBackHref: string = '/markAttendence';

  constructor(
    private attendanceService: AttendanceService,
    public common: CommonService,
    private route: ActivatedRoute
  ) {
    addIcons({ calendarOutline, timeOutline, timerOutline, chatbox, enterOutline, logOutOutline, chevronDownOutline, chevronForwardOutline });

    // Set local date to avoid UTC boundary issues
    const now = new Date();
    this.currentDate = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString();
  }

  async ionViewWillEnter() {
    const sharedData = this.common.getEmployeeData();
    const loginUserId = await this.common.getStorage('userId');

    if (sharedData) {
      this.userId = sharedData.id;
      this.employeeId = sharedData.employeeId;
      this.employeeName = sharedData.name;

      // If viewed ID is different from logged-in ID, or user is Admin/Employee, set back to attendance
      if (String(this.userId) !== String(loginUserId)) {
        this.defaultBackHref = '/attendance';
      } else {
        this.defaultBackHref = '/markAttendence';
      }
    }
    this.loadHistoryForMonth(this.currentDate);
  }

  onMonthChange(event: any) {
    if (event.detail.value) {
      this.currentDate = event.detail.value;
      this.loadHistoryForMonth(this.currentDate);
    }
  }

  formatMonthYear(isoString: string) {
    const d = new Date(isoString);
    return d.toLocaleDateString('default', { month: 'long', year: 'numeric' });
  }

  getPresentCount() {
    return this.attendanceRecords.filter(r => r.status === 'Present').length;
  }

  getAbsentCount() {
    return this.attendanceRecords.filter(r => r.status === 'Absent' && !r.isFuture).length;
  }

  getLeaveCount() {
    return this.attendanceRecords.filter(r => r.status === 'Leave').length;
  }

  loadHistoryForMonth(isoDateStr: string) {
    this.selectedMonthName = this.formatMonthYear(isoDateStr);
    const targetDate = new Date(isoDateStr);
    const startDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
    const endDay = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0);

    const startStr = this.formatDateStr(startDay);
    const endStr = this.formatDateStr(endDay);

    this.common.showLoading();
    this.attendanceService.getDailyAttendance(startStr, endStr, this.userId).subscribe({
      next: (res) => {
        this.common.hideLoading();
        const dataArray = res.data || [];
        const rawData = Array.isArray(dataArray) ? dataArray : [dataArray];

        if (rawData.length > 0 && rawData[0]) {
          if (rawData[0].employeeName) this.employeeName = rawData[0].employeeName;
          if (rawData[0].employeeCode) this.employeeId = rawData[0].employeeCode;
        }

        this.attendanceRecords = this.buildMonthGrid(startDay, endDay, rawData);
      },
      error: (err) => {
        console.error(err);
        this.common.hideLoading();
        this.attendanceRecords = [];
      }
    });
  }

  formatDateStr(date: Date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  buildMonthGrid(start: Date, end: Date, apiDataArray: any[]) {
    const dataList = Array.isArray(apiDataArray) ? apiDataArray : [apiDataArray];
    const records = [];
    const loopDate = new Date(start);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    while (loopDate <= end) {
      const dateStr = this.formatDateStr(loopDate);
      const isWeekend = loopDate.getDay() === 0; // Only Sunday is the weekly holiday
      const matchedData = dataList.find((d: any) => d && d.attendanceDate === dateStr && (d.checkInTime || d.leaveType || d.attendanceType === 'Leave'));

      let recordObj: any = {
        dateObj: new Date(loopDate),
        displayDate: loopDate.toLocaleDateString('default', { weekday: 'short', day: 'numeric', month: 'short' }),
        isFuture: loopDate > today,
        isWeekend: isWeekend
      };

      if (matchedData) {
        let type = matchedData.leaveType ? 'Leave' : 'Present';
        if (type === 'Leave' && (matchedData.leaveStatus === 'REJECTED' || matchedData.leaveStatus === 'rejected')) {
          type = 'Absent';
        }
        let checkIn = matchedData.checkInTime ? new Date(matchedData.checkInTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '--';
        let checkOut = matchedData.checkOutTime ? new Date(matchedData.checkOutTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '--';

        recordObj.status = type;
        recordObj.checkIn = checkIn;
        recordObj.checkOut = checkOut;
        recordObj.attendanceType = matchedData.attendanceType ? matchedData.attendanceType.replace(/_/g, ' ') : '';
        recordObj.workingHours = matchedData.workingHours || '--';
        recordObj.leaveType = matchedData.leaveType;
        recordObj.leaveStatus = matchedData.leaveStatus;
      } else {
        if (loopDate > today) {
          recordObj.status = 'Upcoming';
        } else if (isWeekend) {
          recordObj.status = 'Weekend';
        } else {
          recordObj.status = 'Absent';
        }
      }
      records.push(recordObj);
      loopDate.setDate(loopDate.getDate() + 1);
    }
    return records.reverse();
  }

  getStatusColor(status: string) {
    switch (status) {
      case 'Present': return 'success';
      case 'Leave': return 'warning';
      case 'Absent': return 'danger';
      case 'Weekend': return 'medium';
      default: return 'light';
    }
  }
}
