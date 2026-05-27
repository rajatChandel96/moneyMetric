import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
    IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
    IonSegment, IonSegmentButton, IonLabel, IonList, IonItem, IonBadge,
    IonButton, IonIcon, IonCard, IonCardContent, IonAvatar, IonSkeletonText,
    IonRefresher, IonRefresherContent, IonPopover, IonDatetime
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
    checkmarkCircleOutline, closeCircleOutline, calendarOutline,
    personOutline, timeOutline, documentTextOutline, alertCircleOutline,
    chevronForwardOutline, chevronBackOutline, pinOutline,
    checkmarkDoneCircleOutline, calendarClearOutline, closeOutline,
    checkmarkOutline, chevronDownOutline, chevronUpOutline, bookmarkOutline,
    chatbubbleEllipsesOutline
} from 'ionicons/icons';
import { AttendanceService } from '../services/attendance.service';
import { CommonService } from '../services/common.service';

@Component({
    selector: 'app-manage-leave',
    templateUrl: './manage-leave.page.html',
    styleUrls: ['./manage-leave.page.scss'],
    standalone: true,
    imports: [
        IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
        IonSegment, IonSegmentButton, IonLabel, IonList, IonItem, IonBadge,
        IonButton, IonIcon, IonCard, IonCardContent, IonAvatar, IonSkeletonText,
        IonRefresher, IonRefresherContent, IonPopover, IonDatetime,
        CommonModule, FormsModule
    ]
})
export class ManageLeavePage implements OnInit {

    activeTab: 'pending' | 'monthly' = 'pending';
    pendingLeaves: any[] = [];
    monthlyLeaves: any[] = [];
    isLoading = false;
    currentMonth: Date = new Date();

    constructor(
        private attendanceService: AttendanceService,
        private common: CommonService
    ) {
        addIcons({
            checkmarkCircleOutline, closeCircleOutline, calendarOutline,
            personOutline, timeOutline, documentTextOutline, alertCircleOutline,
            chevronForwardOutline, chevronBackOutline, pinOutline,
            checkmarkDoneCircleOutline, calendarClearOutline, closeOutline,
            checkmarkOutline, chevronDownOutline, chevronUpOutline, bookmarkOutline,
            chatbubbleEllipsesOutline
        });
    }

    ngOnInit() {
    }

    ionViewWillEnter() {
        this.fetchLeaves();
    }

    get formattedMonth(): string {
        return this.currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }

    get ionDate(): string {
        const d = this.currentMonth;
        return new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString();
    }

    changeMonth(direction: number) {
        const newDate = new Date(this.currentMonth);
        newDate.setMonth(newDate.getMonth() + direction);
        this.currentMonth = newDate;
        this.fetchLeaves();
    }

    onMonthChange(event: any) {
        this.currentMonth = new Date(event.detail.value);
        this.fetchLeaves();
    }

    segmentChanged(event: any) {
        this.activeTab = event.detail.value;
        this.fetchLeaves();
    }

    fetchLeaves(event?: any) {
        if (!event) this.isLoading = true;

        let startDate = null;
        let endDate = null;

        if (this.activeTab === 'monthly') {
            const year = this.currentMonth.getFullYear();
            const month = this.currentMonth.getMonth();
            startDate = new Date(year, month, 1).toLocaleDateString('sv-SE');
            endDate = new Date(year, month + 1, 0).toLocaleDateString('sv-SE');
        }

        const payload = {
            status: this.activeTab === 'pending' ? 'PENDING' : null,
            startDate: startDate,
            endDate: endDate
        };

        this.attendanceService.getAllLeave(payload).subscribe({
            next: (res) => {
                this.isLoading = false;
                if (event) event.target.complete();
                if (res.success) {
                    if (this.activeTab === 'pending') {
                        this.pendingLeaves = res.data;
                    } else {
                        this.monthlyLeaves = res.data;
                    }
                }
            },
            error: (err) => {
                this.isLoading = false;
                if (event) event.target.complete();
                console.error('Error fetching leaves', err);
                this.common.presentToast(err.error?.message || 'Failed to load leave requests', 'danger');
            }
        });
    }

    async approveLeave(leave: any) {
        const confirm = await this.common.presentAlert('Approve Leave', `Are you sure you want to approve the leave request for ${leave.employeeName}?`, [
            { text: 'Cancel', role: 'cancel' },
            {
                text: 'Approve',
                handler: () => {
                    this.common.showLoading('Approving Request...');
                    this.attendanceService.approveLeave(leave.id).subscribe({
                        next: (res) => {
                            this.common.hideLoading();
                            if (res.success) {
                                this.common.presentToast('Leave approved successfully', 'success');
                                this.fetchLeaves();
                            } else {
                                this.common.presentToast(res.message || 'Approval failed', 'danger');
                            }
                        },
                        error: (err) => {
                            this.common.hideLoading();
                            this.common.presentToast(err.error?.message || 'Error processing approval', 'danger');
                        }
                    });
                }
            }
        ]);
    }

    async rejectLeave(leave: any) {
        const confirm = await this.common.presentAlert('Reject Leave', `Are you sure you want to reject the leave request for ${leave.employeeName}?`, [
            { text: 'Cancel', role: 'cancel' },
            {
                text: 'Reject',
                handler: () => {
                    this.common.showLoading('Rejecting Request...');
                    this.attendanceService.rejectLeave(leave.id).subscribe({
                        next: (res) => {
                            this.common.hideLoading();
                            if (res.success) {
                                this.common.presentToast('Leave request rejected', 'warning');
                                this.fetchLeaves();
                            } else {
                                this.common.presentToast(res.message || 'Rejection failed', 'danger');
                            }
                        },
                        error: (err) => {
                            this.common.hideLoading();
                            this.common.presentToast(err.error?.message || 'Error processing rejection', 'danger');
                        }
                    });
                }
            }
        ]);
    }

    getInitials(name: string): string {
        if (!name) return '??';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    }

    formatDate(dateStr: string): string {
        if (!dateStr) return 'N/A';
        return new Date(dateStr).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    }
}
