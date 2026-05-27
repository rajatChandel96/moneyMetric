import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonIcon, IonFab, IonFabButton, IonToolbar, IonHeader, IonButtons, IonAvatar,
  IonCard, IonCardContent, IonChip, IonList, IonItem, IonThumbnail, IonLabel,
  IonSearchbar, IonModal, IonDatetimeButton, IonDatetime, IonTitle, IonButton, IonBadge,
  IonSelect, IonSelectOption, IonInput, IonPopover
} from '@ionic/angular/standalone';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';
import { addIcons } from 'ionicons';
import { funnelOutline, calendarOutline, closeOutline, add, phonePortraitOutline, cardOutline, cashOutline, trendingUpOutline, notificationsOutline, chevronBackOutline, chevronForwardOutline, chevronUpOutline, chevronDownOutline, checkmarkOutline, searchOutline, closeCircle, syncOutline, createOutline } from 'ionicons/icons';
import { Preferences } from '@capacitor/preferences';
import { CommonService } from '../services/common.service';
import { IncomeService } from '../services/income.service';

@Component({
  selector: 'app-income',
  templateUrl: './income.component.html',
  styleUrls: ['./income.component.scss'],
  imports: [IonContent, IonIcon, CommonModule, FormsModule, IonToolbar, IonHeader, IonButtons, IonAvatar,
    IonCard, IonCardContent, IonChip, IonFab, IonFabButton, IonList, IonItem, IonThumbnail, IonLabel,
    IonSearchbar, IonModal, IonSelectOption, IonDatetimeButton, IonDatetime, IonTitle, IonButton, IonBadge, IonPopover
  ]
})
export class IncomeComponent implements OnInit, OnDestroy {

  private routerSub?: Subscription;

  activeFilter: string = 'month';

  searchQuery: string = '';
  isFilterModalOpen: boolean = false;

  filterStartDate: string = '';
  filterEndDate: string = '';
  filterStatus: string = 'all';

  tempStartDate: string = '';
  tempEndDate: string = '';
  tempStatus: string = 'all';

  onStartDateChange() {
    if (!this.tempStartDate) {
      this.tempEndDate = '';
    } else if (this.tempEndDate && this.tempEndDate < this.tempStartDate) {
      this.tempEndDate = this.tempStartDate;
    }
  }

  // Transaction Data including Date and Type
  allTransactions: any[] = [];

  displayedTransactions: any[] = [];

  totalIncome: number = 0;
  totalCollected: number = 0;
  totalDue: number = 0;
  currentRole: string = '';
  userName: string = '';
  userId: string = '';

  currentMonth: number = new Date().getMonth();
  currentYear: number = new Date().getFullYear();
  monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  get formattedMonthYear(): string {
    return `${this.monthNames[this.currentMonth]} ${this.currentYear}`;
  }

  get pickerDateString(): string {
    return `${this.currentYear}-${String(this.currentMonth + 1).padStart(2, '0')}-02T00:00:00`;
  }

  get maxDate(): string {
    return new Date().toLocaleString('sv-SE').replace(' ', 'T');
  }

  get canGoForward(): boolean {
    const now = new Date();
    const next = new Date(this.currentYear, this.currentMonth + 1, 1);
    return next <= now;
  }

  constructor(private router: Router, public common: CommonService, private incomeService: IncomeService) {
    addIcons({ funnelOutline, calendarOutline, closeOutline, add, phonePortraitOutline, cardOutline, cashOutline, trendingUpOutline, notificationsOutline, chevronBackOutline, chevronForwardOutline, chevronUpOutline, chevronDownOutline, checkmarkOutline, searchOutline, closeCircle, syncOutline, createOutline });

    this.routerSub = this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      if (this.router.url.includes('/income')) {
        this.loadAllData();
      }
    });
  }

  ngOnInit() {
  }

  ngOnDestroy() {
    if (this.routerSub) {
      this.routerSub.unsubscribe();
    }
  }

  setFilter(range: string) {
    this.activeFilter = range;
    // Real app would filter data by date range here
    this.filterTransactions();
  }

  async loadAllData() {
    const { value: role } = await Preferences.get({ key: 'userRole' });
    this.currentRole = role || 'Admin';
    const { value: name } = await Preferences.get({ key: 'userName' });
    if (name) this.userName = name;
    const { value: uid } = await Preferences.get({ key: 'userId' });
    this.userId = uid || '';
    this.fetchIncome();
  }

  fetchIncome() {
    this.common.showLoading();
    let startDate = this.filterStartDate;
    let endDate = this.filterEndDate;

    if (!startDate || !endDate) {
      const startDateObj = new Date(this.currentYear, this.currentMonth, 1);
      const endDateObj = new Date(this.currentYear, this.currentMonth + 1, 0);

      startDate = this.formatDate(startDateObj);
      endDate = this.formatDate(endDateObj);
    }

    const userIdToSend = this.currentRole.toLowerCase() !== 'admin' ? this.userId : undefined;

    this.incomeService.getAllIncome(startDate, endDate, userIdToSend).subscribe({
      next: (res: any) => {
        this.common.hideLoading();
        this.allTransactions = res.data || [];
        this.filterTransactions();
      },
      error: (err: any) => {
        this.common.hideLoading();
        this.common.presentToast('Failed to fetch income data', 'danger');
        console.error(err);
      }
    });
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  changeMonth(delta: number) {
    const d = new Date(this.currentYear, this.currentMonth + delta, 1);
    this.currentMonth = d.getMonth();
    this.currentYear = d.getFullYear();
    this.fetchIncome();
  }

  onMonthPickerChange(event: any) {
    const d = new Date(event.detail.value);
    this.currentMonth = d.getMonth();
    this.currentYear = d.getFullYear();
    this.fetchIncome();
  }

  onSearchChange(event: any) {
    this.searchQuery = event.detail.value;
    this.filterTransactions();
  }

  filterTransactions() {
    this.displayedTransactions = this.allTransactions.filter(item => {
      // Search
      const matchesSearch = (item.clientName?.toLowerCase() || '').includes(this.searchQuery.toLowerCase()) ||
        (item.loanType?.toLowerCase() || '').includes(this.searchQuery.toLowerCase());

      // Date Range
      let matchesDate = true;
      if (this.filterStartDate && this.filterEndDate) {
        const itemDate = new Date(item.paymentDate || item.disbursedDate || item.createdAt).getTime();
        const start = new Date(this.filterStartDate).getTime();
        const end = new Date(this.filterEndDate).getTime();
        matchesDate = itemDate >= start && itemDate <= end;
      }

      // Status Filter
      let matchesStatus = true;
      const due = Number(item.dueAmount) || 0;
      if (this.filterStatus === 'paid') {
        matchesStatus = due === 0;
      } else if (this.filterStatus === 'due') {
        matchesStatus = due > 0;
      }

      return matchesSearch && matchesDate && matchesStatus;
    });
    this.calculateTotals();
  }

  calculateTotals() {
    this.totalCollected = 0;
    this.totalDue = 0;
    this.totalIncome = 0;

    this.displayedTransactions.forEach(item => {
      // Handle amount
      const paid = Number(item.paidAmount) || 0;
      const due = Number(item.dueAmount) || 0;
      const total = Number(item.totalAmount) || 0;

      this.totalCollected += paid;
      this.totalDue += due;
      this.totalIncome += total;
    });
  }

  hasDue(item: any): boolean {
    const due = Number(item.dueAmount) || 0;
    return due > 0;
  }

  sendReminder(item: any) {
    // Logic to send reminder
    alert(`Reminder sent to ${item.clientName} for due amount ₹${item.dueAmount} `);
  }

  openFilterModal() {
    this.tempStartDate = this.filterStartDate;
    this.tempEndDate = this.filterEndDate;
    this.tempStatus = this.filterStatus;
    this.isFilterModalOpen = true;
  }

  closeFilterModal() {
    this.isFilterModalOpen = false;
  }

  applyFilters() {
    this.filterStartDate = this.tempStartDate;
    this.filterEndDate = this.tempEndDate;
    this.filterStatus = this.tempStatus;

    if (this.filterStartDate || this.filterEndDate) {
      this.fetchIncome();
    } else {
      this.filterTransactions();
    }

    this.closeFilterModal();
  }

  resetFilters() {
    this.tempStartDate = '';
    this.tempEndDate = '';
    this.tempStatus = 'all';
    this.applyFilters();
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.filterStartDate) count++;
    if (this.filterEndDate) count++;
    if (this.filterStatus !== 'all') count++;
    return count;
  }

  async goToAddIncome() {
    await Preferences.set({ key: 'lastState', value: '/tabs/income' });
    this.router.navigate(['/add-income'])
  }

  async goToEditIncome(item: any) {
    await Preferences.set({ key: 'lastState', value: '/tabs/income' });
    this.router.navigate(['/add-income'], { state: { income: item } });
  }

  async goToProfile() {
    await Preferences.set({ key: 'lastState', value: '/tabs/income' });
    this.router.navigate(['/profile'])
  }

}
