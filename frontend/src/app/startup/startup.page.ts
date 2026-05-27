import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';

@Component({
    selector: 'app-startup',
    templateUrl: './startup.page.html',
    styleUrls: ['./startup.page.scss'],
    standalone: true,
    imports: [IonContent, CommonModule, FormsModule]
})
export class StartupPage implements AfterViewInit {

    @ViewChild('videoPlayer') videoPlayer!: ElementRef<HTMLVideoElement>;
    videoLoaded = false;

    constructor(private router: Router) { }

    ngAfterViewInit() {
        if (this.videoPlayer && this.videoPlayer.nativeElement) {
            const video = this.videoPlayer.nativeElement;
            
            // Explicitly set attributes for mobile compatibility
            video.muted = true;
            video.setAttribute('muted', '');
            video.setAttribute('playsinline', '');
            
            // Try playing
            const playPromise = video.play();
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    // Video is playing
                }).catch(error => {
                    console.log('Video play error:', error);
                    // If video fails to play, it might be due to interaction policy
                    // We'll show it anyway if it starts or just go to onVideoEnd after timeout
                    setTimeout(() => this.onVideoEnd(), 5000);
                });
            }
        }
    }

    onVideoPlay() {
        // Only set this to true when the video has actually started playing
        this.videoLoaded = true;
    }

    async onVideoEnd() {
        const { value: accessToken } = await Preferences.get({ key: 'accessToken' });
        if (!accessToken) {

            const { value: hasSeenOnboarding } = await Preferences.get({ key: 'hasSeenOnboarding' })
            if (!hasSeenOnboarding) {
                this.router.navigate(['/onboarding'], { replaceUrl: true });
                return;
            }
            else {
                this.router.navigate(['/login'], { replaceUrl: true });
                return;
            }
        }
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

}
