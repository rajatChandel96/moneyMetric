import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonButton, IonIcon, IonCard, IonCardContent, IonButtons, IonTitle, IonToolbar,
  IonLabel, IonList, IonItem, IonChip, IonAvatar, IonGrid, IonCol, IonRow, IonBackButton, IonFooter, IonSelect, IonSelectOption, IonTextarea,
  IonSegment, IonSegmentButton, IonToggle, IonInput, IonDatetime, IonDatetimeButton, IonNote, IonCardHeader, IonCardTitle, IonBadge, IonProgressBar, IonModal,
  IonRange
} from '@ionic/angular/standalone';
import { Router, ActivatedRoute } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { LeadService } from '../services/lead.service';
import { CommonService } from '../services/common.service';

@Component({
  selector: 'app-view-detailed-lead',
  templateUrl: './view-detailed-lead.page.html',
  styleUrls: ['./view-detailed-lead.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonChip, IonButton, IonIcon, IonCard, IonCardContent, IonButtons, IonTitle, IonToolbar, IonProgressBar,
    IonLabel, IonList, IonItem, IonRange, IonAvatar, IonGrid, IonCol, IonRow, IonBackButton, IonFooter, IonSelect, IonSelectOption, IonTextarea,
    CommonModule, FormsModule, IonSegment, IonSegmentButton, IonToggle, IonInput, IonDatetime, IonDatetimeButton, IonNote, IonCardHeader, IonCardTitle, IonBadge, IonModal]
})
export class ViewDetailedLeadPage {
  commisionCollected: any;
  activityTimeline: any[] = [];
  referralData: any;
  connectorAncestors: any[] = [];

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private leadService: LeadService,
    private commonService: CommonService
  ) { }

  leadId: string | null = null;

  currentStatusClass = "status-in-progress";
  currentStatus = 'In Progress';
  activeSegment = 'overview'
  userRole: string = 'Admin';
  userId: string = '';

  leadDetails: any = {
    customerName: '',
    loanAmount: 0,
    loanType: '',
    status: 'NEW'
  };

  maxDate = new Date().toISOString();

  fees: any[] = [
  ]

  statusLevel = [
    { value: 'NEW', level: 1 },
    { value: 'IN_PROGRESS', level: 2 },
    { value: 'LOSS', level: 3 },
    { value: 'REJECTED', level: 4 },
    { value: 'CONVERTED', level: 5 },
    { value: 'QUALIFIED', level: 6 },
    { value: 'APPROVED', level: 7 },
    { value: 'SANCTION', level: 8 },
    { value: 'DISBURSED', level: 9 },
    { value: 'COMPLETED', level: 10 }
  ]

  expenses: any[] = [
  ];

  currentStatusLevel = 0;

  // Popup logic for Charges
  isAddChargeModalOpen = false;
  editingChargeIndex: number | null = null;
  newCharge = { category: '', customCategory: '', amount: '', entryDate: '', paymentMode: '', collected: true, notes: '' };

  // Expansion states for financial cards
  isChargesExpanded = true;
  isExpensesExpanded = true;
  isReferralExpanded = true;

  openAddChargeModal() {
    this.editingChargeIndex = null;
    this.newCharge = { category: '', customCategory: '', amount: '', entryDate: '', paymentMode: 'UPI', collected: true, notes: '' };
    this.isAddChargeModalOpen = true;
  }

  editCharge(index: number) {
    this.editingChargeIndex = index;
    const charge = this.fees[index];
    const isStandard = ['Login Fee', 'Legal Fee', 'Technical Fee', 'Loan Docket Expense', 'EM Amount', 'Bank Proc. Fee', 'Insurance'].includes(charge.category);
    this.newCharge = {
      category: isStandard ? charge.category : 'Other',
      customCategory: isStandard ? '' : charge.category,
      amount: charge.amount,
      entryDate: charge.entryDate,
      paymentMode: charge.paymentMode,
      collected: charge.collected,
      notes: charge.notes || ''
    };
    this.isAddChargeModalOpen = true;
  }

  closeAddChargeModal() { this.isAddChargeModalOpen = false; }

  saveNewCharge() {
    if (!this.leadId) return;

    const finalCategory = this.newCharge.category === 'Other' ? this.newCharge.customCategory : this.newCharge.category;
    const payload = {
      chargeType: 'CHARGE',
      category: finalCategory,
      amount: this.newCharge.amount,
      entryDate: this.newCharge.entryDate || new Date().toISOString(),
      paymentMode: this.newCharge.paymentMode,
      collected: this.newCharge.collected,
      notes: this.newCharge.notes
    };

    this.commonService.showLoading(this.editingChargeIndex !== null ? 'Updating charge...' : 'Adding charge...');

    const request = this.editingChargeIndex !== null
      ? this.leadService.updateLeadCharge(this.leadId, this.fees[this.editingChargeIndex].id, payload)
      : this.leadService.addLeadCharge(this.leadId, payload);

    request.subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        this.commonService.presentToast(res.message || 'Charge saved successfully', 'success');
        this.loadLeadDetails(this.leadId!);
        this.closeAddChargeModal();
      },
      error: (err) => {
        this.commonService.hideLoading();
        console.error('Save Charge Error:', err);
        this.commonService.presentToast(err.error?.message || 'Failed to save charge', 'danger');
      }
    });
  }

  removeCharge(index: number) {
    this.fees.splice(index, 1);
  }

  // Popup logic for Expenses
  isAddExpenseModalOpen = false;
  editingExpenseIndex: number | null = null;
  newExpense = { category: '', customCategory: '', amount: '', entryDate: '', paidTo: '', notes: '' };

  openAddExpenseModal() {
    this.editingExpenseIndex = null;
    this.newExpense = { category: '', customCategory: '', amount: '', entryDate: new Date().toISOString(), paidTo: '', notes: '' };
    this.isAddExpenseModalOpen = true;
  }

  editExpense(index: number) {
    this.editingExpenseIndex = index;
    const expense = this.expenses[index];
    const isStandard = ['Login Fee', 'Legal Fee', 'Technical Fee', 'Loan Docket Expense', 'EM Amount', 'Bank Proc. Fee', 'Insurance'].includes(expense.category);
    this.newExpense = {
      category: isStandard ? expense.category : 'Other',
      customCategory: isStandard ? '' : expense.category,
      amount: expense.amount,
      entryDate: expense.entryDate,
      paidTo: expense.paidTo,
      notes: expense.notes || ''
    };
    this.isAddExpenseModalOpen = true;
  }

  closeAddExpenseModal() { this.isAddExpenseModalOpen = false; }

  saveNewExpense() {
    if (!this.leadId) return;

    const finalCategory = this.newExpense.category === 'Other' ? this.newExpense.customCategory : this.newExpense.category;
    const payload = {
      chargeType: 'EXPENSE',
      category: finalCategory,
      amount: this.newExpense.amount,
      entryDate: this.newExpense.entryDate || new Date().toISOString(),
      paidTo: this.newExpense.paidTo,
      notes: this.newExpense.notes
    };

    this.commonService.showLoading(this.editingExpenseIndex !== null ? 'Updating expense...' : 'Adding expense...');

    const request = this.editingExpenseIndex !== null
      ? this.leadService.updateLeadCharge(this.leadId, this.expenses[this.editingExpenseIndex].id, payload)
      : this.leadService.addLeadCharge(this.leadId, payload);

    request.subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        this.commonService.presentToast(res.message || 'Expense saved successfully', 'success');
        this.loadLeadDetails(this.leadId!);
        this.closeAddExpenseModal();
      },
      error: (err) => {
        this.commonService.hideLoading();
        console.error('Save Expense Error:', err);
        this.commonService.presentToast(err.error?.message || 'Failed to save expense', 'danger');
      }
    });
  }

  removeExpense(index: number) {
    this.expenses.splice(index, 1);
  }



  disbussedAmount = 4500000;
  bankCommisionType = 'percentage';
  mvCommisionType = 'percentage';
  bankCommision: any = 0;
  mvCommision: any = 0;
  bankCommisionCollected: boolean = false;
  mvCommisionCollected: boolean = false;

  // Commission Card
  isCommissionsExpanded = true;
  isAddCommissionModalOpen = false;
  editingCommissionIndex: number | null = null;
  newCommission = {
    category: 'BANK_COMMISSION',
    commissionType: 'PERCENTAGE',
    commissionValue: '',
    commissionAmount: '',
    entryDate: new Date().toISOString(),
    collected: false
  };

  openAddCommissionModal() {
    this.editingCommissionIndex = null;
    this.newCommission = {
      category: 'BANK_COMMISSION',
      commissionType: 'PERCENTAGE',
      commissionValue: '',
      commissionAmount: String(this.disbussedAmount || ''),
      entryDate: new Date().toISOString(),
      collected: false
    };
    this.isAddCommissionModalOpen = true;
  }

  editCommission(index: number) {
    this.editingCommissionIndex = index;
    const c = this.commisionCollected[index];
    this.newCommission = {
      category: c.category || 'BANK_COMMISSION',
      commissionType: c.commissionType || 'PERCENTAGE',
      commissionValue: c.commissionValue || '',
      commissionAmount: c.commissionAmount || String(this.disbussedAmount || ''),
      entryDate: c.entryDate || new Date().toISOString(),
      collected: !!c.collected
    };
    this.isAddCommissionModalOpen = true;
  }

  closeAddCommissionModal() { this.isAddCommissionModalOpen = false; }

  get calculatedChargeAmount(): number {
    if (this.newCommission.commissionType === 'PERCENTAGE') {
      const base = Number(this.newCommission.commissionAmount) || 0;
      const pct = Number(this.newCommission.commissionValue) || 0;
      return (base * pct) / 100;
    }
    return Number(this.newCommission.commissionValue) || 0;
  }

  saveNewCommission() {
    if (!this.leadId) return;

    const payload: any = {
      chargeType: 'COMMISSION',
      category: this.newCommission.category,
      commissionType: this.newCommission.commissionType,
      commissionValue: this.newCommission.commissionValue,
      commissionAmount: this.newCommission.commissionAmount,
      amount: this.calculatedChargeAmount,
      entryDate: this.newCommission.entryDate || new Date().toISOString(),
      collected: this.newCommission.collected
    };

    this.commonService.showLoading(this.editingCommissionIndex !== null ? 'Updating commission...' : 'Adding commission...');

    const request = this.editingCommissionIndex !== null
      ? this.leadService.updateLeadCharge(this.leadId, this.commisionCollected[this.editingCommissionIndex].id, payload)
      : this.leadService.addLeadCharge(this.leadId, payload);

    request.subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        this.commonService.presentToast(res.message || 'Commission saved successfully', 'success');
        this.loadLeadDetails(this.leadId!);
        this.closeAddCommissionModal();
      },
      error: (err) => {
        this.commonService.hideLoading();
        console.error('Save Commission Error:', err);
        this.commonService.presentToast(err.error?.message || 'Failed to save commission', 'danger');
      }
    });
  }

  confirmDeleteCharge(chargeId: string, itemType: string) {
    if (!this.leadId || !chargeId) return;

    this.commonService.presentAlert(
      'Confirm Delete',
      `Are you sure you want to delete this ${itemType.toLowerCase()}?`,
      [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Delete',
          role: 'destructive',
          handler: () => {
            this.commonService.showLoading(`Deleting ${itemType}...`);
            this.leadService.deleteLeadCharge(this.leadId!, chargeId).subscribe({
              next: (res) => {
                this.commonService.hideLoading();
                this.commonService.presentToast(res.message || `${itemType} deleted successfully`, 'success');
                this.loadLeadDetails(this.leadId!);
              },
              error: (err) => {
                this.commonService.hideLoading();
                console.error(`Delete ${itemType} Error:`, err);
                this.commonService.presentToast(err.error?.message || `Failed to delete ${itemType}`, 'danger');
              }
            });
          }
        }
      ]
    );
  }

  // Conversion Details
  showConversionModal = false;
  conversionDetails = {
    bankName: '',
    rmName: '',
    rmMobile: '',
    disbursedAmount: ''
  };

  hasAdditionalDetails() {
    return this.leadDetails && (this.leadDetails.aadharNumber || this.leadDetails.panNumber || this.leadDetails.customerSegment ||
      this.leadDetails.natureOfIncome || this.leadDetails.incomeAmount || this.leadDetails.workingLocation ||
      this.leadDetails.propertyAddress || this.leadDetails.propertyType || this.leadDetails.propertyNature ||
      this.leadDetails.productDiscussed || this.leadDetails.productCalls || this.leadDetails.roiCommitted ||
      this.leadDetails.referenceName || this.leadDetails.subReferenceName || this.leadDetails.subReferenceMobile);
  }

  sliderValue = 0;
  onSlideProgress() {
    if (this.sliderValue >= 90) {
      this.sliderValue = 0;
      this.openStatusModal('IN_PROGRESS');
    } else {
      setTimeout(() => {
        this.sliderValue = 0;
      }, 300);
    }
  }

  threeWaySliderValue = 50;
  onThreeWaySlideProgress() {
    if (this.threeWaySliderValue <= 10) {
      this.threeWaySliderValue = 50;
      this.openStatusModal('LOSS');
    } else if (this.threeWaySliderValue >= 90) {
      this.threeWaySliderValue = 50;
      this.openStatusModal('CONVERTED');
    } else {
      setTimeout(() => {
        this.threeWaySliderValue = 50;
      }, 300);
    }
  }

  get totalCharges(): number {
    return this.fees.reduce((sum, fee) => sum + (Number(fee.amount) || 0), 0);
  }

  get totalExpenses(): number {
    return this.expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  }

  get totalCommission(): number {
    return (this.commisionCollected || []).reduce((sum: number, c: any) => sum + (Number(c.amount) || 0), 0);
  }

  get totalReferralPayout(): number {
    return (this.referralData || []).reduce((sum: number, ref: any) => sum + (Number(ref.amount) || 0), 0);
  }

  get myCommissionTotal(): number {
    return (this.referralData || [])
      .filter((ref: any) => ref.referralUserId === this.userId || !ref.referralUserId)
      .reduce((sum: number, ref: any) => sum + (Number(ref.amount) || 0), 0);
  }

  get statusHistory(): any[] {
    return (this.activityTimeline || []).filter((a: any) => a.activityType === 'STATUS_CHANGED');
  }

  async ionViewWillEnter() {
    console.log('ViewDetailedLeadPage ngOnInit');
    this.leadId = this.route.snapshot.paramMap.get('id');
    console.log('Retrieved Lead ID:', this.leadId);

    if (this.leadId) {
      this.loadLeadDetails(this.leadId);
    } else {
      console.warn('No lead ID found in route parameters');
    }

    const { value } = await Preferences.get({ key: 'userRole' });
    if (value) {
      this.userRole = value;
    }
    const { value: uid } = await Preferences.get({ key: 'userId' });
    if (uid) {
      this.userId = uid;
    }
  }

  loadLeadDetails(id: string) {
    console.log('Fetching details for lead:', id);
    this.commonService.showLoading();
    this.leadService.getLeadById(id).subscribe({
      next: (res: any) => {
        console.log('API Response:', res);
        this.commonService.hideLoading();
        if (res && res.success && res.data) {
          const data = res.data;
          // Map lead details
          this.leadDetails = {
            ...data,
            // Ensure any specific formatting or nested data is handled
            createdDate: data.createdAt ? new Date(data.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'
          };

          if (data.createdBy) {
            this.fetchConnectorAncestors(data.createdBy);
          }

          // Map other collections if they exist in response
          const allCharges = data.charges || [];
          this.fees = allCharges.filter((c: any) => c.chargeType && c.chargeType === 'CHARGE');
          this.expenses = allCharges.filter((c: any) => c.chargeType && c.chargeType === 'EXPENSE');
          this.commisionCollected = allCharges.filter((c: any) => c.chargeType && c.chargeType === 'COMMISSION');
          this.referralData = allCharges.filter((c: any) => c.chargeType && c.chargeType === 'REFERRAL');

          // Map activity timeline (newest first)
          this.activityTimeline = (data.activityTimeline || []).slice().reverse();



          // Map status and commissions
          this.currentStatus = data.status || 'NEW';
          this.currentStatusLevel = this.statusLevel.find(s => s.value === this.currentStatus)?.level ?? 0;
          this.getStatusClass();

          this.bankCommision = data.bankCommision || 0;
          this.bankCommisionType = data.bankCommisionType || 'percentage';
          this.mvCommision = data.mvCommision || 0;
          this.mvCommisionType = data.mvCommisionType || 'percentage';

          this.disbussedAmount = data.disbursedAmount || data.loanAmount || 0;
        }
      },
      error: (err) => {
        console.error('Error fetching lead details:', err);
      }
    });
  }

  calucateComission() {
    var bankTotalCommision = this.bankCommision;
    var mvTotalCommision = this.mvCommision;
    if (this.bankCommision != 0 && this.bankCommisionType === 'percentage') {
      bankTotalCommision = (this.disbussedAmount * this.bankCommision) / 100;
    }
    if (this.mvCommision != 0 && this.mvCommisionType === 'percentage') {
      mvTotalCommision = (this.disbussedAmount * this.mvCommision) / 100;
    }
    return bankTotalCommision + mvTotalCommision;
  }

  // Status Update Modal Logic
  isStatusModalOpen = false;
  newStatus = '';
  statusRemarks = '';
  isStatusLocked = false;

  openStatusModal(lockedStatus?: string) {
    if (lockedStatus) {
      this.newStatus = lockedStatus;
      this.isStatusLocked = true;
    } else {
      this.newStatus = this.currentStatus;
      this.isStatusLocked = false;
    }
    this.statusRemarks = '';
    this.isStatusModalOpen = true;
  }

  closeStatusModal() {
    this.isStatusModalOpen = false;
    this.isStatusLocked = false;
  }

  saveStatusUpdate() {
    if (this.newStatus === 'SANCTION') {
      this.showConversionModal = true;
      this.closeStatusModal();
    } else if (this.newStatus === 'COMPLETED') {
      this.closeStatusModal();
      this.commonService.presentAlert(
        'Confirm Completion',
        'Are you sure you want to complete this lead? Once marked as completed, you will not be able to change anything like finance details, commission, and referrals, and the final summary net amount will move to income.',
        [
          {
            text: 'Cancel',
            role: 'cancel'
          },
          {
            text: 'Confirm',
            handler: () => {
              this.performStatusUpdate(this.newStatus, this.statusRemarks);
            }
          }
        ]
      );
    } else {
      this.performStatusUpdate(this.newStatus, this.statusRemarks);
      this.closeStatusModal();
    }
  }

  performStatusUpdate(status: string, remarks: string) {
    if (!this.leadId) return;

    this.commonService.showLoading('Updating status...');
    this.leadService.updateLeadStatus(this.leadId, { status, remarks }).subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        this.currentStatus = status;
        this.getStatusClass();
        this.loadLeadDetails(this.leadId!);
        this.commonService.presentToast('Status updated successfully', 'success');
      },
      error: (err) => {
        this.commonService.hideLoading();
        console.error('Status update error:', err);
        this.commonService.presentToast(err.error?.message || 'Failed to update status', 'danger');
      }
    });
  }

  onStatusChange(event: any) {
    const newStatus = event.detail.value;

    if (newStatus === 'SANCTION') {
      this.showConversionModal = true;
    } else {
      this.currentStatus = newStatus;
      this.getStatusClass()
    }
  }

  submitConversion() {
    if (!this.leadId) return;

    this.commonService.showLoading('Saving sanction details...');

    const updatePayload = {
      ...this.leadDetails,
      ...this.conversionDetails
    };

    this.leadService.updateLead(this.leadId, updatePayload).subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        this.performStatusUpdate('SANCTION', this.statusRemarks);
        this.showConversionModal = false;
        this.commonService.presentToast('Lead sanctioned successfully', 'success');
      },
      error: (err) => {
        this.commonService.hideLoading();
        console.error('Sanction error:', err);
        this.commonService.presentToast(err.error?.message || 'Failed to save sanction details', 'danger');
      }
    });
  }

  cancelConversion() {
    this.showConversionModal = false;
    // Revert select to previous status if needed, or just keep it as is (conceptually the change didn't happen)
    // For simplicity, we can force the select back to currentStatus if the UI updated automatically
    // But since ngModel is bound, we might need to handle this carefully.
    // simpler approach: just close modal, and let user re-select or we manually reset:
    // This is proper way to revert if they cancel:
    // this.currentStatus = this.currentStatus; // Trigger change detection to revert UI? 
    // Actually, ion-select updates model before change event. So currentStatus IS ALREADY 'Converted' in the model if we used direct binding.
    // So we need to track previous status to revert.
  }

  async back() {
    var { value: lastState } = await Preferences.get({ key: 'lastStateLead' })
    if (lastState) {
      this.router.navigateByUrl(lastState);
    } else {
      this.router.navigate(['/tabs/lead']);
    }
  }

  editLead() {
    this.router.navigate(['/add-lead'], {
      state: {
        lead: this.leadDetails
      }
    });
  }

  getStatusClass(status?: string) {
    const statusToUse = (status || this.currentStatus || 'NEW').toUpperCase();
    let statusClass = "status-default";

    switch (statusToUse) {
      case 'NEW':
      case 'NEW LEAD':
        statusClass = "status-new";
        break;
      case 'IN PROGRESS':
      case 'IN_PROGRESS':
        statusClass = "status-in-progress";
        break;
      case 'QUALIFIED':
        statusClass = "status-qualified";
        break;
      case 'SANCTION':
      case 'SANCTIONED':
        statusClass = "status-sanction";
        break;
      case 'APPROVED':
        statusClass = "status-approved";
        break;
      case 'CONVERTED':
        statusClass = "status-converted";
        break;
      case 'DISBURSED':
        statusClass = "status-disbursed";
        break;
      case 'REJECT':
      case 'REJECTED':
        statusClass = "status-reject";
        break;
      case 'LOSS':
      case 'LOST':
        statusClass = "status-loss";
        break;
      case 'COMPLETED':
        statusClass = "status-completed";
        break;
    }

    if (!status) {
      this.currentStatusClass = statusClass;
    }
    return statusClass;
  }

  // ── Activity Timeline Helpers ───────────────────────────────────────────────

  getActivityIcon(type: string): string {
    switch (type) {
      case 'LEAD_CREATED': return 'person-add-outline';
      case 'STATUS_CHANGED': return 'swap-horizontal-outline';
      case 'CHARGE_ADDED': return 'cash-outline';
      case 'EXPENSE_ADDED': return 'trending-down-outline';
      case 'COMMISSION_ADDED': return 'ribbon-outline';
      case 'NOTE_ADDED': return 'chatbubble-ellipses-outline';
      case 'ASSIGNED': return 'people-outline';
      default: return 'ellipse-outline';
    }
  }

  getActivityDotClass(type: string): string {
    switch (type) {
      case 'LEAD_CREATED': return 'dot-created';
      case 'STATUS_CHANGED': return 'dot-status';
      case 'CHARGE_ADDED': return 'dot-charge';
      case 'EXPENSE_ADDED': return 'dot-expense';
      case 'COMMISSION_ADDED': return 'dot-commission';
      case 'NOTE_ADDED': return 'dot-note';
      case 'ASSIGNED': return 'dot-assigned';
      default: return 'dot-default';
    }
  }

  getActivityCardClass(type: string): string {
    switch (type) {
      case 'LEAD_CREATED': return 'card-created';
      case 'STATUS_CHANGED': return 'card-status';
      case 'CHARGE_ADDED': return 'card-charge';
      case 'EXPENSE_ADDED': return 'card-expense';
      case 'COMMISSION_ADDED': return 'card-commission';
      default: return '';
    }
  }

  getActivityBadgeClass(type: string): string {
    switch (type) {
      case 'LEAD_CREATED': return 'badge-created';
      case 'STATUS_CHANGED': return 'badge-status';
      case 'CHARGE_ADDED': return 'badge-charge';
      case 'EXPENSE_ADDED': return 'badge-expense';
      case 'COMMISSION_ADDED': return 'badge-commission';
      default: return 'badge-default';
    }
  }

  getActivityLabel(type: string): string {
    switch (type) {
      case 'LEAD_CREATED': return 'Lead Created';
      case 'STATUS_CHANGED': return 'Status Changed';
      case 'CHARGE_ADDED': return 'Charge Added';
      case 'EXPENSE_ADDED': return 'Expense Added';
      case 'COMMISSION_ADDED': return 'Commission';
      case 'NOTE_ADDED': return 'Note Added';
      case 'ASSIGNED': return 'Assigned';
      default: return type;
    }
  }

  // --- Referral Management ---
  allUsers: any[] = [];
  filteredUsers: any[] = [];
  isAddReferralModalOpen = false;
  editingReferralIndex: number | null = null;
  newReferral: any = {
    referralSource: 'ANCESTOR',
    selectedAncestorId: '',
    role: '',
    selectedUserId: '',
    referralUserName: '',
    commissionType: 'PERCENTAGE',
    commissionValue: '',
    commissionAmount: '',
    amount: '',
    entryDate: new Date().toISOString(),
    notes: ''
  };

  openAddReferralModal() {
    this.editingReferralIndex = null;
    this.newReferral = {
      referralSource: 'ANCESTOR',
      selectedAncestorId: '',
      role: '',
      selectedUserId: '',
      referralUserName: '',
      commissionType: 'PERCENTAGE',
      commissionValue: '',
      commissionAmount: String(this.disbussedAmount || ''),
      amount: '',
      entryDate: new Date().toISOString(),
      notes: ''
    };
    if (this.connectorAncestors.length == 0) {
      this.newReferral.referralSource = 'ADDITIONAL';
    }

    if (this.allUsers.length === 0) {
      this.fetchUsers();
    }

    this.isAddReferralModalOpen = true;
  }

  editReferral(index: number) {
    this.editingReferralIndex = index;
    const r = this.referralData[index];
    this.newReferral = {
      referralSource: 'ADDITIONAL',
      selectedAncestorId: '',
      role: '',
      selectedUserId: r.referralUserId || '',
      referralUserName: r.referralUserName || '',
      commissionType: r.commissionType || 'PERCENTAGE',
      commissionValue: r.commissionValue || '',
      commissionAmount: r.commissionAmount || String(this.disbussedAmount || ''),
      amount: r.amount || '',
      entryDate: r.entryDate || new Date().toISOString(),
      notes: r.notes || ''
    };

    if (r.referralUserId && this.connectorAncestors.find(a => a.id === r.referralUserId)) {
      this.newReferral.referralSource = 'ANCESTOR';
      this.newReferral.selectedAncestorId = r.referralUserId;
    } else if (r.referralUserId) {
      // If we have an ID but not ancestor, we assume it's from all users
      // Since we don't know the exact role, we might just try to find it after loading users
    } else if (!r.referralUserId && r.referralUserName) {
      this.newReferral.role = 'OTHER';
    }

    if (this.allUsers.length === 0) {
      this.fetchUsers();
    } else if (this.newReferral.referralSource === 'ADDITIONAL' && this.newReferral.selectedUserId) {
      const u = this.allUsers.find(x => x.id === this.newReferral.selectedUserId);
      if (u) {
        this.newReferral.role = u.role;
        this.onReferralRoleChange();
        this.newReferral.selectedUserId = u.id; // Restore because onReferralRoleChange clears it
      }
    }
    this.isAddReferralModalOpen = true;
  }

  closeAddReferralModal() {
    this.isAddReferralModalOpen = false;
  }

  fetchUsers() {
    this.commonService.getAllUsers().subscribe({
      next: (res: any) => {
        if (res && res.success) {
          this.allUsers = res.data || [];
          // Post-process edit mapping if needed
          if (this.isAddReferralModalOpen && this.editingReferralIndex !== null && this.newReferral.referralSource === 'ADDITIONAL') {
            const u = this.allUsers.find(x => x.id === this.newReferral.selectedUserId);
            if (u) {
              this.newReferral.role = u.role;
              this.filteredUsers = this.allUsers.filter(x => x.role === u.role);
            }
          }
        }
      },
      error: (err) => {
        console.error('Error fetching users:', err);
      }
    });
  }

  onReferralRoleChange() {
    this.newReferral.selectedUserId = '';
    this.newReferral.referralUserName = '';
    if (['EMPLOYEE', 'CONNECTOR', 'ADMIN'].includes(this.newReferral.role)) {
      this.filteredUsers = this.allUsers.filter(u => u.role === this.newReferral.role);
    } else {
      this.filteredUsers = [];
    }
  }

  get calculatedReferralAmount(): number {
    if (this.newReferral.commissionType === 'PERCENTAGE') {
      const base = Number(this.newReferral.commissionAmount) || 0;
      const pct = Number(this.newReferral.commissionValue) || 0;
      return (base * pct) / 100;
    }
    return Number(this.newReferral.commissionValue) || 0;
  }

  saveNewReferral() {
    if (!this.leadId) return;

    let refId = '';
    let refName = '';

    if (this.newReferral.referralSource === 'ANCESTOR') {
      const ancestor = this.connectorAncestors.find(a => a.id === this.newReferral.selectedAncestorId);
      refId = ancestor?.id || '';
      refName = ancestor?.name || '';
    } else {
      if (['EMPLOYEE', 'CONNECTOR', 'ADMIN'].includes(this.newReferral.role)) {
        const user = this.allUsers.find(u => u.id === this.newReferral.selectedUserId);
        refId = user?.id || '';
        refName = user?.name || (user?.firstName ? user.firstName + ' ' + (user.lastName || '') : '');
      } else {
        refName = this.newReferral.referralUserName;
      }
    }

    const payload: any = {
      chargeType: 'REFERRAL',
      category: 'Referral Payout',
      commissionType: this.newReferral.commissionType,
      commissionValue: this.newReferral.commissionValue,
      commissionAmount: this.newReferral.commissionAmount,
      amount: this.calculatedReferralAmount,
      entryDate: this.newReferral.entryDate || new Date().toISOString(),
      referralUserId: refId,
      referralUserName: refName,
      notes: this.newReferral.notes
    };

    this.commonService.showLoading(this.editingReferralIndex !== null ? 'Updating referral...' : 'Adding referral...');

    const request = this.editingReferralIndex !== null
      ? this.leadService.updateLeadCharge(this.leadId, this.referralData[this.editingReferralIndex].id, payload)
      : this.leadService.addLeadCharge(this.leadId, payload);

    request.subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        this.commonService.presentToast(res.message || 'Referral saved successfully', 'success');
        this.loadLeadDetails(this.leadId!);
        this.closeAddReferralModal();
      },
      error: (err) => {
        this.commonService.hideLoading();
        console.error('Save Referral Error:', err);
        this.commonService.presentToast(err.error?.message || 'Failed to save referral', 'danger');
      }
    });
  }


  fetchConnectorAncestors(id: string | number) {
    this.commonService.getConnectorAncestors(id).subscribe({
      next: (res: any) => {
        if (res && res.success) {
          this.connectorAncestors = res.data || [];
        }
      },
      error: (err) => {
        console.error('Error fetching connector ancestors:', err);
      }
    });
  }

}
