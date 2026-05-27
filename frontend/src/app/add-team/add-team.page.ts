import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar,
  IonButton, IonButtons, IonBackButton,
  IonInput, IonSelect, IonSelectOption, IonFooter, ToastController,
  IonToggle, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  personOutline, callOutline, mailOutline, briefcaseOutline, shieldOutline,
  locationOutline, cashOutline, calendarOutline, walletOutline, trendingUpOutline,
  documentTextOutline, homeOutline, cardOutline, businessOutline,
  keypadOutline, codeOutline, shieldCheckmarkOutline, fingerPrintOutline,
  medkitOutline, alertCircleOutline, checkmarkCircleOutline, personAddOutline
} from 'ionicons/icons';
import { Router, ActivatedRoute } from '@angular/router';
import { TeamService } from '../services/team.service';
import { CommonService } from '../services/common.service';

@Component({
  selector: 'app-add-team',
  templateUrl: './add-team.page.html',
  styleUrls: ['./add-team.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, ReactiveFormsModule,
    IonButton, IonButtons, IonBackButton,
    IonInput, IonSelect, IonSelectOption, IonFooter, IonToggle, IonIcon
  ]
})
export class AddTeamPage implements OnInit {
  teamForm: FormGroup;
  isEditMode: boolean = false;
  userId: string | null = null;
  officeLocations: any[] = [];

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private teamService: TeamService,
    private toastController: ToastController,
    private commonService: CommonService
  ) {
    addIcons({
      personOutline, callOutline, mailOutline, briefcaseOutline, shieldOutline,
      locationOutline, cashOutline, calendarOutline, walletOutline, trendingUpOutline,
      documentTextOutline, homeOutline, cardOutline, businessOutline,
      keypadOutline, codeOutline, shieldCheckmarkOutline, fingerPrintOutline,
      medkitOutline, alertCircleOutline, checkmarkCircleOutline, personAddOutline
    });
    this.teamForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      mobile: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
      role: ['', Validators.required],
      designation: ['', Validators.required],
      address: ['', Validators.required],
      panNumber: ['', [Validators.required, Validators.pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i)]],
      bankName: ['', Validators.required],
      bankAccount: ['', Validators.required],
      ifscCode: ['', [Validators.required, Validators.pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/i)]],
      branchId: ['', Validators.required],
      dateOfJoining: ['', Validators.required],
      ctc: ['', [Validators.required, Validators.min(0)]],
      salaryStartDate: ['', Validators.required],
      newCtc: [''],
      newEffectiveDate: [''],
      isIncrementing: [false],
      hasPfEsic: [false],
      uan: [''],
      esicNumber: ['']
    });

    // Handle conditional validation for Increment
    this.teamForm.get('isIncrementing')?.valueChanges.subscribe(val => {
      const newCtcControl = this.teamForm.get('newCtc');
      const newEffDateControl = this.teamForm.get('newEffectiveDate');
      if (val) {
        newCtcControl?.setValidators([Validators.required, Validators.min(0)]);
        newEffDateControl?.setValidators([Validators.required]);
      } else {
        newCtcControl?.clearValidators();
        newEffDateControl?.clearValidators();
        newCtcControl?.reset('');
        newEffDateControl?.reset('');
      }
      newCtcControl?.updateValueAndValidity();
      newEffDateControl?.updateValueAndValidity();
    });

    // Handle conditional validation for PF & ESIC
    this.teamForm.get('hasPfEsic')?.valueChanges.subscribe(val => {
      const uanControl = this.teamForm.get('uan');
      const esicControl = this.teamForm.get('esicNumber');
      if (val) {
        uanControl?.setValidators([Validators.required, Validators.pattern('^[0-9]{12}$')]);
        esicControl?.setValidators([Validators.required]);
      } else {
        uanControl?.clearValidators();
        esicControl?.clearValidators();
      }
      uanControl?.updateValueAndValidity();
      esicControl?.updateValueAndValidity();
    });

    // Handle conditional validation for Role 'STAFF'
    this.teamForm.get('role')?.valueChanges.subscribe(role => {
      const staffOnlyFields = ['name', 'mobile', 'designation', 'branchId', 'role'];
      const allFields = Object.keys(this.teamForm.controls);

      allFields.forEach(fieldName => {
        if (fieldName === 'role') return; // Always keep role validation

        const control = this.teamForm.get(fieldName);
        if (role === 'STAFF') {
          if (!staffOnlyFields.includes(fieldName)) {
            control?.clearValidators();
          }
        } else {
          // Restore original validators
          this.setOriginalValidators(fieldName, control);
        }
        control?.updateValueAndValidity();
      });
    });
  }

  private setOriginalValidators(fieldName: string, control: any) {
    switch (fieldName) {
      case 'name': control.setValidators([Validators.required, Validators.minLength(3)]); break;
      case 'email': control.setValidators([Validators.required, Validators.email]); break;
      case 'mobile': control.setValidators([Validators.required, Validators.pattern('^[0-9]{10}$')]); break;
      case 'designation': control.setValidators([Validators.required]); break;
      case 'address': control.setValidators([Validators.required]); break;
      case 'panNumber': control.setValidators([Validators.required, Validators.pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i)]); break;
      case 'bankName': control.setValidators([Validators.required]); break;
      case 'bankAccount': control.setValidators([Validators.required]); break;
      case 'ifscCode': control.setValidators([Validators.required, Validators.pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/i)]); break;
      case 'branchId': control.setValidators([Validators.required]); break;
      case 'dateOfJoining': control.setValidators([Validators.required]); break;
      case 'ctc': control.setValidators([Validators.required, Validators.min(0)]); break;
      case 'salaryStartDate': control.setValidators([Validators.required]); break;
    }
  }

  ngOnInit() {
    this.fetchOfficeLocations();
    this.route.queryParams.subscribe(params => {
      if (params['id']) {
        this.userId = params['id'];
        this.isEditMode = true;
        this.loadUserDetails(this.userId!);
      }
    });
  }

  fetchOfficeLocations() {
    this.commonService.getOfficeLocations().subscribe({
      next: (res) => {
        if (res.success) {
          // Only show locations that are currently active
          this.officeLocations = res.data.filter((loc: any) => loc.active === true);
          this.commonService.setOfficeLocation(res.data);
        }
      },
      error: (err) => {
        console.error('Error fetching office locations', err);
      }
    });
  }

  async loadUserDetails(id: string) {
    await this.commonService.showLoading('Loading details...');
    this.teamService.getTeamMemberById(id).subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        if (res.success) {
          this.teamForm.patchValue(res.data);
          this.teamForm.get('role')?.disable();
        }
      },
      error: () => {
        this.commonService.hideLoading();
        this.showToast('Failed to load user details', 'danger');
      }
    });
  }

  async saveMember() {
    if (this.teamForm.valid) {
      const msg = this.isEditMode ? 'Updating member...' : 'Adding member...';
      await this.commonService.showLoading(msg);

      const formData = this.teamForm.getRawValue();
      const request = this.isEditMode
        ? this.teamService.updateTeamMember(this.userId!, formData)
        : this.teamService.createTeamMember(formData);

      request.subscribe({
        next: (res) => {
          this.commonService.hideLoading();
          if (res.success) {
            this.teamForm.reset();
            const successMsg = this.isEditMode ? 'Member updated successfully' : 'Member added successfully';
            this.showToast(successMsg, 'success');
            this.router.navigate(['/team-list']);
          } else {
            this.showToast(res.message || 'Action failed', 'danger');
          }
        },
        error: (err) => {
          this.commonService.hideLoading();
          console.error('Error saving team member', err);
          this.showToast('Error connecting to server', 'danger');
        }
      });
    }
  }

  async showToast(message: string, color: string = 'dark') {
    const toast = await this.toastController.create({
      message: message,
      duration: 2000,
      color: color
    });
    toast.present();
    return toast;
  }

  back() {
    this.router.navigate(['/team-list'])
  }
}
