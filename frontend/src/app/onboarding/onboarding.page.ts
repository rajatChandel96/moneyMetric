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

@Component({
  selector: 'app-onboarding',
  templateUrl: './onboarding.page.html',
  styleUrls: ['./onboarding.page.scss'],
  standalone: true,
  imports: [IonContent, CommonModule, FormsModule, IonGrid, IonRow, IonCol, IonIcon, IonButton]
})
export class OnboardingPage implements OnInit {

  constructor(private router: Router) {
    addIcons({ peopleOutline, walletOutline, receiptOutline, barChartOutline, arrowForwardOutline });
  }

  ngOnInit() {
  }

  async finishOnboarding() {
    await Preferences.set({
      key: 'hasSeenOnboarding',
      value: 'true',
    });
    this.router.navigate(['/login']);
  }

}
