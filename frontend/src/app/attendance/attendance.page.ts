import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
  IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonList, IonItem, IonLabel,
  IonBadge, IonButton, IonIcon, IonFab, IonFabButton, IonAvatar,
  IonDatetime, IonDatetimeButton, IonModal, IonPopover,
  AlertController, ToastController, ActionSheetController, IonSelect, IonSelectOption
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { CommonService } from '../services/common.service';
import { addIcons } from 'ionicons';
import {
  chevronBackOutline, chevronForwardOutline, searchOutline, timeOutline,
  createOutline, checkmarkCircleOutline, closeCircleOutline, calendarOutline,
  homeOutline, close, locationOutline, chevronDownOutline
} from 'ionicons/icons';
import { AttendanceService } from '../services/attendance.service';

@Component({
  selector: 'app-attendance',
  templateUrl: './attendance.page.html',
  styleUrls: ['./attendance.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
    IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonList, IonItem, IonLabel,
    IonBadge, IonButton, IonIcon, IonFab, IonFabButton, IonAvatar,
    IonDatetime, IonDatetimeButton, IonModal, IonPopover, IonSelect, IonSelectOption,
    CommonModule, FormsModule
  ]
})
export class AttendancePage implements OnInit {

  @ViewChild(IonModal) modal!: IonModal;

  currentMonth: Date = new Date();
  monthDays: any[] = [];
  emptyDays: any[] = [];
  selectedDayData: any = null;
  monthlyData: any = null;

  teamMembers: any[] = [];
  officeLocations: any[] = [];
  filterLocationId: string | null = null;

  constructor(
    private router: Router,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private actionSheetCtrl: ActionSheetController,
    private attendanceService: AttendanceService,
    private common: CommonService
  ) {
    addIcons({
      chevronBackOutline, chevronForwardOutline, searchOutline, timeOutline,
      createOutline, checkmarkCircleOutline, closeCircleOutline, calendarOutline,
      homeOutline, close, locationOutline, chevronDownOutline
    });
  }

  async ionViewWillEnter() {
    await this.fetchOfficeLocations();
    this.fetchMonthlyAttendance();
  }

  ngOnInit() {
  }

  fetchMonthlyAttendance() {
    const month = (this.currentMonth.getMonth() + 1).toString();
    const year = this.currentMonth.getFullYear().toString();

    this.common.showLoading('Fetching Monthly Data...');
    this.attendanceService.getEmployeeMonthlyAttendance(month, year).subscribe({
      next: (res) => {
        this.common.hideLoading();
        if (res.success && res.data) {
          this.monthlyData = res.data;
          this.generateCalendar();
          this.autoSelectDay();
        }
      },
      error: () => {
        this.common.hideLoading();
        this.common.presentToast('Failed to fetch monthly attendance.', 'danger');
      }
    });
  }

  autoSelectDay() {
    let dateToSelect;
    if (this.selectedDayData) {
      dateToSelect = this.selectedDayData.date;
    } else {
      const today = new Date();
      const isSameMonth = today.getMonth() === this.currentMonth.getMonth() &&
        today.getFullYear() === this.currentMonth.getFullYear();

      dateToSelect = isSameMonth ? today.getDate() : 1;
    }

    const day = this.monthDays.find(d => d.date === dateToSelect);
    if (day) {
      this.selectDay(day);
    }
  }

  fetchOfficeLocations() {
    return new Promise((resolve) => {
      this.common.getOfficeLocations().subscribe({
        next: (res) => {
          if (res.success) {
            this.officeLocations = res.data;
            this.common.setOfficeLocation(res.data);
          }
          resolve(true);
        },
        error: (err) => {
          console.error('Error fetching office locations', err);
          resolve(false);
        }
      });
    });
  }

  generateCalendar() {
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay(); // 0 = Sunday

    this.emptyDays = Array(startingDay).fill(0);

    this.monthDays = [];
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const dayData = this.monthlyData?.days?.find((d: any) => d.date === dateStr);

      let stats = { present: 0, absent: 0, leaves: 0 };

      if (dayData && dayData.employees) {
        const filteredEmployees = dayData.employees.filter((e: any) => {
          return !this.filterLocationId || String(e.branchId) === String(this.filterLocationId);
        });

        stats.present = filteredEmployees.filter((e: any) => e.status === 'PRESENT').length;
        stats.absent = filteredEmployees.filter((e: any) => {
          const isAbsent = e.status === 'ABSENT';
          const isRejectedLeave = (e.status === 'LEAVE' || e.status === 'ON_LEAVE') && e.leaveStatus === 'REJECTED';
          return isAbsent || isRejectedLeave;
        }).length;
        stats.leaves = filteredEmployees.filter((e: any) => {
          const isOnLeave = (e.status === 'LEAVE' || e.status === 'ON_LEAVE');
          const isRejectedLeave = e.leaveStatus === 'REJECTED';
          return isOnLeave && !isRejectedLeave;
        }).length;
      }

      this.monthDays.push({
        date: i,
        fullDateObj: new Date(year, month, i),
        stats: stats,
        employees: dayData?.employees || []
      });
    }
  }

  changeMonth(direction: number) {
    this.selectedDayData = null;
    const newDate = new Date(this.currentMonth);
    newDate.setMonth(newDate.getMonth() + direction);
    this.currentMonth = newDate;
    this.fetchMonthlyAttendance();
  }

  onMonthChange(event: any) {
    this.selectedDayData = null;
    this.currentMonth = new Date(event.detail.value);
    this.fetchMonthlyAttendance();
  }

  get formattedMonth(): string {
    return this.currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  get ionDate(): string {
    const d = this.currentMonth;
    return new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString();
  }

  selectDay(day: any) {
    this.selectedDayData = day;
    if (day.employees) {
      this.teamMembers = day.employees.map((e: any) => {
        const isLeave = e.status === 'LEAVE' || e.status === 'ON_LEAVE';
        const leaveStatusUpper = (e.leaveStatus || 'PENDING').toUpperCase();
        const isLeaveRejected = isLeave && leaveStatusUpper === 'REJECTED';
        const isLeaveApproved = isLeave && leaveStatusUpper === 'APPROVED';
        const isLeavePending = isLeave && leaveStatusUpper === 'PENDING';

        let displayStatus = this.formatStatus(e.status);
        let displayColor = this.getStatusColor(e.status);

        if (isLeaveRejected) {
          displayStatus = 'Absent';
          displayColor = 'danger';
        } else if (isLeaveApproved) {
          displayStatus = 'Approved';
          displayColor = 'success';
        } else if (isLeavePending) {
          displayStatus = 'Pending';
          displayColor = 'warning';
        }

        return {
          userId: e.userId,
          name: e.employeeName,
          employeeCode: e.employeeCode,
          role: this.formatDisplayLabel(e.leaveType || e.attendanceType),
          status: displayStatus,
          checkIn: this.formatTime(e.checkInTime),
          checkOut: this.formatTime(e.checkOutTime),
          avatar: e.employeeName ? e.employeeName.split(' ').map((n: any) => n[0]).join('').toUpperCase() : '?',
          color: displayColor,
          branchId: e.branchId,
          isLeaveRejected: isLeaveRejected,
          isLeaveApproved: isLeaveApproved,
          isLeavePending: isLeavePending
        };
      });
    } else {
      this.teamMembers = [];
    }
  }

  formatStatus(status: string): string {
    if (!status) return 'Unmarked';
    return status.charAt(0) + status.slice(1).toLowerCase();
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'PRESENT': return 'success';
      case 'ABSENT': return 'danger';
      case 'LEAVE': return 'warning';
      case 'WFH': return 'primary';
      default: return 'medium';
    }
  }

  formatTime(isoTime: string): string {
    if (!isoTime) return '--';
    const date = new Date(isoTime);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  isToday(day: any): boolean {
    const today = new Date();
    return day.fullDateObj.getDate() === today.getDate() &&
      day.fullDateObj.getMonth() === today.getMonth() &&
      day.fullDateObj.getFullYear() === today.getFullYear();
  }

  formatDisplayLabel(val: string): string {
    if (!val) return 'Employee';
    const type = String(val).toUpperCase();
    if (type === 'FULL_DAY') return 'Full Day';
    if (type === 'HALF_DAY') return 'Half Day';
    if (type === 'ABSENT') return 'Absent';

    // General Title Case for others (e.g. CASUAL_LEAVE -> Casual Leave)
    return type.toLowerCase().split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  }

  isSelectedDay(day: any): boolean {
    return this.selectedDayData &&
      day.fullDateObj.getTime() === this.selectedDayData.fullDateObj.getTime();
  }

  get selectedDayStats() {
    if (!this.selectedDayData) return null;
    return {
      fullDate: this.selectedDayData.fullDateObj.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' }),
      stats: this.selectedDayData.stats
    };
  }

  // Replaced original summary logic to use selected day's stats if available
  get summary() {
    // Logic handled in template via selectedDayStats
    return { present: 0, absent: 0, leaves: 0, total: 0 };
  }



  searchQuery: string = '';

  setLocationFilter(locationId: string | null) {
    this.filterLocationId = locationId;
    this.generateCalendar();
    this.autoSelectDay();
  }

  get filteredTeamMembers() {
    return this.teamMembers.filter(member => {
      const matchesSearch = !this.searchQuery || member.name.toLowerCase().includes(this.searchQuery);
      const matchesLocation = !this.filterLocationId || String(member.branchId) === String(this.filterLocationId);
      return matchesSearch && matchesLocation;
    });
  }

  viewHistory(member: any) {
    this.common.setEmployeeData({
      id: member.userId,
      employeeId: member.employeeCode,
      name: member.name
    });
    this.router.navigate(['/attendance-history']);
  }

  async editStatus(member: any) {
    const actionSheet = await this.actionSheetCtrl.create({
      header: `Update Status for ${member.name}`,
      subHeader: this.selectedDayData?.fullDateObj.toDateString(),
      buttons: [
        {
          text: 'Mark Present',
          icon: 'checkmark-circle-outline',
          handler: () => this.setStatus(member, 'PRESENT', this.selectedDayData?.fullDateObj)
        },
        {
          text: 'Mark Absent',
          icon: 'close-circle-outline',
          role: 'destructive',
          handler: () => this.setStatus(member, 'ABSENT', this.selectedDayData?.fullDateObj)
        },
        {
          text: 'Mark on Leave',
          icon: 'calendar-outline',
          handler: () => this.setStatus(member, 'LEAVE', this.selectedDayData?.fullDateObj)
        },
        // {
        //   text: 'Work from Home',
        //   icon: 'home-outline',
        //   handler: () => this.setStatus(member, 'WFH', this.selectedDayData?.fullDateObj)
        // },
        {
          text: 'Cancel',
          icon: 'close',
          role: 'cancel'
        }
      ]
    });
    await actionSheet.present();
  }

  setStatus(member: any, status: string, date: Date) {
    if (!date) return;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;

    this.attendanceService.changeStatus(member.userId, formattedDate, status).subscribe({
      next: (res) => {
        if (res.success) {
          this.fetchMonthlyAttendance();
        }
      },
      error: (err) => {
        console.error('Error updating status', err);
      }
    });
    this.showToast(`${member.name} marked as ${this.formatStatus(status)}`);
  }

  async showToast(msg: string) {
    const toast = await this.toastCtrl.create({
      message: msg,
      duration: 1500,
      color: 'dark',
      position: 'bottom'
    });
    toast.present();
  }
}
