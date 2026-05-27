import { Component, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonLabel, IonIcon, IonItem, IonInput, IonCheckbox, IonText, IonButton,
  ToastController, IonInputOtp, IonModal, IonTitle, IonToolbar, IonButtons, IonHeader
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline } from 'ionicons/icons';
import { Router } from '@angular/router';
import { LoginService } from '../services/login.service';
import { Preferences } from '@capacitor/preferences';
import { CommonService } from '../services/common.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    IonContent, CommonModule, FormsModule, IonLabel, IonIcon, IonItem, IonInput, IonCheckbox, IonText, IonButton, IonInputOtp,
    IonModal, IonTitle, IonToolbar, IonButtons, IonHeader
  ]
})
export class LoginPage implements OnDestroy {

  userId: string = '';
  otpValue: string = '';
  isOtpStep: boolean = false;

  isTermsModalOpen: boolean = false;
  isPrivacyModalOpen: boolean = false;

  // OTP related variables
  resendCountdown: number = 120; // 2 minutes in seconds
  expiryCountdown: number = 300; // 5 minutes in seconds
  canResend: boolean = false;
  isOtpExpired: boolean = false;
  timerInterval: any;
  display = false;

  constructor(
    private router: Router,
    private toastCtrl: ToastController,
    private loginService: LoginService,
    private common: CommonService,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({ closeOutline });
  }

  async ionViewWillEnter() {
    this.isOtpStep = false;
    const { value: accessToken } = await Preferences.get({ key: 'accessToken' });
    if (accessToken) {
      const { value: userRole } = await Preferences.get({ key: 'userRole' });
      if (userRole) {
        if (userRole !== "Staff") {
          this.router.navigate(['/tabs/dashboard']);
        }
        else {
          this.router.navigate(['/visitor-entry']);
        }
      }
    }
    else {
      this.display = true;
    }
  }

  ionViewWillLeave() {
    this.stopTimers();
  }

  ngOnDestroy() {
    this.stopTimers();
  }

  async singInUser() {
    const mobileNumber = this.userId.trim();
    const isValidMobile = /^[0-9]{10}$/.test(mobileNumber);

    if (!isValidMobile) {
      this.common.presentToast('Please enter a valid 10-digit mobile number', 'warning');
      return;
    }

    await this.common.showLoading('Sending OTP...');
    this.loginService.sendOtp(mobileNumber).subscribe({
      next: async (res) => {
        await this.common.hideLoading();
        this.common.presentToast(res.message, res.success ? 'success' : 'danger');
        if (res.success) {
          await Preferences.set({ key: 'mobileNo', value: mobileNumber });
          this.otpValue = ''; // Clear previous OTP if any
          this.isOtpStep = true;
          this.startTimers();
        }
      },
      error: async (err) => {
        await this.common.hideLoading();
        this.common.presentToast(err.error.message, 'danger');
      }
    });
  }

  startTimers() {
    this.resendCountdown = 120;
    this.expiryCountdown = 300;
    this.canResend = false;
    this.isOtpExpired = false;

    this.stopTimers(); // Clear existing if any

    this.timerInterval = setInterval(() => {
      if (this.resendCountdown > 0) {
        this.resendCountdown--;
      } else {
        this.canResend = true;
      }

      if (this.expiryCountdown > 0) {
        this.expiryCountdown--;
      } else {
        this.isOtpExpired = true;
        this.stopTimers();
        this.common.presentToast('OTP has expired. Please resend.', 'danger');
      }
      this.cdr.detectChanges();
    }, 1000);
  }

  stopTimers() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  async resendOtp() {
    if (!this.canResend) return;

    await this.common.showLoading('Resending OTP...');
    this.loginService.sendOtp(this.userId).subscribe({
      next: async (res) => {
        await this.common.hideLoading();
        this.common.presentToast('OTP Resent Successfully', 'success');
        this.startTimers();
      },
      error: async (err) => {
        await this.common.hideLoading();
        this.common.presentToast('Error resending OTP', 'danger');
      }
    });
  }

  async verifyOtp() {
    if (this.isOtpExpired) {
      this.common.presentToast('OTP has expired. Please resend.', 'danger');
      return;
    }

    const otpCode = this.otpValue ? this.otpValue.toString().trim() : '';

    if (otpCode.length < 6) {
      this.common.presentToast('Please enter the complete 6-digit OTP code', 'warning');
      return;
    }

    await this.common.showLoading('Verifying OTP...');
    this.loginService.loginOtp(this.userId, otpCode).subscribe({
      next: async (res: any) => {
        await this.common.hideLoading();
        if (res.success) {
          const user = res.data;

          if (user) {
            if (user.token) await this.common.setStorage('accessToken', user.token);
            if (user.role) {
              const cleaned = user.role.replace("ROLE_", "");
              user.role = cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
              await this.common.setStorage('userRole', user.role);
            }
            if (user.name) await this.common.setStorage('userName', user.name);
            if (user.id) await this.common.setStorage('userId', user.id);
            if (user.mobile) await this.common.setStorage('mobileNo', user.mobile);
            if (user.designation) await this.common.setStorage('designation', user.designation);
            if (user.email) await this.common.setStorage('email', user.email);
            if (user.branchId) await this.common.setStorage('branchId', user.branchId);
          }

          this.common.presentToast('Login Successful', 'success');
          this.stopTimers();

          const role = user.role;
          if (role !== "Staff") {
            this.router.navigate(['/tabs/dashboard']);
          } else {
            this.router.navigate(['/visitor-entry']);
          }
        }
        else {
          this.common.presentToast(res.message, 'danger');
        }
      },
      error: async (err) => {
        await this.common.hideLoading();
        this.common.presentToast(err.error?.message || 'Invalid OTP. Please try again.', 'danger');
        console.error('OTP Verification Error:', err);
      }
    });
  }

  goBackToMobile() {
    this.isOtpStep = false;
    this.stopTimers();
  }

  openTermsModal() {
    this.isTermsModalOpen = true;
  }

  closeTermsModal() {
    this.isTermsModalOpen = false;
  }

  openPrivacyModal() {
    this.isPrivacyModalOpen = true;
  }

  closePrivacyModal() {
    this.isPrivacyModalOpen = false;
  }

}

