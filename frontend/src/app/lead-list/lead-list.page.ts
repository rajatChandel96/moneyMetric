import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonList,
  IonButtons, IonBackButton, IonCard, IonItem, IonLabel, IonIcon, IonSearchbar, IonChip, IonAvatar, IonBadge, IonSelect, IonSelectOption
} from '@ionic/angular/standalone';
import { Router, ActivatedRoute } from '@angular/router';
import { Preferences } from '@capacitor/preferences';

import { LeadService } from '../services/lead.service';
import { CommonService } from '../services/common.service';

@Component({
  selector: 'app-lead-list',
  templateUrl: './lead-list.page.html',
  styleUrls: ['./lead-list.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonList, IonTitle, IonToolbar, CommonModule, FormsModule, IonButtons, IonBackButton, IonCard, IonItem, IonLabel, IonIcon, IonSearchbar, IonChip, IonAvatar, IonBadge, IonSelect, IonSelectOption]
})
export class LeadListPage implements OnInit {

  leads: any[] = [];
  currentUserRole: string = 'Admin';
  userId: string | null = null;
  userName: string = 'Connector';
  userInitials: string = 'C';
  totalLeads: number = 0;
  formattedDisbursed: string = '₹0';

  searchQuery: string = '';
  selectedStatus: string = 'All';

  statuses = [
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
  ];

  get filteredLeads() {
    return this.leads.filter(lead => {
      // Filter by search query
      const matchesSearch = !this.searchQuery || 
        (lead.customerName && lead.customerName.toLowerCase().includes(this.searchQuery.toLowerCase())) ||
        (lead.loanType && lead.loanType.toLowerCase().includes(this.searchQuery.toLowerCase()));
      
      // Filter by status
      let matchesStatus = true;
      if (this.selectedStatus !== 'All') {
        const leadStatus = lead.status ? lead.status.toUpperCase() : '';
        matchesStatus = leadStatus === this.selectedStatus.toUpperCase();
      }

      return matchesSearch && matchesStatus;
    });
  }

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private leadService: LeadService,
    private common: CommonService
  ) { }

  async ngOnInit() {
    const { value: role } = await Preferences.get({ key: 'userRole' });
    this.currentUserRole = role || 'Admin';

    this.route.queryParams.subscribe(params => {
      this.userId = params['userId'] || null;
      this.userName = params['userName'] || 'Connector';
      this.userInitials = this.getInitials(this.userName);
      this.fetchLeads();
    });
  }

  async fetchLeads() {
    await this.common.showLoading('Fetching leads...');
    this.leadService.getLeads(this.userId || undefined).subscribe({
      next: (response) => {
        this.common.hideLoading();
        if (response.success) {
          this.leads = response.data.map((lead: any) => {
            let formattedLoanAmount = '';
            if (lead.loanAmount !== undefined && lead.loanAmount !== null && lead.loanAmount !== '') {
              const numericLoan = parseFloat(lead.loanAmount.toString().replace(/[^\d.]/g, ''));
              if (!isNaN(numericLoan) && numericLoan > 0) {
                formattedLoanAmount = '₹' + numericLoan.toLocaleString('en-IN');
              }
            }

            let formattedDisbursedAmount = '';
            if (lead.disbursedAmount !== undefined && lead.disbursedAmount !== null && lead.disbursedAmount !== '') {
              const numericDisbursed = parseFloat(lead.disbursedAmount.toString().replace(/[^\d.]/g, ''));
              if (!isNaN(numericDisbursed) && numericDisbursed > 0) {
                formattedDisbursedAmount = '₹' + numericDisbursed.toLocaleString('en-IN');
              }
            }

            return {
              ...lead,
              statusClass: this.getStatusClass(lead.status),
              initials: this.getInitials(lead.customerName),
              formattedLoanAmount,
              formattedDisbursedAmount,
              isCreatedByUser: lead.createdBy && String(lead.createdBy) === String(this.userId),
              isAssignedToUser: lead.assignedEmployeeId && String(lead.assignedEmployeeId) === String(this.userId)
            };
          });
          this.calculateStats();
        } else {
          this.common.presentToast(response.message || 'Failed to fetch leads', 'danger');
        }
      },
      error: (err) => {
        this.common.hideLoading();
        console.error('Error fetching leads:', err);
        this.common.presentToast(err.error?.message || 'Error fetching leads', 'danger');
      }
    });
  }

  calculateStats() {
    this.totalLeads = this.leads.length;
    let disbursed = 0;
    this.leads.forEach(lead => {
      if (lead.status && (lead.status.toLowerCase() === 'disbursed' || lead.status.toLowerCase() === 'sanction' || lead.status.toLowerCase() === 'completed')) {
        const amt = parseFloat(lead.disbursedAmount?.toString().replace(/[^\d.]/g, '') || '0');
        disbursed += amt;
      }
    });
    this.formattedDisbursed = this.formatCurrency(disbursed);
  }

  formatCurrency(amount: number): string {
    if (amount >= 10000000) {
      return '₹' + (amount / 10000000).toFixed(2) + 'Cr';
    } else if (amount >= 100000) {
      return '₹' + (amount / 100000).toFixed(2) + 'L';
    } else if (amount >= 1000) {
      return '₹' + (amount / 1000).toFixed(2) + 'K';
    } else {
      return '₹' + amount.toString();
    }
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length > 1) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  getStatusClass(status: string): string {
    switch (status?.toLowerCase()) {
      case 'approved': return 'status-converted';
      case 'pending': return 'status-in-progress';
      case 'rejected': return 'status-lost';
      default: return 'status-in-progress';
    }
  }

  async back() {
    var lastState = await Preferences.get({ key: 'lastState' })
    this.router.navigate([lastState.value])
  }

  async viewDetailedLead(lead: any) {
    let url = '/lead-list';
    if (this.userId) {
      url += `?userId=${this.userId}&userName=${encodeURIComponent(this.userName)}`;
    }
    await Preferences.set({ key: 'lastStateLead', value: url });
    this.router.navigate(['/view-detailed-lead', lead.id])
  }

}
