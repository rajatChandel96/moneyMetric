import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
  IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonList, IonItem, IonLabel,
  IonBadge, IonButton, IonIcon, IonFooter, IonAvatar, IonSearchbar,
  IonModal, IonDatetime, IonPopover,
  AlertController, ToastController, ActionSheetController, ModalController
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { PayrollModalComponent } from './payroll-modal/payroll-modal.component';
import { addIcons } from 'ionicons';
import { cloudDownloadOutline, chevronBackOutline, chevronForwardOutline, calendarOutline, cashOutline, createOutline, arrowForwardCircleOutline, receiptOutline, checkmarkDoneOutline, checkmarkDoneCircleOutline, refreshOutline, eyeOutline } from 'ionicons/icons';


import { PayrollService } from '../services/payroll.service';
import { CommonService } from '../services/common.service';
import { AttendanceService } from '../services/attendance.service';

// Removed local interface definition as it's now in the service

@Component({
  selector: 'app-payroll',
  templateUrl: './payroll.page.html',
  styleUrls: ['./payroll.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
    IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonList, IonItem, IonLabel,
    IonBadge, IonButton, IonIcon, IonFooter, IonAvatar, IonSearchbar,
    IonModal, IonDatetime, IonPopover,
    CommonModule, FormsModule
  ]
})
export class PayrollPage {

  selectedMonth = '';
  selectedMonthNum = '';
  selectedYear = '';
  currentDate = new Date();
  pickerDateString = (() => {
    const d = new Date();
    return new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString();
  })();
  payrollData: any[] = [];
  searchQuery = '';
  isLoading = false;
  hasHistory = false;
  maxDate = '';

  constructor(
    private router: Router,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private actionSheetCtrl: ActionSheetController,
    private modalCtrl: ModalController,
    private payrollService: PayrollService,
    private commonService: CommonService,
    private attendanceService: AttendanceService
  ) {
    addIcons({ cloudDownloadOutline, chevronBackOutline, chevronForwardOutline, calendarOutline, cashOutline, createOutline, arrowForwardCircleOutline, receiptOutline, checkmarkDoneOutline, checkmarkDoneCircleOutline, refreshOutline, eyeOutline });


  }

  ionViewWillEnter() {
    this.calculateMaxDate();
    this.setPreviousMonth();
    this.loadPayrollHistory();
  }

  calculateMaxDate() {
    const today = new Date();
    // Max allowed is the last day of the previous month
    const maxAllowed = new Date(today.getFullYear(), today.getMonth(), 0);
    // Set to noon to avoid any timezone shifts jumping to previous/next month when stringifying
    maxAllowed.setHours(12, 0, 0, 0);
    this.maxDate = new Date(maxAllowed.getTime() - (maxAllowed.getTimezoneOffset() * 60000)).toISOString();
  }

  get canGoForward() {
    const today = new Date();
    const maxAllowedDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    // Compare only Year and Month
    return (this.currentDate.getFullYear() < maxAllowedDate.getFullYear()) ||
      (this.currentDate.getFullYear() === maxAllowedDate.getFullYear() && this.currentDate.getMonth() < maxAllowedDate.getMonth());
  }

  setPreviousMonth() {
    this.currentDate.setDate(1); // Set to 1st to avoid month skipping on edge dates (e.g., 31st)
    this.currentDate.setMonth(this.currentDate.getMonth() - 1);
    this.updateSelectedMonth();
  }

  updateSelectedMonth() {
    const monthNames = ["January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    this.selectedMonth = monthNames[this.currentDate.getMonth()];
    this.selectedMonthNum = (this.currentDate.getMonth() + 1).toString();
    this.selectedYear = this.currentDate.getFullYear().toString();

    // Create a noon-based date for a safe ISO string in UTC
    const tempDate = new Date(this.currentDate);
    tempDate.setHours(12, 0, 0, 0);
    this.pickerDateString = new Date(tempDate.getTime() - (tempDate.getTimezoneOffset() * 60000)).toISOString();
  }

  changeMonth(delta: number) {
    if (delta > 0 && !this.canGoForward) return;
    this.currentDate.setMonth(this.currentDate.getMonth() + delta);
    this.updateSelectedMonth();
    this.loadPayrollHistory();
  }

  onMonthPickerChange(event: any) {
    if (event.detail.value) {
      this.currentDate = new Date(event.detail.value);
      this.currentDate.setDate(1); // Standardize to 1st of month
      this.updateSelectedMonth();
      this.loadPayrollHistory();
    }
  }

  async loadPayrollHistory() {
    this.isLoading = true;
    this.commonService.showLoading('Fetching payroll history...');

    this.payrollService.getPayrollHistory(this.selectedMonthNum, this.selectedYear).subscribe({
      next: (res: any) => {
        // Map and enrich data from API
        this.payrollData = (res.data || []).map((entry: any) => ({
          ...entry,
          avatar: this.getAvatar(entry.employeeName),
          role: entry.role || entry.employeeCode || 'Member'
        }));
        this.hasHistory = this.payrollData.length > 0;
        this.isLoading = false;
        this.commonService.hideLoading();
      },
      error: (err) => {
        console.error('Error fetching payroll history', err);
        this.isLoading = false;
        this.commonService.hideLoading();
        this.commonService.presentToast(err.error?.message || 'Failed to load history as of now', 'danger');
      }
    });
  }

  getAvatar(name: string): string {
    if (!name) return '??';
    const parts = name.trim().split(' ');
    if (parts.length > 1) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  }


  async generatePayroll() {
    this.commonService.showLoading('Checking leaves status...');

    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    const startDate = new Date(year, month, 1).toLocaleDateString('sv-SE');
    const endDate = new Date(year, month + 1, 0).toLocaleDateString('sv-SE');

    // Before generating payroll, check if there are any pending leaves for the selected month
    this.attendanceService.getAllLeave({ status: 'PENDING', startDate, endDate }).subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        // Assume res.data is the list of leaves
        const pendingLeaves = res.data && res.data.length > 0;

        if (pendingLeaves) {
          this.commonService.presentAlert(
            'Pending Leaves Found',
            'There are still pending leaves for the employees. Please settle all leaves from the management section before generating the payslips.',
            [{ text: 'Go to Leaves', handler: () => this.router.navigate(['/manage-leave']) }, { text: 'Cancel', role: 'cancel' }]
          );
        } else {
          // No pending leaves, proceed to generate
          this.proceedWithGeneration();
        }
      },
      error: (err) => {
        console.error('Error checking leaves', err);
        this.commonService.hideLoading();
        this.commonService.presentToast(err.error?.message || 'Error while checking leave status. Please try again.', 'danger');
      }
    });
  }

  async proceedWithGeneration() {
    this.commonService.showLoading('Generating for ' + this.selectedMonth + '...');
    this.payrollService.generatePayslips(this.selectedMonthNum, this.selectedYear).subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        this.commonService.presentToast('Payroll generated successfully!', 'success');
        this.loadPayrollHistory(); // Reload
      },
      error: (err) => {
        this.commonService.hideLoading();
        this.commonService.presentToast(err.error?.message || 'Error generating payroll', 'danger');
      }
    });
  }

  generateMockData() {
    const roles = ['Senior DSA', 'Executive', 'Manager', 'Sales Head'];
    const names = ['Rahul Sharma', 'Priya Patel', 'Amit Singh', 'Sneha Gupta', 'Vikram Malhotra', 'Rohan Das', 'Kavita Reddy', 'Arjun Kapoor', 'Neha Verma', 'Suresh Raina'];

    this.payrollData = names.map((name, index) => {
      const base = 15000 + Math.floor(Math.random() * 35000);
      const present = 20 + Math.floor(Math.random() * 10); // 20-29 days
      const bonus = Math.random() > 0.7 ? 2000 : 0;

      return {
        id: index + 1,
        name: name,
        role: roles[index % roles.length],
        avatar: name.split(' ').map(n => n[0]).join(''),
        baseSalary: base,
        presentDays: present,
        bonus: bonus,
        deductions: 0,
        netSalary: 0,
        status: 'Pending'
      };
    });
  }

  get filteredData() {
    if (!this.searchQuery) return this.payrollData;
    const q = this.searchQuery.toLowerCase();
    return this.payrollData.filter(e =>
      e.employeeName?.toLowerCase().includes(q) ||
      e.employeeCode?.toLowerCase().includes(q) ||
      e.role?.toLowerCase().includes(q)
    );
  }


  async editEntry(entry: any) {
    const modal = await this.modalCtrl.create({
      component: PayrollModalComponent,
      componentProps: { entry: entry }
    });

    await modal.present();

    const { data, role } = await modal.onWillDismiss();

    if (role === 'save' || role === 'generate' || role === 'updated') {
      Object.assign(entry, data);
      this.showToast(role === 'updated' ? 'Payroll Updated successfully' : 'Updated successfully');
    }

  }

  get hasDrafts() {
    return this.payrollData.some(p => p.status === 'DRAFT');
  }

  get hasProcessed() {
    return this.payrollData.some(p => p.status === 'PROCESSED');
  }

  async approveAll() {
    const draftEntries = this.payrollData.filter(p => p.status === 'DRAFT');
    const draftIds = draftEntries.map(p => p.id);

    if (draftIds.length === 0) return;

    const alert = await this.alertCtrl.create({
      header: 'Bulk Process',
      subHeader: `${draftIds.length} Draft Payslips Found`,
      message: `Do you want to process all draft payslips for ${this.selectedMonth} ${this.selectedYear}?`,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Process All',
          handler: () => {
            this.commonService.showLoading('Processing Payslips...');
            this.payrollService.processBulkStatus(draftIds, 'PROCESSED').subscribe({
              next: () => {
                this.commonService.hideLoading();
                this.commonService.presentToast('All draft payslips processed successfully!', 'success');
                this.loadPayrollHistory();
              },
              error: (err) => {
                this.commonService.hideLoading();
                this.commonService.presentToast(err.error?.message || 'Failed to process payslips', 'danger');
              }
            });
          }
        }
      ]
    });
    await alert.present();
  }

  async markAllAsPaid() {
    const processedEntries = this.payrollData.filter(p => p.status === 'PROCESSED');
    const processedIds = processedEntries.map(p => p.id);

    if (processedIds.length === 0) return;

    const alert = await this.alertCtrl.create({
      header: 'Bulk Payment',
      subHeader: `${processedIds.length} Processed Payslips Found`,
      message: `Do you want to mark all processed payslips as PAID?`,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Mark as Paid',
          handler: () => {
            this.commonService.showLoading('Updating Status...');
            this.payrollService.processBulkStatus(processedIds, 'PAID').subscribe({
              next: () => {
                this.commonService.hideLoading();
                this.commonService.presentToast('All processed payslips marked as PAID!', 'success');
                this.loadPayrollHistory();
              },
              error: (err) => {
                this.commonService.hideLoading();
                this.commonService.presentToast(err.error?.message || 'Failed to update status', 'danger');
              }
            });
          }
        }
      ]
    });
    await alert.present();
  }

  async markAsPaid(event: Event, entry: any) {
    event.stopPropagation(); // Prevent opening modal
    this.commonService.showLoading(`Updating ${entry.employeeName}...`);
    this.payrollService.processBulkStatus([entry.id], 'PAID').subscribe({
      next: () => {
        this.commonService.hideLoading();
        this.commonService.presentToast(`${entry.employeeName}'s payslip marked as PAID`, 'success');
        this.loadPayrollHistory();
      },
      error: () => this.commonService.hideLoading()
    });
  }

  async reinitiatePayslip(event: Event, entry: any) {
    event.stopPropagation();
    const alert = await this.alertCtrl.create({
      header: 'Reinitiate Payslip',
      message: `Are you sure you want to re-initiate the payslip for ${entry.employeeName}? Manual adjustments will be reset.`,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Reset & Re-initiate',
          handler: () => {
            this.commonService.showLoading('Resetting Payslip...');
            this.payrollService.generatePayslips(this.selectedMonthNum, this.selectedYear, [entry.userId]).subscribe({
              next: () => {
                this.commonService.hideLoading();
                this.commonService.presentToast('Payslip re-initiated successfully', 'success');
                this.loadPayrollHistory();
              },
              error: (err) => {
                this.commonService.hideLoading();
                this.commonService.presentToast(err.error?.message || 'Failed to reset payslip', 'danger');
              }
            });
          }
        }
      ]
    });
    await alert.present();
  }

  async downloadPayslip(event: Event, entry: any) {
    event.stopPropagation();
    this.payrollService.downloadPayslip(entry);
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

  get totalPayout() {
    return this.payrollData.reduce((sum, p) => sum + p.netSalary, 0);
  }

}
