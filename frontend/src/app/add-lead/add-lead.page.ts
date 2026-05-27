import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar,
  IonButton, IonButtons, IonIcon, IonTextarea, IonBackButton, IonCard, IonCardHeader, IonCardContent,
  IonInput, IonSelect, IonSelectOption
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { LeadService } from '../services/lead.service';
import { CommonService } from '../services/common.service';

@Component({
  selector: 'app-add-lead',
  templateUrl: './add-lead.page.html',
  styleUrls: ['./add-lead.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonButton, IonButtons, IonIcon, IonTextarea, IonBackButton, IonCard, IonCardHeader, IonCardContent,
    IonInput, IonSelect, IonSelectOption]
})
export class AddLeadPage implements OnInit {

  lead: any = {
    customerName: '',
    customerMobile: '',
    aadharNumber: '',
    panNumber: '',
    customerAddress: '',
    customerSegment: '',
    natureOfIncome: '',
    incomeAmount: '',
    workingLocation: '',
    propertyAddress: '',
    propertyType: '',
    propertyNature: '',
    loanType: '',
    productDiscussed: '',
    productCalls: '',
    loanAmount: '',
    roiCommitted: '',
    referenceId: '',
    subReferenceName: '',
    subReferenceMobile: ''
  };

  isEditMode = false;
  status: any = 'New';

  constructor(
    private router: Router,
    private leadService: LeadService,
    private common: CommonService
  ) {
    const navigation = this.router.getCurrentNavigation();
    if (navigation?.extras.state && navigation.extras.state['lead']) {
      this.lead = { ...navigation.extras.state['lead'] };
      this.isEditMode = true;
      this.status = this.lead.status;
    }
  }

  ngOnInit() {
  }

  async submitLead() {
    try {
      this.common.showLoading(this.isEditMode ? 'Updating lead...' : 'Creating lead...');

      const leadCall = this.isEditMode
        ? this.leadService.updateLead(this.lead.id, this.lead)
        : this.leadService.createLead(this.lead);

      leadCall.subscribe({
        next: (res) => {
          this.common.hideLoading();
          this.common.presentToast(
            this.isEditMode ? 'Lead updated successfully' : 'Lead created successfully',
            'success'
          );
          this.back();
        },
        error: (err) => {
          this.common.hideLoading();
          console.error('Lead Error:', err);
          this.common.presentToast(
            err.error?.message || 'Something went wrong while saving lead',
            'danger'
          );
        }
      });
    } catch (err) {
      this.common.hideLoading();
      console.error('Submission Error:', err);
    }
  }

  async back() {
    if (this.isEditMode && this.lead.id) {
      this.router.navigate(['/view-detailed-lead', this.lead.id]);
    } else {
      var lastState = await Preferences.get({ key: 'lastState' });
      this.router.navigate([lastState.value || '/tabs/lead']);
    }
  }

}
