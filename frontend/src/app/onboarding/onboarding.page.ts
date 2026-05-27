import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonGrid, IonRow, IonCol, IonIcon, IonButton
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import { peopleOutline, walletOutline, receiptOutline, barChartOutline, arrowForwardOutline } from 'ionicons/icons';
import { Preferences } from '@capacitor/preferences';
import { CommonService } from '../services/common.service';

@Component({
  selector: 'app-onboarding',
  templateUrl: './onboarding.page.html',
  styleUrls: ['./onboarding.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule, FormsModule, IonGrid, IonRow, IonCol, IonIcon, IonButton]
})
export class OnboardingPage implements OnInit {

  hideScreen =true;
  constructor(private router: Router, private common: CommonService) {
    addIcons({ peopleOutline, walletOutline, receiptOutline, barChartOutline, arrowForwardOutline });
  }

  async ngOnInit() {
    this.common.showLoading();
     const { value: accessToken } = await Preferences.get({ key: 'accessToken' });
        if (!accessToken) {

            const { value: hasSeenOnboarding } = await Preferences.get({ key: 'hasSeenOnboarding' })
            if (hasSeenOnboarding) {
              this.common.hideLoading();
                this.router.navigate(['/login'], { replaceUrl: true });
                return;
            }
            else{
              this.common.hideLoading();
              this.hideScreen =false;
            }
        }
        const { value: userRole } = await Preferences.get({ key: 'userRole' });
        if (userRole) {
            if (userRole !== "Staff") {
              this.common.hideLoading();
                this.router.navigate(['/tabs/dashboard']);
            }
            else {
              this.common.hideLoading();
                this.router.navigate(['/visitor-entry']);
            }
        }
  }

  async finishOnboarding() {
    await Preferences.set({
      key: 'hasSeenOnboarding',
      value: 'true',
    });
    this.router.navigate(['/login']);
  }

}
