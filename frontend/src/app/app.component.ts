import { Component, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { LoaderComponent } from './components/loader/loader.component';
import { CommonService } from './services/common.service';
import { CommonModule } from '@angular/common';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: true,
  imports: [IonApp, IonRouterOutlet, LoaderComponent, CommonModule],
})
export class AppComponent implements OnInit {
  constructor(public commonService: CommonService) { }

  async ngOnInit() {
    this.setupStatusBar();
  }

  private async setupStatusBar() {
    if (Capacitor.isNativePlatform()) {
      try {
        await StatusBar.show();
        await StatusBar.setStyle({ style: Style.Light });
        await StatusBar.setBackgroundColor({ color: '#ffffff' });
        await StatusBar.setOverlaysWebView({ overlay: false });
      } catch (err) {
        console.error('StatusBar error:', err);
      }
    }
  }
}
