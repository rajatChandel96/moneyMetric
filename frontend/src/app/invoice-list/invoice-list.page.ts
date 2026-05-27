import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
  IonRefresher, IonRefresherContent, IonList, IonItem, IonLabel, IonNote,
  IonBadge, IonFab, IonFabButton, IonIcon, IonSearchbar, IonSegment, IonSegmentButton,
  IonAvatar, IonChip, IonModal, IonButton, IonDatetime, IonDatetimeButton, IonSelect, IonSelectOption,
  IonCard,
  IonCol,
  IonRow,
  IonGrid,
  IonCardContent,
  IonInput,
  AlertController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add, eyeOutline, cloudDownloadOutline, documentTextOutline, funnelOutline, calendarOutline, closeOutline, notificationsOutline, documentsOutline, calendarClearOutline, briefcaseOutline, personCircleOutline, documentText, shareOutline, chevronForwardOutline, calendarClear, documents, briefcase, personCircle, share, notifications, chevronForward, chevronBackOutline, walletOutline, businessOutline, chevronDownOutline, createOutline, trashOutline, personOutline, logoWhatsapp, chevronUpOutline, checkmarkOutline, searchOutline, closeCircle, syncOutline } from 'ionicons/icons';
import { Preferences } from '@capacitor/preferences';
import { InvoiceService } from '../services/invoice.service';
import { CommonService } from '../services/common.service';
import { TeamService } from '../services/team.service';

@Component({
  selector: 'app-invoice-list',
  templateUrl: './invoice-list.page.html',
  styleUrls: ['./invoice-list.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule, IonCard, IonCol, IonRow, IonGrid, IonCardContent,
    IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
    IonRefresher, IonRefresherContent, IonList, IonItem, IonLabel, IonNote,
    IonBadge, IonFab, IonFabButton, IonIcon, IonSearchbar, IonSegment, IonSegmentButton,
    IonAvatar, IonChip, IonModal, IonButton, IonDatetime, IonDatetimeButton, IonSelect, IonSelectOption, IonInput
  ]
})
export class InvoiceListPage {
  @ViewChild('previewModal') previewModal!: IonModal;

  currentUserId: string = '1'; // Mocking logged-in user as Rajesh (ID: 1)
  segmentValue: string = 'self';

  selectedEmployee: string = 'all';
  searchQuery: string = '';

  isFilterModalOpen = false;

  canDismiss = async (data?: any, role?: string) => {
    return role !== 'gesture';
  };
  filterStartDate: string = '';
  filterEndDate: string = '';

  // Temp vars for modal
  tempSelectedEmployee: string = 'all';
  tempStartDate: string = '';
  tempEndDate: string = '';

  activeSearchField: 'employee' | null = null;
  searchEmployeeQuery: string = '';

  get activeFiltersCount(): number {
    let count = 0;
    if (this.selectedEmployee !== 'all') count++;
    if (this.filterStartDate) count++;
    if (this.filterEndDate) count++;
    return count;
  }

  allInvoices: any[] = [];
  employees: any[] = [];

  displayedInvoices = [...this.allInvoices];

  isPreviewOpen = false;
  selectedInvoice: any = null;

  currentDate = new Date();
  currentMonthName = '';
  currentStartDate = '';
  currentEndDate = '';
  pickerDateString = (() => {
    const d = new Date();
    return new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString();
  })();

  constructor(
    private router: Router,
    private invoiceService: InvoiceService,
    public common: CommonService,
    private teamService: TeamService,
    private alertCtrl: AlertController
  ) {
    addIcons({
      add, eyeOutline, cloudDownloadOutline, documentTextOutline, funnelOutline, calendarOutline, closeOutline,
      notificationsOutline, documentsOutline, calendarClearOutline, briefcaseOutline, personCircleOutline,
      documentText, shareOutline, chevronForwardOutline, calendarClear, documents, briefcase,
      personCircle, share, notifications, chevronForward, chevronBackOutline, walletOutline, businessOutline,
      chevronDownOutline, createOutline, trashOutline, personOutline, logoWhatsapp,
      chevronUpOutline, checkmarkOutline, searchOutline, closeCircle, syncOutline
    });
  }

  currentUserRole: string = 'Employee'; // Default to Member for this requirement

  async ionViewWillEnter() {
    // Get current user from storage
    const { value: userId } = await Preferences.get({ key: 'userId' });
    if (userId) { this.currentUserId = userId; }
    const { value: userRole } = await Preferences.get({ key: 'userRole' });
    if (userRole) {
      this.currentUserRole = userRole;
    }

    if (this.currentUserRole === 'Employee') {
      this.segmentValue = 'self';
    }
    this.fetchEmployees();
    this.updateMonth();
  }

  fetchEmployees() {
    this.teamService.getTeamMembers().subscribe({
      next: (res) => {
        if (res.success) {
          this.employees = res.data.filter((emp: any) => emp.role === 'EMPLOYEE');
        }
      },
      error: (err) => {
        console.error('Error fetching employees:', err);
      }
    });
  }

  updateMonth() {
    this.currentMonthName = this.currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();

    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0);

    const pad = (n: number) => n < 10 ? '0' + n : n;

    this.currentStartDate = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
    this.currentEndDate = `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;

    // Update picker string for two-way sync
    const d = this.currentDate;
    this.pickerDateString = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString();

    this.refreshInvoices();
  }

  onMonthPickerChange(event: any) {
    if (event.detail.value) {
      this.currentDate = new Date(event.detail.value);
      this.updateMonth();
    }
  }

  refreshInvoices() {
    this.invoiceService.getInvoices(this.currentStartDate, this.currentEndDate).subscribe({
      next: (res) => {
        if (res.success) {
          this.allInvoices = res.data;
          this.filterInvoices();
        }
      },
      error: (err) => {
        console.error('Error fetching invoices:', err);
      }
    });
  }

  segmentChanged(event: any) {
    this.segmentValue = event.detail.value;
    this.selectedEmployee = 'all'; // Reset employee filter when switching tabs
    this.filterInvoices();
  }

  filterInvoices() {
    this.displayedInvoices = this.allInvoices.filter(inv => {
      // 0. Role Check: If Member, ONLY show self, ignore segment selection just in case
      if (this.currentUserRole === 'Employee') {
        // Strictly enforce self check with createdBy
        if (inv.createdBy !== this.currentUserId) return false;
      } else {
        // Admin/Staff logic with segments
        // 1. Segment Filter (Self vs Team)
        if (this.segmentValue === 'self') {
          if (inv.createdBy !== this.currentUserId) return false;
        } else {
          if (inv.createdBy === this.currentUserId) return false;
        }
      }

      // 2. Employee specific filter (only relevant in Team view)
      // If Member, selectedEmployee is always 'all' (hidden)
      const matchesEmployee = this.selectedEmployee === 'all' || inv.createdBy === this.selectedEmployee;

      // 3. Search Filter
      const matchesSearch = (inv.customerName || '').toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        (inv.invoiceNumber || '').toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        // Allow searching by employee name in Team view
        (this.segmentValue === 'team' && (inv.createdByName || '').toLowerCase().includes(this.searchQuery.toLowerCase()));

      // 4. Date Range Filter
      let matchesDate = true;
      if (this.filterStartDate && this.filterEndDate) {
        const invDate = new Date(inv.invoiceDate).getTime();
        const start = new Date(this.filterStartDate).getTime();
        const end = new Date(this.filterEndDate).getTime();
        matchesDate = invDate >= start && invDate <= end;
      }

      return matchesEmployee && matchesSearch && matchesDate;
    });
  }

  openFilterModal() {
    this.tempSelectedEmployee = this.selectedEmployee;
    this.tempStartDate = this.filterStartDate;
    this.tempEndDate = this.filterEndDate;
    this.activeSearchField = null;
    this.searchEmployeeQuery = '';
    this.isFilterModalOpen = true;
  }

  closeFilterModal() {
    this.isFilterModalOpen = false;
    this.activeSearchField = null;
    this.searchEmployeeQuery = '';
  }

  applyFilters() {
    this.selectedEmployee = this.tempSelectedEmployee;
    this.filterStartDate = this.tempStartDate;
    this.filterEndDate = this.tempEndDate;
    this.filterInvoices();
    this.closeFilterModal();
  }

  resetFilters() {
    this.tempSelectedEmployee = 'all';
    this.tempStartDate = '';
    this.tempEndDate = '';
    this.applyFilters();
  }

  toggleSearchField(field: 'employee') {
    this.activeSearchField = this.activeSearchField === field ? null : field;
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

  onSearchChange(event: any) {
    this.searchQuery = event.detail.value;
    this.filterInvoices();
  }

  openCreateInvoice() {
    this.router.navigate(['/create-invoice']);
  }

  editInvoice(invoice: any) {
    this.isPreviewOpen = false;
    if (this.previewModal) {
      this.previewModal.dismiss();
    }
    this.router.navigate(['/create-invoice'], { state: { invoice } });
  }

  async deleteInvoice(invoice: any) {
    const alert = await this.alertCtrl.create({
      header: 'Delete Invoice',
      message: `Are you sure you want to delete the record for ${invoice.customerName}? This cannot be undone.`,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Delete',
          role: 'destructive',
          handler: async () => {
            const loading = await this.common.showLoading('Deleting...');
            this.invoiceService.deleteInvoice(invoice.id).subscribe({
              next: (res) => {
                this.common.hideLoading();
                if (res.success) {
                  this.common.presentToast('Invoice deleted', 'success');
                  this.closePreview();
                  this.allInvoices = this.allInvoices.filter((i: any) => i.id !== invoice.id);
                  this.displayedInvoices = this.displayedInvoices.filter((i: any) => i.id !== invoice.id);
                } else {
                  this.common.presentToast(res.message || 'Failed to delete', 'danger');
                }
              },
              error: () => {
                this.common.hideLoading();
                this.common.presentToast('Error deleting invoice', 'danger');
              }
            });
          }
        }
      ]
    });
    await alert.present();
  }

  openPreview(invoice: any) {
    this.selectedInvoice = invoice;
    this.isPreviewOpen = true;
  }

  closePreview() {
    this.isPreviewOpen = false;
    this.selectedInvoice = null;
  }

  downloadPDF(invoice: any) {
    this.invoiceService.generateInvoicePDF(invoice);
  }

  async openWhatsapp(invoice: any) {
    if (invoice.customerMobile) {
      const message = `Hello ${invoice.customerName}, attached is your invoice for ${invoice.productType}.`;
      const url = `https://wa.me/91${invoice.customerMobile}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank');
    }
  }

  doRefresh(event: any) {
    this.fetchEmployees();
    this.invoiceService.getInvoices(this.currentStartDate, this.currentEndDate).subscribe({
      next: (res) => {
        if (res.success) {
          this.allInvoices = res.data;
          this.filterInvoices();
        }
        event.target.complete();
      },
      error: (err) => {
        console.error('Refresh error:', err);
        event.target.complete();
      }
    });
  }
}
