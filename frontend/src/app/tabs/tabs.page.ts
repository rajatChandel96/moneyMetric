import { Component, EnvironmentInjector, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonTabs, IonIcon, IonTabBar, IonTabButton, IonLabel } from '@ionic/angular/standalone';
import { CommonModule } from '@angular/common';
import { Preferences } from '@capacitor/preferences';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  imports: [CommonModule, IonTabs, IonTabBar, IonIcon, IonTabButton, IonLabel],
})
export class TabsPage implements OnInit {
  public environmentInjector = inject(EnvironmentInjector);
  currentTab = "Money Metric";
  userRole: string = 'Admin'; // Default

  constructor(private router: Router) { }

  async ngOnInit() {
    const { value: role } = await Preferences.get({ key: 'userRole' });
    if (role) this.userRole = role;
  }

  tabChange(value: any) {
    this.currentTab = value
  }
}
