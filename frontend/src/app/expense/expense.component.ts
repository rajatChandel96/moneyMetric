import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonRow, IonCol, IonBadge, IonCard, IonAvatar,
  IonModal, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonInput, IonSelect, IonSelectOption,
  IonIcon, IonLabel, IonChip, IonList, IonItem, IonThumbnail, IonFab, IonFabButton, IonSearchbar, IonDatetime,
  IonPopover, IonRefresher, IonRefresherContent
} from '@ionic/angular/standalone';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';
import { addIcons } from 'ionicons';
import { add, funnelOutline, chevronBackOutline, chevronForwardOutline, chevronUpOutline, chevronDownOutline, createOutline, trashOutline, walletOutline, personOutline, businessOutline, cardOutline, checkmarkCircle, closeCircle, timeOutline, syncOutline, checkmarkOutline, searchOutline, closeOutline, calendarOutline } from 'ionicons/icons';
import { Preferences } from '@capacitor/preferences';
import { CommonService } from '../services/common.service';
import { ExpenseService } from '../services/expense.service';
import { CategoryService } from '../services/category.service';
import { TeamService } from '../services/team.service';


@Component({
  selector: 'app-expense',
  templateUrl: './expense.component.html',
  styleUrls: ['./expense.component.scss'],
  imports: [IonContent, IonRow, IonCol, CommonModule, FormsModule, IonBadge, IonCard, IonAvatar,
    IonIcon, IonLabel, IonChip, IonModal, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonInput, IonSelect, IonSelectOption, IonList, IonItem, IonThumbnail, IonFab, IonFabButton, IonSearchbar,
    IonDatetime, IonPopover, IonRefresher, IonRefresherContent
  ]
})
export class ExpenseComponent implements OnInit, OnDestroy {

  private routerSub?: Subscription;

  selectedCategory: string = 'All';
  searchQuery: string = '';
  filterStatus: string = 'all';
  filterStartDate: string = '';
  filterEndDate: string = '';
  employees: any[] = [];
  selectedEmployee: string = 'all';
  tempSelectedEmployee: string = 'all';
  searchEmployeeQuery: string = '';

  currentMonth: number = new Date().getMonth();
  currentYear: number = new Date().getFullYear();
  months: any[] = [];
  selectedMonth: any = null;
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
    const current = new Date(this.currentYear, this.currentMonth, 1);
    const next = new Date(this.currentYear, this.currentMonth + 1, 1);
    return next <= now;
  }

  totalExpenses: number = 0;
  totalPaid: number = 0;
  totalUnpaid: number = 0;

  userRole: string = '';

  expenses: any[] = [];

  allCategories: any[] = [];
  filters: string[] = [];
  userName: string = '';
  expandedItemIds = new Set<number>();

  constructor(
    private router: Router,
    public common: CommonService,
    private expenseService: ExpenseService,
    private categoryService: CategoryService,
    private teamService: TeamService
  ) {
    addIcons({ add, funnelOutline, chevronBackOutline, chevronForwardOutline, chevronUpOutline, chevronDownOutline, createOutline, trashOutline, walletOutline, personOutline, businessOutline, cardOutline, checkmarkCircle, closeCircle, timeOutline, syncOutline, checkmarkOutline, searchOutline, closeOutline, calendarOutline });

    this.routerSub = this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      if (this.router.url.includes('/expense')) {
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

  toggleExpand(id: number) {
    if (this.expandedItemIds.has(id)) {
      this.expandedItemIds.delete(id);
    } else {
      this.expandedItemIds.add(id);
    }
  }

  isExpanded(id: number): boolean {
    return this.expandedItemIds.has(id);
  }

  async loadAllData() {
    const { value: role } = await Preferences.get({ key: 'userRole' });
    this.userRole = role || '';

    const { value: name } = await Preferences.get({ key: 'userName' });
    if (name) this.userName = name;

    this.fetchEmployees();
    this.loadExpenses();
    this.loadCategories();
  }

  fetchEmployees() {
    this.teamService.getTeamMembers().subscribe({
      next: (res) => {
        if (res.success) {
          this.employees = res.data.filter((emp: any) => emp.role && emp.role.toUpperCase() === 'EMPLOYEE' && emp.active);
        }
      },
      error: (err) => {
        console.error('Error fetching employees:', err);
      }
    });
  }

  changeMonth(delta: number) {
    const d = new Date(this.currentYear, this.currentMonth + delta, 1);
    this.currentMonth = d.getMonth();
    this.currentYear = d.getFullYear();
    this.loadExpenses();
  }

  onMonthPickerChange(event: any) {
    const d = new Date(event.detail.value);
    this.currentMonth = d.getMonth();
    this.currentYear = d.getFullYear();
    this.loadExpenses();
  }

  async loadExpenses(start?: string, end?: string) {
    this.common.showLoading('Loading expenses...');
    let userId = await this.common.getStorage('userId') || '';

    let startDate = start;
    let endDate = end;

    if (!startDate || !endDate) {
      // Calculate start and end dates for current month using local timezone
      const startDateObj = new Date(this.currentYear, this.currentMonth, 1);
      const endDateObj = new Date(this.currentYear, this.currentMonth + 1, 0);

      startDate = this.formatDate(startDateObj);
      endDate = this.formatDate(endDateObj);
    }

    if (this.userRole === 'Admin') {
      userId = this.selectedEmployee === 'all' ? null : this.selectedEmployee;
    }


    this.expenseService.getAllExpenses(startDate, endDate, userId).subscribe({
      next: (res) => {
        this.common.hideLoading();
        this.expenses = res.data;
        this.filteredExpenses;
      },
      error: (err) => {
        this.common.hideLoading();
        console.error('Error fetching expenses', err);
      }
    });
  }

  handleRefresh(event: any) {
    this.loadExpenses();
    setTimeout(() => {
      event.target.complete();
    }, 1500);
  }

  loadCategories() {
    this.categoryService.getCategories().subscribe({
      next: (res) => {
        this.allCategories = res.data;
        this.filters = res.data.map((c: any) => c.name);
      }
    });
  }

  getCategoryName(id: any): string {
    if (id === 'All') return 'All Categories';
    const cat = this.allCategories.find(c => String(c.id) === String(id));
    return cat ? cat.name : 'Unknown';
  }

  verifyExpense(item: any, status: 'APPROVED' | 'REJECTED') {
    this.common.showLoading('Updating status...');
    const request = status === 'APPROVED'
      ? this.expenseService.approveExpense(String(item.id))
      : this.expenseService.rejectExpense(String(item.id));

    request.subscribe({
      next: () => {
        this.common.hideLoading();
        this.common.presentToast(`Expense ${status.toLowerCase()} successfully`, 'success');
        this.loadExpenses();
      },
      error: (err) => {
        this.common.hideLoading();
        this.common.presentToast('Failed to update status', 'danger');
      }
    });
  }

  async deleteExpense(id: number) {
    const confirm = await this.common.presentAlert('Delete Expense', 'Are you sure you want to delete this expense?', [
      { text: 'Cancel', role: 'cancel' },
      {
        text: 'Delete',
        handler: () => {
          this.common.showLoading('Deleting...');
          this.expenseService.deleteExpense(String(id)).subscribe({
            next: () => {
              this.common.hideLoading();
              this.common.presentToast('Expense deleted', 'success');
              this.loadExpenses();
            },
            error: (err) => {
              this.common.hideLoading();
              this.common.presentToast('Failed to delete expense', 'danger');
            }
          });
        }
      }
    ]);
  }

  async editExpense(item: any) {
    await Preferences.set({ key: 'lastState', value: '/tabs/expense' });
    this.router.navigate(['/add-expense'], { state: { expenseId: item.id } });
  }

  isFilterVisible = true;
  lastScrollTop = 0;

  onContentScroll(event: any) {
    const scrollTop = event.detail.scrollTop;

    // Logic: Hide if scrolling down past 100px, Show if scrolling up
    if (scrollTop > this.lastScrollTop && scrollTop > 100) {
      this.isFilterVisible = false;
    } else if (scrollTop < this.lastScrollTop) {
      this.isFilterVisible = true;
    }

    this.lastScrollTop = scrollTop;
  }

  onSearchChange(event: any) {
    this.searchQuery = event.detail.value;
  }

  get filteredExpenses() {
    let filtered = this.expenses;

    // Search Filter
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      filtered = filtered.filter(e =>
        e.purpose.toLowerCase().includes(q) ||
        e.notes.toLowerCase().includes(q) ||
        (e.paymentTo && e.paymentTo.toLowerCase().includes(q))
      );
    }

    // Category Filter
    if (this.selectedCategory !== 'All') {
      filtered = filtered.filter(e => String(e.categoryId) === String(this.selectedCategory));
    }

    // Status Filter
    if (this.filterStatus !== 'all') {
      filtered = filtered.filter(e => e.paymentStatus.toLowerCase() === this.filterStatus.toLowerCase());
    }

    // Date Filter
    if (this.filterStartDate && this.filterEndDate) {
      const start = new Date(this.filterStartDate).getTime();
      const end = new Date(this.filterEndDate).getTime();
      filtered = filtered.filter(e => {
        const itemDate = new Date(e.expenseDate).getTime();
        return itemDate >= start && itemDate <= end;
      });
    }

    this.calculateTotals(filtered);
    return filtered;
  }

  calculateTotals(items: any[]) {
    this.totalExpenses = 0;
    this.totalPaid = 0;
    this.totalUnpaid = 0;

    items.forEach(item => {
      this.totalExpenses += item.amount;
      const status = String(item.paymentStatus).toLowerCase();
      if (status === 'paid') {
        this.totalPaid += item.amount;
      } else {
        this.totalUnpaid += item.amount;
      }
    });
  }

  setFilter(category: string) {
    this.selectedCategory = category;
  }

  tempStartDate: string = '';
  tempEndDate: string = '';
  tempStatus: string = 'all';
  tempCategory: string = 'All';
  isFilterModalOpen = false;

  onStartDateChange() {
    if (!this.tempStartDate) {
      this.tempEndDate = '';
    } else if (this.tempEndDate && this.tempEndDate < this.tempStartDate) {
      this.tempEndDate = this.tempStartDate;
    }
  }

  canDismiss = async (data?: any, role?: string) => {
    return role !== 'gesture';
  };

  activeSearchField: 'category' | 'employee' | null = null;
  searchCategoryQuery: string = '';

  toggleSearchField(field: 'category' | 'employee') {
    this.activeSearchField = this.activeSearchField === field ? null : field;
  }

  selectCategory(catId: string) {
    this.tempCategory = catId;
    this.activeSearchField = null;
    this.searchCategoryQuery = '';
  }

  getFilteredCategories(query: string): any[] {
    if (!query || query.trim() === '') {
      return this.allCategories;
    }
    const q = query.toLowerCase().trim();
    return this.allCategories.filter(c => c.name && c.name.toLowerCase().includes(q));
  }

  selectEmployee(empId: string) {
    this.tempSelectedEmployee = empId;
    this.activeSearchField = null;
    this.searchEmployeeQuery = '';
  }

  getFilteredEmployees(query: string): any[] {
    if (!query || query.trim() === '') {
      return this.employees;
    }
    const q = query.toLowerCase().trim();
    return this.employees.filter(e => e.name && e.name.toLowerCase().includes(q));
  }

  getEmployeeName(id: string): string {
    if (id === 'all') return 'All Staff Members';
    const emp = this.employees.find(e => String(e.id) === String(id));
    return emp ? emp.name : 'Unknown';
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.filterStartDate) count++;
    if (this.filterEndDate) count++;
    if (this.filterStatus !== 'all') count++;
    if (this.selectedCategory !== 'All') count++;
    if (this.selectedEmployee !== 'all') count++;
    return count;
  }

  openFilterModal() {
    this.tempStartDate = this.filterStartDate;
    this.tempEndDate = this.filterEndDate;
    this.tempStatus = this.filterStatus;
    this.tempCategory = this.selectedCategory;
    this.tempSelectedEmployee = this.selectedEmployee;
    this.activeSearchField = null;
    this.searchCategoryQuery = '';
    this.searchEmployeeQuery = '';
    this.isFilterModalOpen = true;
  }

  closeFilterModal() {
    this.isFilterModalOpen = false;
    this.activeSearchField = null;
    this.searchCategoryQuery = '';
    this.searchEmployeeQuery = '';
  }

  applyModalFilters() {
    this.filterStartDate = this.tempStartDate;
    this.filterEndDate = this.tempEndDate;
    this.filterStatus = this.tempStatus;
    this.selectedCategory = this.tempCategory;
    this.selectedEmployee = this.tempSelectedEmployee;

    // Fetch from API if date range is selected
    if (this.filterStartDate && this.filterEndDate) {
      this.loadExpenses(this.filterStartDate, this.filterEndDate);
    } else {
      this.loadExpenses();
    }
    this.closeFilterModal();
  }

  resetFilters() {
    this.tempStartDate = '';
    this.tempEndDate = '';
    this.tempStatus = 'all';
    this.tempCategory = 'All';
    this.tempSelectedEmployee = 'all';

    this.filterStartDate = '';
    this.filterEndDate = '';
    this.filterStatus = 'all';
    this.selectedCategory = 'All';
    this.selectedEmployee = 'all';

    this.loadExpenses();
    this.closeFilterModal();
  }

  async goToAddExpense() {
    await Preferences.set({ key: 'lastState', value: '/tabs/expense' });
    this.router.navigate(['/add-expense'])
  }

  getStatusColor(status: string) {
    switch (status) {
      case 'Paid': return 'success';
      case 'Unpaid': return 'warning';
      default: return 'success';
    }
  }
  async goToProfile() {
    await Preferences.set({ key: 'lastState', value: '/tabs/expense' });
    this.router.navigate(['/profile'])
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

}
