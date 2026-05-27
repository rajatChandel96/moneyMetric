import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonButtons, IonAvatar,
  IonSearchbar, IonIcon, IonChip, IonCard, IonItem, IonLabel, IonButton, IonBadge, IonFab, IonFabButton,
  IonModal, IonList, IonSelect, IonSelectOption, IonInput, IonTitle, IonDatetime, IonSegment, IonSegmentButton, IonRefresher, IonRefresherContent, AlertController
} from '@ionic/angular/standalone';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { addIcons } from 'ionicons';
import { add, callOutline, mailOutline, chevronForwardOutline, filterOutline, funnelOutline, calendarOutline, closeOutline, personAddOutline, briefcaseOutline, syncOutline, personOutline, alertCircleOutline, chevronDownOutline, chevronUpOutline, checkmarkOutline, searchOutline, closeCircle } from 'ionicons/icons';
import { Preferences } from '@capacitor/preferences';
import { CommonService } from '../services/common.service';
import { LeadService } from '../services/lead.service';
import { TeamService } from '../services/team.service';

@Component({
  selector: 'app-lead',
  templateUrl: './lead.component.html',
  styleUrls: ['./lead.component.scss'],
  imports: [IonContent, IonHeader, IonToolbar, CommonModule, FormsModule, IonButtons, IonAvatar,
    IonSearchbar, IonIcon, IonChip, IonCard, IonItem, IonLabel, IonButton, IonBadge, IonFab, IonFabButton,
    IonModal, IonList, IonSelect, IonSelectOption, IonInput, IonTitle, IonDatetime, IonSegment, IonSegmentButton, IonRefresher, IonRefresherContent
  ]
})
export class LeadComponent implements OnInit {

  employees: any[] = [];

  status = [
    { value: 'NEW', name: 'New' },
    { value: 'IN_PROGRESS', name: 'In Progress' },
    { value: 'QUALIFIED', name: 'Qualified' },
    { value: 'SANCTION', name: 'Sanction' },
    { value: 'APPROVED', name: 'Approved' },
    { value: 'CONVERTED', name: 'Converted' },
    { value: 'DISBURSED', name: 'Disbursed' },
    { value: 'REJECTED', name: 'Reject' },
    { value: 'LOSS', name: 'Loss' },
    { value: 'COMPLETED', name: 'Completed' }
  ]

  leads: any[] = [];
  searchQuery: string = '';

  activeFilter: string = 'All Leads'; // Quick Status Filter Chip
  filters: string[] = ['All Leads', 'NEW', 'IN_PROGRESS', 'QUALIFIED', 'SANCTION', 'APPROVED', 'CONVERTED', 'DISBURSED', 'REJECTED', 'LOSS', 'COMPLETED'];

  isFilterModalOpen = false;

  canDismiss = async (data?: any, role?: string) => {
    return role !== 'gesture';
  };

  // Applied filters
  filterCreatedBy: string = 'all';
  filterAssignedTo: string = 'all';
  filterStatus: string = 'all';

  // Temp vars for modal
  tempCreatedBy: string = 'all';
  tempAssignedTo: string = 'all';
  tempStatus: string = 'all';
  currentUserRole: string = 'Admin';
  userName: string = '';
  currentUserId: string = '';
  selectedView: string = 'mine'; // 'mine' or 'employee'

  // State variables for search-and-select panels in filter modal
  activeSearchField: 'createdBy' | 'assignedTo' | null = null;
  searchCreatedByQuery: string = '';
  searchAssignedToQuery: string = '';
  constructor(private router: Router, public common: CommonService, private alertCtrl: AlertController, private leadService: LeadService, private teamService: TeamService) {
    addIcons({ add, callOutline, mailOutline, chevronForwardOutline, filterOutline, funnelOutline, calendarOutline, closeOutline, personAddOutline, briefcaseOutline, syncOutline, personOutline, alertCircleOutline, chevronDownOutline, chevronUpOutline, checkmarkOutline, searchOutline, closeCircle });

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      if (this.router.url.includes('/lead')) {
        this.loadData();
      }
    });
  }

  ngOnInit() {
    // this.loadData();
  }

  async loadData() {
    const { value: role } = await Preferences.get({ key: 'userRole' });
    this.currentUserRole = role || 'Admin';
    const { value: name } = await Preferences.get({ key: 'userName' });
    if (name) this.userName = name;
    const { value: userId } = await Preferences.get({ key: 'userId' });
    this.currentUserId = userId || '1'; // Defaulting to '1' for mock if not found

    this.fetchEmployees();
    this.fetchLeads();
  }

  fetchEmployees() {
    this.teamService.getTeamMembers().subscribe({
      next: (res) => {
        if (res && res.success) {
          this.employees = res.data.filter((emp: any) =>
            emp.active === true &&
            emp.role &&
            emp.role.toLowerCase() === 'employee'
          );
        }
      },
      error: (err) => {
        console.error('Fetch Employees Error:', err);
      }
    });
  }

  fetchLeads(event?: any) {
    if (!event) this.common.showLoading();
    this.leadService.getLeads().subscribe({
      next: (res) => {
        if (!event) this.common.hideLoading();
        if (res && res.data) {
          this.leads = res.data.map((lead: any) => ({
            ...lead,
            statusClass: this.getStatusClass(lead.status),
            // Ensure date is in a format the filter can handle
            date: lead.createdAt || new Date().toISOString()
          }));
        }
        if (event) event.target.complete();
      },
      error: (err) => {
        if (!event) this.common.hideLoading();
        if (event) event.target.complete();
        this.common.presentToast('Failed to fetch leads', 'danger');
        console.error('Fetch Leads Error:', err);
      }
    });
  }

  doRefresh(event: any) {
    this.fetchLeads(event);
  }

  getStatusClass(status: string): string {
    const s = status ? status.toLowerCase() : '';
    if (s.includes('new')) return 'status-new';
    if (s.includes('progress')) return 'status-in-progress';
    if (s.includes('qualif')) return 'status-qualified';
    if (s.includes('sanct')) return 'status-sanction';
    if (s.includes('approv')) return 'status-approved';
    if (s.includes('convert')) return 'status-converted';
    if (s.includes('disburs')) return 'status-disbursed';
    if (s.includes('reject')) return 'status-reject';
    if (s.includes('loss') || s.includes('lost')) return 'status-lost';
    if (s.includes('complet')) return 'status-completed';
    return 'status-new';
  }

  get filteredLeads() {
    return this.leads.filter(lead => {
      // 0. View Toggle Filter (Admin only)
      if (this.currentUserRole === 'Admin') {
        const s = lead.status ? lead.status.toLowerCase() : '';
        const isEmpStatus = s.includes('new') || s.includes('progress') || s.includes('loss') || s.includes('lost');
        const isNewUnassigned = s.includes('new') && !lead.assignedEmployeeId;

        if (this.selectedView === 'mine') {
          if (isEmpStatus && !isNewUnassigned) return false;
        } else if (this.selectedView === 'employee') {
          if (!isEmpStatus || isNewUnassigned) return false;
        }
      } else {
        // Employee logic: Only see leads created by or assigned to them
        if (lead.createdBy != this.currentUserId && lead.assignedEmployeeId != this.currentUserId) {
          return false;
        }
      }

      // 1. Quick Chip Status Filter
      if (this.activeFilter !== 'All Leads') {
        const leadS = (lead.status || '').toUpperCase().replace(/_/g, ' ');
        const filterS = this.activeFilter.toUpperCase().replace(/_/g, ' ');
        if (leadS !== filterS) {
          return false;
        }
      }

      // 2. Created By Filter
      if (this.filterCreatedBy !== 'all' && String(lead.createdBy) !== String(this.filterCreatedBy)) {
        return false;
      }

      // 2b. Assigned To Filter
      if (this.filterAssignedTo !== 'all' && String(lead.assignedEmployeeId) !== String(this.filterAssignedTo)) {
        return false;
      }

      // 3. Status Filter
      if (this.filterStatus !== 'all') {
        const leadS = (lead.status || '').toUpperCase().replace(/_/g, ' ');
        const filterS = this.filterStatus.toUpperCase().replace(/_/g, ' ');
        if (leadS !== filterS) {
          return false;
        }
      }

      // 4. Search Query Filter
      if (this.searchQuery && this.searchQuery.trim() !== '') {
        const query = this.searchQuery.toLowerCase().trim();
        const customerName = (lead.customerName || '').toLowerCase();
        const loanType = (lead.loanType || '').toLowerCase();
        const customerMobile = (lead.customerMobile || '').toLowerCase();

        if (!customerName.includes(query) && !loanType.includes(query) && !customerMobile.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }

  openFilterModal() {
    this.tempCreatedBy = this.filterCreatedBy;
    this.tempAssignedTo = this.filterAssignedTo;
    this.tempStatus = this.filterStatus;
    this.activeSearchField = null;
    this.searchCreatedByQuery = '';
    this.searchAssignedToQuery = '';
    this.isFilterModalOpen = true;
  }

  closeFilterModal() {
    this.isFilterModalOpen = false;
    this.activeSearchField = null;
    this.searchCreatedByQuery = '';
    this.searchAssignedToQuery = '';
  }

  applyFilters() {
    this.filterCreatedBy = this.tempCreatedBy;
    this.filterAssignedTo = this.tempAssignedTo;
    this.filterStatus = this.tempStatus;
    this.closeFilterModal();
  }

  resetFilters() {
    this.tempCreatedBy = 'all';
    this.tempAssignedTo = 'all';
    this.tempStatus = 'all';
    this.searchQuery = '';
    this.activeSearchField = null;
    this.searchCreatedByQuery = '';
    this.searchAssignedToQuery = '';
    this.applyFilters();
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.filterCreatedBy !== 'all') count++;
    if (this.filterAssignedTo !== 'all') count++;
    if (this.filterStatus !== 'all') count++;
    return count;
  }

  getEmployeeName(id: string): string {
    if (id === 'all') return 'All Employees';
    const emp = this.employees.find(e => String(e.id) === String(id));
    return emp ? emp.name : 'Unknown';
  }

  toggleSearchField(field: 'createdBy' | 'assignedTo') {
    this.activeSearchField = this.activeSearchField === field ? null : field;
  }

  selectCreator(empId: string) {
    this.tempCreatedBy = empId;
    this.activeSearchField = null;
    this.searchCreatedByQuery = '';
  }

  selectAssignee(empId: string) {
    this.tempAssignedTo = empId;
    this.activeSearchField = null;
    this.searchAssignedToQuery = '';
  }

  getFilteredEmployees(query: string): any[] {
    if (!query || query.trim() === '') {
      return this.employees;
    }
    const q = query.toLowerCase().trim();
    return this.employees.filter(e => e.name && e.name.toLowerCase().includes(q));
  }

  async goToProfile() {
    await Preferences.set({ key: 'lastState', value: '/tabs/lead' });
    this.router.navigate(['/profile'])
  }

  setActiveFilter(filter: string) {
    this.activeFilter = filter;
  }

  async goToAddLead() {
    await Preferences.set({ key: 'lastState', value: '/tabs/lead' });
    this.router.navigate(['/add-lead'])
  }

  async viewDetailedLead(leadId: string) {
    await Preferences.set({ key: 'lastStateLead', value: '/tabs/lead' });
    this.router.navigate(['/view-detailed-lead', leadId])
  }

  async reassignLead(lead: any) {
    const hasAssigned = !!lead.assignedEmployeeName;
    const leadName = lead.customerName;
    const confirm = await this.alertCtrl.create({
      header: hasAssigned ? 'Re-assign Lead' : 'Assign Lead',
      message: hasAssigned
        ? `Are you sure you want to re-assign ${leadName} to another employee?`
        : `Are you sure you want to assign ${leadName} to an employee?`,
      mode: 'ios',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: hasAssigned ? 'Yes, Re-assign' : 'Yes, Assign',
          handler: () => {
            this.showEmployeeSelection(lead);
          }
        }
      ]
    });

    await confirm.present();
  }

  async showEmployeeSelection(lead: any) {
    const hasAssigned = !!lead.assignedEmployeeName;
    const alert = await this.alertCtrl.create({
      header: hasAssigned ? 'Select Employee' : 'Select Employee',
      mode: 'ios',
      inputs: this.employees.map(emp => ({
        type: 'radio',
        label: emp.name,
        value: emp.id,
        checked: String(lead.createdBy) === String(emp.id)
      })),
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: hasAssigned ? 'Re-assign' : 'Assign',
          handler: (employeeId) => {
            if (employeeId) {
              this.performAssignment(lead, employeeId);
            }
          }
        }
      ]
    });

    await alert.present();
  }

  async performAssignment(lead: any, employeeId: string) {
    const hasAssigned = !!lead.assignedEmployeeName;
    this.common.showLoading(hasAssigned ? 'Re-assigning lead...' : 'Assigning lead...');
    this.leadService.assignLead(lead.id, { assignedToUserId: employeeId }).subscribe({
      next: (res) => {
        this.common.hideLoading();
        if (res && res.success) {
          const employee = this.employees.find(e => String(e.id) === String(employeeId));
          this.common.presentToast(`Lead successfully ${hasAssigned ? 're-assigned' : 'assigned'} to ${employee?.name || 'Selected Employee'}`, 'success');
          this.fetchLeads(); // Refresh the list
        }
      },
      error: (err) => {
        this.common.hideLoading();
        console.error('Assignment Error:', err);
        this.common.presentToast(err.error?.message || `Failed to ${hasAssigned ? 're-assign' : 'assign'} lead`, 'danger');
      }
    });
  }

  toggleExpand(lead: any) {
    lead.isExpanded = !lead.isExpanded;
  }

  truncateName(name: string, limit: number = 18): string {
    if (!name) return '';
    return name.length > limit ? name.slice(0, limit) + '...' : name;
  }

}
