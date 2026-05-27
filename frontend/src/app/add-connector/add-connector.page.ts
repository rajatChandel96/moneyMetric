import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar,
  IonButton, IonButtons, IonBackButton,
  IonInput, IonIcon
} from '@ionic/angular/standalone';
import { Router, ActivatedRoute } from '@angular/router';
import { addIcons } from 'ionicons';
import {
  personOutline, calendarOutline, locationOutline, personAddOutline,
  businessOutline, callOutline, mailOutline, alertCircleOutline,
  createOutline, saveOutline, addOutline
} from 'ionicons/icons';
import { ConnectorService } from '../services/connector.service';
import { CommonService } from '../services/common.service';

@Component({
  selector: 'app-add-connector',
  templateUrl: './add-connector.page.html',
  styleUrls: ['./add-connector.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, ReactiveFormsModule,
    IonButton, IonButtons, IonBackButton,
    IonInput, IonIcon
  ]
})
export class AddConnectorPage implements OnInit {
  connectorForm!: FormGroup;
  isEditMode: boolean = false;
  connectorId: string | null = null;
  connectorOldData: any = null;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private connectorService: ConnectorService,
    public commonService: CommonService
  ) {
    addIcons({
      personOutline, calendarOutline, locationOutline, personAddOutline,
      businessOutline, callOutline, mailOutline, alertCircleOutline,
      createOutline, saveOutline, addOutline
    });
    this.initForm();
  }

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.connectorId = params['id'];
        this.loadConnectorData();
      }
    });
  }

  loadConnectorData() {
    if (this.connectorId) {
      this.commonService.showLoading('Loading connector details...');
      this.connectorService.getConnectorById(this.connectorId).subscribe({
        next: (res) => {
          this.commonService.hideLoading();
          if (res && res.data) {
            this.connectorOldData = res.data;
            this.connectorForm.patchValue({
              name: res.data.name,
              email: res.data.email,
              mobile: res.data.mobile,
              designation: res.data.designation
            });
          }
        },
        error: (err) => {
          this.commonService.hideLoading();
          this.commonService.presentToast(err.error?.message || 'Failed to load connector details', 'danger');
        }
      });
    }
  }

  initForm() {
    this.connectorForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      email: ['', [Validators.email]],
      mobile: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
      designation: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]]
    });
  }

  back() {
    this.router.navigate(['/tabs/connectors']);
  }

  async submit() {
    if (this.connectorForm.valid) {
      const modeText = this.isEditMode ? 'Updating' : 'Adding';
      await this.commonService.showLoading(`${modeText} connector...`);
      if (this.isEditMode && this.connectorId) {
        const formData = {
          ...this.connectorForm.value,
          referredBy: this.connectorOldData.referredBy
        };
        this.connectorService.updateConnector(this.connectorId, formData).subscribe({
          next: (res) => {
            this.commonService.hideLoading();
            this.commonService.presentToast('Connector updated successfully', 'success');
            this.back();
          },
          error: (err) => {
            this.commonService.hideLoading();
            this.commonService.presentToast(err.error?.message || 'Failed to update connector. Please try again.', 'danger');
            console.error('Error updating connector:', err);
          }
        });
      } else {
        const userId = await this.commonService.getStorage('userId');
        const formData = {
          ...this.connectorForm.value,
          referredBy: userId
        };
        this.connectorService.createConnector(formData).subscribe({
          next: (res) => {
            this.commonService.hideLoading();
            this.connectorForm.reset();
            this.commonService.presentToast('Connector added successfully', 'success');
            this.back();
          },
          error: (err) => {
            this.commonService.hideLoading();
            this.commonService.presentToast(err.error?.message || 'Failed to add connector. Please try again.', 'danger');
            console.error('Error creating connector:', err);
          }
        });
      }
    }
  }

}
