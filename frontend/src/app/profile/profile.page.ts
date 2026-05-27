import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonAvatar, IonButtons, IonIcon, IonCard, IonCardContent, IonBadge, IonGrid, IonRow, IonCol, IonList, IonItem, IonLabel
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { CommonService } from '../services/common.service';
import { addIcons } from 'ionicons';
import {
  personOutline, notificationsOutline, shieldCheckmarkOutline, settingsOutline,
  helpCircleOutline, logOutOutline, peopleOutline, calendarOutline,
  idCardOutline, walletOutline, arrowBackOutline, pinOutline, calendarClearOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule, FormsModule, IonAvatar, IonButtons, IonIcon, IonCard, IonCardContent, IonBadge, IonGrid, IonRow, IonCol, IonList, IonItem, IonLabel]
})
export class ProfilePage {

  userRole: any = 'admin';
  userName: string = '';
  designation: string = '';
  constructor(private router: Router, public common: CommonService) {
    addIcons({
      personOutline, notificationsOutline, shieldCheckmarkOutline, settingsOutline,
      helpCircleOutline, logOutOutline, peopleOutline, calendarOutline,
      idCardOutline, walletOutline, arrowBackOutline, pinOutline, calendarClearOutline
    });
  }

  async ionViewWillEnter() {
    const { value: role } = await Preferences.get({ key: 'userRole' });
    if (role) this.userRole = role;
    const { value: name } = await Preferences.get({ key: 'userName' });
    if (name) this.userName = name;
    const { value: designation } = await Preferences.get({ key: 'designation' });
    if (designation) this.designation = designation;
  }

  async backToTabs() {
    const { value: pastState } = await Preferences.get({ key: 'lastState' });
    this.router.navigate([pastState])
  }

  goToTeam() {
    this.router.navigate(['/team-list'])
  }

  goToAttendence() {
    if (this.userRole === 'Admin') {
      this.router.navigate(['/attendance'])
    }
    else {
      this.router.navigate(['/markAttendence'])
    }
  }

  goToVisitorLog() {
    this.router.navigate(['/visitor-log'])
  }

  goToPayroll() {
    const role = (this.userRole || '').toLowerCase();
    if (role === 'admin') {
      this.router.navigate(['/payroll']);
    } else {
      this.router.navigate(['/my-payslips']);
    }
  }

  goToPrivacyPolicy() {
    this.router.navigate(['/privacy-policy']);
  }

  goToHelpSupport() {
    this.router.navigate(['/help-support']);
  }

  goToOfficeLocation() {
    this.router.navigate(['/add-office-location']);
  }

  goToManageLeave() {
    this.router.navigate(['/manage-leave']);
  }

  async logout() {
    await Preferences.clear();
    await Preferences.set({ key: 'hasSeenOnboarding', value: 'true' });
    this.router.navigate(['/login']);
  }

}
