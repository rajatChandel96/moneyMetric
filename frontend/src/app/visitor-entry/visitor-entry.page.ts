import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar,
  IonButtons, IonAvatar, IonSegment, IonSegmentButton,
  IonLabel, IonGrid, IonRow, IonCol, IonCard, IonCardContent,
  IonList, IonItem, IonInput, IonSelect, IonSelectOption,
  IonButton, IonIcon, IonBadge, IonTextarea, IonFab, IonFabButton,
  IonRefresher, IonRefresherContent,
  IonSkeletonText, AlertController, IonNote, IonModal, IonDatetime, IonDatetimeButton, IonSearchbar
} from '@ionic/angular/standalone';
import { VisitorService } from '../services/visitor.service';
import { CommonService } from '../services/common.service';
import { addIcons } from 'ionicons';
import {
  personOutline, businessOutline, timeOutline, personCircleOutline,
  callOutline, logOutOutline, addOutline, searchOutline, peopleOutline,
  calendarOutline, documentTextOutline, arrowForwardOutline, alertCircleOutline,
  chevronBackOutline, chevronForwardOutline, locationOutline, logoWhatsapp,
  listOutline, logInOutline, checkmarkCircle, closeCircle, personAddOutline, checkmarkCircleOutline
} from 'ionicons/icons';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';

interface Visitor {
  id: string;
  visitorName: string;
  phoneNumber: string;
  purpose: string;
  meetingWith: string;
  checkInTime: string; // ISO string
  checkOutTime?: string;
  status: 'CHECKED_IN' | 'CHECKED_OUT';
  avatarColor: string;
  notes: string;
}

@Component({
  selector: 'app-visitor-entry',
  templateUrl: './visitor-entry.page.html',
  styleUrls: ['./visitor-entry.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonAvatar,
    IonSegment, IonSegmentButton, IonLabel, IonGrid, IonRow, IonCol,
    IonCard, IonCardContent, IonList, IonItem, IonInput, IonSelect,
    IonSelectOption, IonButton, IonIcon, IonBadge, IonTextarea,
    IonFab, IonFabButton, IonSkeletonText, IonNote, IonModal, IonDatetime, IonDatetimeButton,
    IonSearchbar, IonRefresher, IonRefresherContent
  ]
})
export class VisitorEntryPage {

  @ViewChild(IonModal) modal!: IonModal;

  viewMode: 'entry' | 'log' = 'entry';
  currentTime: string = (() => {
    const d = new Date();
    return new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString();
  })();
  selectedDate = new Date();
  isLoading: boolean = false;
  userName: string = 'Staff';

  // Form Model
  newVisitor = {
    visitorName: '',
    phoneNumber: '',
    purpose: '',
    meetingWith: '',
    notes: ''
  };
  officeLocation: any;
  branchId: string = '';

  // Mock Data
  recentVisitors: Visitor[] = [];

  filteredVisitors: Visitor[] = [];
  searchTerm: string = '';
  officeLocations: any;

  constructor(
    private router: Router,
    private visitorService: VisitorService,
    public common: CommonService
  ) {
    addIcons({
      personOutline, businessOutline, timeOutline, peopleOutline,
      callOutline, logOutOutline, addOutline, searchOutline, personCircleOutline,
      calendarOutline, documentTextOutline, arrowForwardOutline, alertCircleOutline,
      chevronBackOutline, chevronForwardOutline, locationOutline, logoWhatsapp,
      listOutline, logInOutline, checkmarkCircle, closeCircle, personAddOutline, checkmarkCircleOutline
    });
  }

  async ionViewWillEnter() {
    const { value: name } = await Preferences.get({ key: 'userName' });
    if (name) this.userName = name;
    const { value: branchId } = await Preferences.get({ key: 'branchId' });
    if (branchId) this.branchId = branchId;
    await this.fetchOfficeLocations()
    this.loadVisitors();

    setInterval(() => {
      const d = new Date();
      this.currentTime = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString();
    }, 60000);
  }

  fetchOfficeLocations() {
    return new Promise((resolve) => {
      this.common.getOfficeLocations().subscribe({
        next: (res) => {
          if (res.success) {
            this.common.setOfficeLocation(res.data);
            if (res.data.length > 0) {
              this.officeLocation = res.data.find((l: any) => String(l.id) === String(this.branchId)) || {};
            } else {
              this.officeLocation = {};
            }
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

  get ionDate(): string {
    const d = this.selectedDate;
    return new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString();
  }

  get formattedDate(): string {
    return this.selectedDate.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'long' });
  }

  get maxDate(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  get isToday(): boolean {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const selected = `${this.selectedDate.getFullYear()}-${String(this.selectedDate.getMonth() + 1).padStart(2, '0')}-${String(this.selectedDate.getDate()).padStart(2, '0')}`;
    return today === selected;
  }

  get checkedInCount(): number {
    return this.filteredVisitors.filter(v => v.status === 'CHECKED_IN').length;
  }

  changeDate(days: number) {
    const nextDate = new Date(this.selectedDate);
    nextDate.setDate(nextDate.getDate() + days);

    // Prevent future dates
    if (nextDate > new Date()) return;

    this.selectedDate = nextDate;
    this.loadVisitors();
  }

  onDateChange(event: any) {
    this.selectedDate = new Date(event.detail.value);
    this.loadVisitors();
    if (this.modal) this.modal.dismiss();
  }

  refreshData(event: any) {
    this.loadVisitors(event);
  }

  loadVisitors(event?: any) {
    this.isLoading = !event; // Only show skeleton if not refreshing
    const d = this.selectedDate;
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.visitorService.getVisitorsByDate(dateStr).subscribe({
      next: (res: any) => {
        this.recentVisitors = res.data
          .filter((v: any) => String(v.branchId) === String(this.branchId))
          .map((v: any) => ({
            ...v,
            avatarColor: this.getRandomColor()
          }));
        this.filterVisitors();
        this.isLoading = false;
        if (event) event.target.complete();
      },
      error: (err) => {
        console.error('Error loading visitors:', err);
        this.isLoading = false;
        if (event) event.target.complete();
      }
    });
  }

  segmentChanged(ev: any) {
    this.viewMode = ev.detail.value;
    if (this.viewMode === 'log') {
      this.loadVisitors();
    }
  }

  async goToProfile() {
    await this.common.setStorage('lastState', '/visitor-entry');
    this.router.navigate(['/profile'])
  }

  isFormValid(): boolean {
    return this.isNameValid(this.newVisitor.visitorName) &&
      this.isPhoneValid(this.newVisitor.phoneNumber) &&
      this.isPurposeValid(this.newVisitor.purpose) &&
      this.isMeetingWithValid(this.newVisitor.meetingWith);
  }

  isNameValid(name: string): boolean {
    return name.length >= 3 && name.length <= 20;
  }

  isPhoneValid(phone: string): boolean {
    return /^\d{10}$/.test(phone);
  }

  isPurposeValid(purpose: string): boolean {
    return !!purpose;
  }

  isMeetingWithValid(name: string): boolean {
    return name.length >= 3 && name.length <= 20;
  }

  checkIn() {
    if (!this.isFormValid()) return;
    this.isLoading = true;
    const payload = {
      ...this.newVisitor,
      branchId: this.branchId
    };
    this.common.showLoading();
    this.visitorService.checkInVisitor(payload).subscribe({
      next: (res: any) => {
        this.common.hideLoading();
        this.common.presentToast('Visitor Checked In Successfully', 'success');
        this.resetForm();
        this.loadVisitors(); // Refresh the list from API
        // Switch to log view
        this.viewMode = 'log';
      },
      error: (err) => {
        this.isLoading = false;
        this.common.presentToast(err.error?.message || 'Error checking in visitor', 'danger');
      }
    });
  }


  async checkOut(visitor: Visitor) {
    this.common.presentAlert('Confirm Check-Out', `Are you sure you want to check out ${visitor.visitorName}?`, [
      {
        text: 'Cancel',
        role: 'cancel'
      }, {
        text: 'Yes, Check Out',
        handler: () => {
          this.isLoading = true;
          this.visitorService.checkOutVisitor(visitor.id).subscribe({
            next: (res: any) => {
              if (res.success) {
                this.common.presentToast('Visitor Checked Out Successfully', 'success');
                this.loadVisitors(); // Refresh the list from API
              } else {
                this.isLoading = false;
                this.common.presentToast(res.message || 'Error checking out visitor', 'danger');
              }
            },
            error: (err) => {
              this.isLoading = false;
              this.common.presentToast(err.error?.message || 'API Error: Unable to check out visitor', 'danger');
            }
          });
        }
      }
    ]);
  }

  filterVisitors() {
    if (!this.searchTerm) {
      this.filteredVisitors = [...this.recentVisitors];
    } else {
      const term = this.searchTerm.toLowerCase();
      this.filteredVisitors = this.recentVisitors.filter(v => {
        const name = v.visitorName || '';
        const phone = v.phoneNumber || '';
        return name.toLowerCase().includes(term) || phone.includes(term);
      });
    }
  }

  resetForm() {
    this.newVisitor = {
      visitorName: '',
      phoneNumber: '',
      purpose: '',
      meetingWith: '',
      notes: ''
    };
  }

  getRandomColor() {
    const colors = ['#3880ff', '#2dd36f', '#eb445a', '#ffc409', '#92949c', '#5260ff'];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  openWhatsApp(phoneNumber: string) {
    window.open(`https://wa.me/91${phoneNumber}`, '_blank');
  }
}
