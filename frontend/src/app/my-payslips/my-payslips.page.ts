import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
    IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
    IonList, IonItem, IonLabel, IonNote, IonIcon, IonCard, IonCardContent, IonBadge, IonButton,
    IonSelect, IonSelectOption
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { trendingUpOutline, cloudDownloadOutline, receiptOutline, walletOutline, analyticsOutline, chevronDownOutline, chevronUpOutline, checkmarkDoneCircleOutline } from 'ionicons/icons';
import { PayrollService } from '../services/payroll.service';
import { CommonService } from '../services/common.service';

@Component({
    selector: 'app-my-payslips',
    templateUrl: './my-payslips.page.html',
    styleUrls: ['./my-payslips.page.scss'],
    standalone: true,
    imports: [
        IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
        IonList, IonItem, IonLabel, IonNote, IonIcon, IonCard, IonCardContent, IonBadge, IonButton,
        IonSelect, IonSelectOption,
        CommonModule, FormsModule
    ]
})
export class MyPayslipsPage implements OnInit {

    selectedYear = new Date().getFullYear().toString();
    payslips: any[] = [];
    years: string[] = [];
    totalEarnings = 0;
    isLoading = false;
    expandedSlips: Set<string> = new Set();

    constructor(
        private payrollService: PayrollService,
        private common: CommonService
    ) {
        addIcons({
            trendingUpOutline, cloudDownloadOutline, receiptOutline,
            walletOutline, analyticsOutline, chevronDownOutline, chevronUpOutline, checkmarkDoneCircleOutline
        });
    }

    ngOnInit() {
        this.generateYears();
        this.loadPayslips();
    }

    generateYears() {
        const currentYear = new Date().getFullYear();
        const startYear = 2024;
        this.years = [];
        for (let i = currentYear; i >= startYear; i--) {
            this.years.push(i.toString());
        }
    }

    loadPayslips() {
        this.isLoading = true;
        this.common.showLoading('Fetching your payslips...');
        this.payrollService.getMyPayslip(this.selectedYear).subscribe({
            next: (res: any) => {
                console.log('Payslips Response:', res);

                // Handle different response structures: { data: [] } or just []
                let rawData = [];
                if (Array.isArray(res)) {
                    rawData = res;
                } else if (res && res.data && Array.isArray(res.data)) {
                    rawData = res.data;
                } else if (res && Array.isArray(res.data)) {
                    rawData = res.data;
                }

                const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

                // Map and format data
                const mappedData = rawData.map((slip: any) => {
                    let monthName = slip.month;
                    // If month is a number (string or number type), convert to name
                    if (monthName && !isNaN(parseInt(monthName))) {
                        const mIndex = parseInt(monthName) - 1;
                        if (mIndex >= 0 && mIndex < 12) {
                            monthName = monthNames[mIndex];
                        }
                    }
                    return {
                        ...slip,
                        month: monthName || 'Unknown'
                    };
                });
                this.payslips = mappedData;

                this.calculateTotalEarnings();
                this.isLoading = false;
                this.common.hideLoading();
            },
            error: (err) => {
                console.error('Error fetching payslips', err);
                this.isLoading = false;
                this.common.hideLoading();
                this.common.presentToast(err.error?.message || 'Failed to load payslips', 'danger');
            }
        });
    }

    calculateTotalEarnings() {
        this.totalEarnings = this.payslips.reduce((sum, item) => sum + (Number(item.netSalary) || 0), 0);
    }

    toggleExpand(month: string) {
        if (this.expandedSlips.has(month)) {
            this.expandedSlips.delete(month);
        } else {
            this.expandedSlips.add(month);
        }
    }

    isExpanded(month: string): boolean {
        return this.expandedSlips.has(month);
    }

    downloadSlip(slip: any) {
        this.payrollService.downloadPayslip(slip);
    }

}


