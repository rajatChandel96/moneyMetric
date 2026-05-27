import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton, IonSegment, IonSegmentButton, IonLabel } from '@ionic/angular/standalone';

@Component({
    selector: 'app-privacy-policy',
    templateUrl: './privacy-policy.page.html',
    styleUrls: ['./privacy-policy.page.scss'],
    standalone: true,
    imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton, IonSegment, IonSegmentButton, IonLabel, CommonModule, FormsModule]
})
export class PrivacyPolicyPage implements OnInit {

    activeSegment: string = 'privacy';

    constructor() { }

    ngOnInit() {
    }

    segmentChanged(event: any) {
        this.activeSegment = event.detail.value;
    }

}
