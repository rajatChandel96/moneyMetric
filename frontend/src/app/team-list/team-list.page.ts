import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonButton, IonIcon, IonCard, IonCardContent, IonHeader, IonToolbar, IonButtons, IonBackButton,
  IonLabel, IonItem, IonProgressBar, IonAvatar, IonGrid, IonCol, IonRow, IonTitle,
  IonBadge, IonSearchbar,
  AlertController, IonChip, IonToggle,
  ToastController, IonModal, IonFooter, IonList, IonSelect, IonSelectOption,
  IonRefresher, IonRefresherContent
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { TeamService } from '../services/team.service';
import { CommonService } from '../services/common.service';
import { addIcons } from 'ionicons';
import {
  eyeOutline, createOutline, closeOutline, callOutline, mailOutline,
  businessOutline, walletOutline, cardOutline, shieldCheckmarkOutline,
  personOutline, briefcaseOutline, calendarOutline, cashOutline, locationOutline,
  trendingUpOutline, chevronDownOutline, chevronUpOutline, idCardOutline,
  searchOutline, navigateOutline, personAddOutline, arrowForwardOutline,
  checkmarkCircle, closeCircle, peopleOutline, checkmarkCircleOutline, gitNetworkOutline,
  funnelOutline, shieldOutline, checkmarkOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-team-list',
  templateUrl: './team-list.page.html',
  styleUrls: ['./team-list.page.scss'],
  standalone: true,
  imports: [
    FormsModule, CommonModule, IonContent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonButton, IonIcon, IonCard, IonCardContent,
    IonLabel, IonItem, IonProgressBar, IonAvatar, IonGrid, IonCol, IonRow, IonTitle,
    IonBadge, IonSearchbar, IonChip, IonToggle, IonModal, IonFooter, IonList,
    IonSelect, IonSelectOption, IonRefresher, IonRefresherContent
  ]
})
export class TeamListPage {

  searchQuery: string = '';
  filterStatus: boolean | null = true;
  team: any[] = [];
  officeLocations: any[] = [];
  filterLocationId: string | null = null;
  filterRole: string | null = 'EMPLOYEE';

  canDismiss = async (data?: any, role?: string) => {
    return role !== 'gesture';
  };

  isViewModalOpen = false;
  selectedMember: any = null;

  // Filter Modal properties
  isFilterModalOpen = false;
  tempStatus: boolean | null = true;
  tempLocationId: string | null = null;
  tempRole: string | null = 'EMPLOYEE';

  activeSearchField: 'location' | null = null;
  searchLocationQuery: string = '';

  constructor(
    private router: Router,
    private alertController: AlertController,
    private toastController: ToastController,
    private teamService: TeamService,
    public commonService: CommonService
  ) {
    addIcons({
      eyeOutline, createOutline, closeOutline, callOutline, mailOutline,
      businessOutline, walletOutline, cardOutline, shieldCheckmarkOutline,
      personOutline, briefcaseOutline, calendarOutline, cashOutline, locationOutline,
      trendingUpOutline, chevronDownOutline, chevronUpOutline, idCardOutline,
      searchOutline, navigateOutline, personAddOutline, arrowForwardOutline,
      checkmarkCircle, closeCircle, peopleOutline, checkmarkCircleOutline, gitNetworkOutline,
      funnelOutline, shieldOutline, checkmarkOutline
    });
  }

  async ionViewWillEnter() {
    await this.fetchOfficeLocations();
    this.fetchTeamMembers();
  }

  async fetchOfficeLocations() {
    return new Promise((resolve) => {
      this.commonService.getOfficeLocations().subscribe({
        next: (res) => {
          if (res.success) {
            this.officeLocations = res.data.filter((l: any) => l.active);
            this.commonService.setOfficeLocation(res.data);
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

  async fetchTeamMembers(event?: any) {
    if (!event) await this.commonService.showLoading('Fetching team members...');
    this.teamService.getTeamMembers().subscribe({
      next: (res) => {
        if (!event) this.commonService.hideLoading();
        else event.target.complete();

        if (res.success) {
          this.team = res.data.map((member: any) => {
            const office = this.officeLocations.find(l => String(l.id) === String(member.branchId));
            return {
              ...member,
              initials: member.name ? member.name.split(' ').map((n: string) => n[0]).join('').toUpperCase() : '*',
              rate: member.totalLeads ? ((member.leadsConverted || 0) / member.totalLeads * 100).toFixed(1) : 0,
              officeAddress: office ? office.address : 'N/A'
            };
          });
        }
      },
      error: (err) => {
        if (!event) this.commonService.hideLoading();
        else event.target.complete();
        console.error('Error fetching team members', err);
        this.showToast(err.error?.message || 'Failed to load team members.');
      }
    });
  }

  async handleRefresh(event: any) {
    await this.fetchOfficeLocations();
    this.fetchTeamMembers(event);
  }


  addNewUser() {
    this.router.navigate(['/add-team']);
  }

  previewMember(member: any) {
    this.selectedMember = member;
    this.isViewModalOpen = true;
  }

  closePreview() {
    this.isViewModalOpen = false;
    this.selectedMember = null;
  }

  editFromPreview() {
    if (!this.selectedMember) return;
    const memberId = this.selectedMember.id;
    this.closePreview();

    // Use a small delay to ensure the modal starts closing before navigation
    setTimeout(() => {
      this.router.navigate(['/add-team'], { queryParams: { id: memberId } });
    }, 100);
  }

  editMember(member: any) {
    this.router.navigate(['/add-team'], { queryParams: { id: member.id } });
  }

  back() {
    this.router.navigate(['/profile']);
  }

  onSearchChange(event: any) {
    this.searchQuery = event.detail.value;
  }

  setFilter(status: boolean | null) {
    this.filterStatus = status;
  }

  setLocationFilter(locationId: string | null) {
    this.filterLocationId = locationId;
  }

  get filteredTeam() {
    return this.team.filter(m => {
      const name = m.name || '';
      const matchesSearch = name.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchesStatus = this.filterStatus === null || m.active === this.filterStatus;
      const matchesLocation = !this.filterLocationId || String(m.branchId) === String(this.filterLocationId);
      const matchesRole = !this.filterRole || String(m.role).toUpperCase() === this.filterRole.toUpperCase();
      return matchesSearch && matchesStatus && matchesLocation && matchesRole;
    });
  }

  async toggleStatus(event: any, member: any) {
    const isChecked = event.detail.checked;

    // Case 1: Activating (Inactive -> Active)
    if (isChecked) {
      await this.commonService.showLoading('Activating member...');
      this.teamService.activateTeamMember(member.id).subscribe({
        next: (res) => {
          this.commonService.hideLoading();
          if (res.success) {
            this.fetchTeamMembers();
            this.showToast('Member activated successfully.');
          }
        },
        error: (err) => {
          this.commonService.hideLoading();
          event.target.checked = false;
          this.showToast(err.error?.message || 'Failed to activate member.');
        }
      });
      return;
    }


    // Case 2: Deactivating (Active -> Inactive)
    // If no connectors, deactivate directly
    if (member.totalConnectors === 0) {
      this.performDeactivation(member, event);
      return;
    }

    // Otherwise, ask about connectors
    const alert = await this.alertController.create({
      header: 'Deactive Member',
      message: 'Do you want to transfer their connectors before deactivating?',
      inputs: [
        { label: 'Deactivate Only (Keep Connectors)', type: 'radio', value: 'keep', checked: true },
        { label: 'Transfer Connectors & Deactivate', type: 'radio', value: 'transfer' }
      ],
      buttons: [
        {
          text: 'Cancel', role: 'cancel',
          handler: () => {
            // Revert the toggle visually because user cancelled
            event.target.checked = true;
          }
        },
        {
          text: 'Proceed',
          handler: (data) => {
            if (data === 'transfer') {
              // Proceed to transfer selection
              this.showReassignPopup(member, event);
            } else {
              // Just deactivate
              this.performDeactivation(member, event);
            }
          }
        }
      ]
    });
    await alert.present();
  }

  private async performDeactivation(member: any, event: any) {
    await this.commonService.showLoading('Deactivating member...');
    this.teamService.deactivateTeamMember(member.id, '').subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        if (res.success) {
          this.fetchTeamMembers();
          this.showToast('Member deactivated.');
        }
      },
      error: (err) => {
        this.commonService.hideLoading();
        event.target.checked = true;
        this.showToast(err.error?.message || 'Failed to deactivate member.');
      }
    });
  }

  async showReassignPopup(member: any, toggleEvent: any) {
    // Find active members other than the one being deactivated
    const otherMembers = this.team.filter(m => m.id !== member.id && m.active === true);

    if (otherMembers.length === 0) {
      this.showToast('No active members available for transfer.');
      toggleEvent.target.checked = true; // revert
      return;
    }

    const inputs = otherMembers.map((m, index) => ({
      type: 'radio' as const,
      label: m.name || 'Unknown Member',
      value: m.id,
      checked: index === 0 // Default select first option
    }));

    const alert = await this.alertController.create({
      header: 'Select New Component',
      message: 'Choose a member to receive the connectors:',
      inputs: inputs,
      buttons: [
        {
          text: 'Cancel', role: 'cancel',
          handler: () => { toggleEvent.target.checked = true; } // revert
        },
        {
          text: 'Transfer',
          handler: (newOwnerId) => {
            this.commonService.showLoading('Transferring connectors...');
            this.teamService.deactivateTeamMember(member.id, newOwnerId).subscribe({
              next: (res: any) => {
                this.commonService.hideLoading();
                if (res.success) {
                  this.fetchTeamMembers();
                  this.showToast(`Connectors transferred and ${member.name || 'member'} deactivated.`);
                }
              },
              error: (err) => {
                this.commonService.hideLoading();
                toggleEvent.target.checked = true;
                this.showToast(err.error?.message || 'Failed to transfer and deactivate.');
              }
            });
          }
        }
      ]
    });
    await alert.present();
  }

  openFilterModal() {
    this.tempStatus = this.filterStatus;
    this.tempLocationId = this.filterLocationId;
    this.tempRole = this.filterRole;
    this.activeSearchField = null;
    this.searchLocationQuery = '';
    this.isFilterModalOpen = true;
  }

  closeFilterModal() {
    this.isFilterModalOpen = false;
    this.activeSearchField = null;
    this.searchLocationQuery = '';
  }

  applyFilters() {
    this.filterStatus = this.tempStatus;
    this.filterLocationId = this.tempLocationId;
    this.filterRole = this.tempRole;
    this.closeFilterModal();
  }

  resetFilters() {
    this.tempStatus = null;
    this.tempLocationId = null;
    this.tempRole = null;
    this.filterStatus = null;
    this.filterLocationId = null;
    this.filterRole = null;
    this.closeFilterModal();
  }

  toggleSearchField(field: 'location') {
    this.activeSearchField = this.activeSearchField === field ? null : field;
  }

  selectLocation(locId: string | null) {
    this.tempLocationId = locId;
    this.activeSearchField = null;
    this.searchLocationQuery = '';
  }

  getFilteredLocations(query: string): any[] {
    if (!query || query.trim() === '') {
      return this.officeLocations;
    }
    const q = query.toLowerCase().trim();
    return this.officeLocations.filter(loc => loc.name && loc.name.toLowerCase().includes(q));
  }

  getLocationName(id: string | null): string {
    if (id === null) return 'All Locations';
    const loc = this.officeLocations.find(l => String(l.id) === String(id));
    return loc ? loc.name : 'Unknown';
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.filterStatus !== null) count++;
    if (this.filterLocationId !== null) count++;
    if (this.filterRole !== null) count++;
    return count;
  }

  async showToast(msg: string) {
    const toast = await this.toastController.create({
      message: msg,
      duration: 2000,
      color: 'dark'
    });
    toast.present();
  }

}
