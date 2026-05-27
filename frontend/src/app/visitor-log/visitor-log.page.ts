import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
  IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonList, IonItem, IonLabel,
  IonBadge, IonButton, IonIcon, IonSearchbar, IonSelect, IonSelectOption, IonAvatar,
  IonDatetime, IonDatetimeButton, IonModal, IonSpinner, IonTextarea,
  AlertController, ToastController, ActionSheetController, IonInput
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { TeamService } from '../services/team.service';
import { VisitorService } from '../services/visitor.service';
import { addIcons } from 'ionicons';
import {
  chevronBackOutline, chevronForwardOutline, briefcaseOutline, callOutline,
  timeOutline, eyeOutline, alertCircleOutline, locationOutline, documentTextOutline,
  searchOutline, peopleOutline, closeOutline, createOutline, checkmarkOutline,
  personCircleOutline, checkmarkCircle, closeCircle, logOutOutline, personOutline,
  logoWhatsapp
} from 'ionicons/icons';
import { CommonService } from '../services/common.service';

interface Visitor {
  id: string | number;
  name: string;
  mobile: string;
  purpose: string;
  office: string; // Map meetPerson or fixed office
  inTime: string;
  outTime: string;
  status: 'CHECKED_IN' | 'CHECKED_OUT';
  locationAddress?: string;
  branchId?: string | number;
  notes?: string;
}

@Component({
  selector: 'app-visitor-log',
  templateUrl: './visitor-log.page.html',
  styleUrls: ['./visitor-log.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
    IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonList, IonItem, IonLabel,
    IonBadge, IonButton, IonIcon, IonSearchbar, IonSelect, IonSelectOption, IonAvatar,
    IonDatetime, IonDatetimeButton, IonModal, IonSpinner, IonTextarea,
    CommonModule, FormsModule, IonInput
  ]
})
export class VisitorLogPage implements OnInit {

  @ViewChild(IonModal) modal!: IonModal;

  selectedDate = new Date();
  selectedOffice: string = 'All';
  searchQuery: string = '';
  officeLocations: any[] = [];
  filterLocationId: string | null = null;

  selectedVisitor: any = null;
  originalVisitor: any = null;
  isEditMode: boolean = false;
  isDetailsModalOpen: boolean = false;

  visitors: Visitor[] = [];
  isLoading: boolean = false;

  constructor(
    private router: Router,
    private actionSheetCtrl: ActionSheetController,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private visitorService: VisitorService,
    private common: CommonService
  ) {
    addIcons({
      chevronBackOutline, chevronForwardOutline, briefcaseOutline, callOutline,
      timeOutline, eyeOutline, alertCircleOutline, locationOutline, documentTextOutline,
      searchOutline, peopleOutline, closeOutline, createOutline, checkmarkOutline,
      personCircleOutline, checkmarkCircle, closeCircle, logOutOutline, personOutline,
      logoWhatsapp
    });
  }

  async ionViewWillEnter() {
    await this.fetchOfficeLocations();
    this.fetchVisitors();
  }

  ngOnInit() {
  }

  fetchOfficeLocations() {
    return new Promise((resolve) => {
      this.common.getOfficeLocations().subscribe({
        next: (res) => {
          if (res.success) {
            this.common.setOfficeLocation(res.data);
            this.officeLocations = res.data;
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

  fetchVisitors() {
    this.isLoading = true;
    const d = this.selectedDate;
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.visitorService.getVisitorsByDate(dateStr).subscribe({
      next: (res: any) => {
        if (res.success && Array.isArray(res.data)) {
          this.visitors = res.data.map((v: any) => ({
            id: v.id,
            name: v.visitorName,
            mobile: v.phoneNumber,
            purpose: v.purpose,
            office: v.meetingWith || 'Office',
            branchId: v.branchId,
            locationAddress: this.officeLocations.find(l => String(l.id) === String(v.branchId))?.name || 'Unknown Location',
            inTime: this.formatTimeDisplay(v.checkInTime),
            outTime: v.checkOutTime ? this.formatTimeDisplay(v.checkOutTime) : '--',
            status: v.status,
            notes: v.notes || ''
          }));
        }
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        this.showToast(err.error?.message || 'Error loading visitor logs');
      }
    });
  }

  formatTimeDisplay(isoString: string): string {
    if (!isoString || isoString === '--') return '--';
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return isoString;
    }
  }

  get formattedDate(): string {
    return this.selectedDate.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'long' });
  }

  get ionDate(): string {
    const d = this.selectedDate;
    return new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString();
  }

  onDateChange(event: any) {
    this.selectedDate = new Date(event.detail.value);
    this.fetchVisitors();
    this.modal.dismiss();
  }

  get filteredVisitors() {
    return this.visitors.filter(v => {
      const matchesOffice = this.selectedOffice === 'All' || v.office === this.selectedOffice;
      const matchesLocation = !this.filterLocationId || String((v as any).branchId) === String(this.filterLocationId);
      const name = v.name || '';
      const purpose = v.purpose || '';
      const mobile = v.mobile || '';
      const matchesSearch = name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        mobile.includes(this.searchQuery) ||
        purpose.toLowerCase().includes(this.searchQuery.toLowerCase());
      return matchesOffice && matchesSearch && matchesLocation;
    });
  }

  setLocationFilter(locationId: string | null) {
    this.filterLocationId = locationId;
  }

  get summary() {
    const list = this.filteredVisitors;
    return {
      total: list.length,
      active: list.filter(v => v.status === 'CHECKED_IN').length,
      completed: list.filter(v => v.status === 'CHECKED_OUT').length
    };
  }

  onSearch(event: any) {
    this.searchQuery = event.target.value;
  }

  changeDate(days: number) {
    const nextDate = new Date(this.selectedDate);
    nextDate.setDate(nextDate.getDate() + days);
    this.selectedDate = nextDate;
    this.fetchVisitors();
  }


  async openAction(visitor: Visitor) {
    const actionSheet = await this.actionSheetCtrl.create({
      header: `Action for ${visitor.name}`,
      buttons: [
        // {
        //   text: 'Call Visitor',
        //   icon: 'call-outline',
        //   handler: () => {
        //     console.log('Calling ' + visitor.mobile);
        //     window.location.href = `tel:${visitor.mobile}`;
        //   }
        // },
        {
          text: visitor.status === 'CHECKED_IN' ? 'Mark Out' : 'Update Time',
          icon: 'time-outline',
          handler: () => {
            this.markOut(visitor);
          }
        },
        {
          text: 'View Details',
          icon: 'eye-outline',
          handler: () => {
            this.openDetails(visitor);
          }
        },
        {
          text: 'Cancel',
          role: 'cancel'
        }
      ]
    });
    await actionSheet.present();
  }

  markOut(visitor: Visitor) {
    this.isLoading = true;
    this.visitorService.checkOutVisitor(String(visitor.id)).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.showToast(`${visitor.name} marked as Out.`);
          this.fetchVisitors(); // Refresh list
        } else {
          this.showToast(res.message || 'Error marking out');
          this.isLoading = false;
        }
      },
      error: (err) => {
        console.error('Mark out error:', err);
        this.isLoading = false;
        this.showToast(err.error?.message || 'API Error: Unable to mark out');
      }
    });
  }

  async openDetails(visitor: Visitor) {
    this.selectedVisitor = JSON.parse(JSON.stringify(visitor));
    this.originalVisitor = JSON.parse(JSON.stringify(visitor)); // frozen snapshot for hero
    this.isEditMode = false;
    this.isDetailsModalOpen = true;
  }

  toggleEdit() {
    this.isEditMode = !this.isEditMode;
  }

  isFormValid(): boolean {
    if (!this.selectedVisitor) return false;
    return this.isNameValid(this.selectedVisitor.name) &&
      this.isPhoneValid(this.selectedVisitor.mobile) &&
      this.isPurposeValid(this.selectedVisitor.purpose) &&
      this.isOfficeValid(this.selectedVisitor.office);
  }

  isNameValid(name: string): boolean {
    return !!(name && name.length >= 3 && name.length <= 20);
  }

  isPhoneValid(phone: string): boolean {
    return /^\d{10}$/.test(phone);
  }

  isPurposeValid(purpose: string): boolean {
    return !!purpose;
  }

  isOfficeValid(office: string): boolean {
    return !!(office && office.length >= 3 && office.length <= 20);
  }

  saveVisitor() {
    if (!this.isFormValid()) return;
    this.isLoading = true;

    // Map UI fields back to API fields if needed
    const payload = {
      id: this.selectedVisitor.id,
      visitorName: this.selectedVisitor.name,
      phoneNumber: this.selectedVisitor.mobile,
      purpose: this.selectedVisitor.purpose,
      meetingWith: this.selectedVisitor.office,
      notes: this.selectedVisitor.notes
    };

    this.visitorService.updateVisitor(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.showToast('Visitor updated successfully');
          this.isDetailsModalOpen = false;
          this.fetchVisitors(); // Refresh list
        } else {
          this.showToast(res.message || 'Error updating visitor');
          this.isLoading = false;
        }
      },
      error: (err) => {
        console.error('Update error:', err);
        this.isLoading = false;
        this.showToast(err.error?.message || 'API Error: Unable to update visitor');
      }
    });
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

  callVisitor(mobile: string) {
    window.location.href = `tel:${mobile}`;
  }

  openWhatsApp(mobile: string) {
    window.open(`https://wa.me/91${mobile}`, '_blank');
  }

}
