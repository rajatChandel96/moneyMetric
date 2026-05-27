import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
    IonContent, IonHeader, IonTitle, IonToolbar,
    IonButtons, IonBackButton, IonLabel, IonInput, IonItem, IonIcon, IonList, IonSelect, IonSelectOption, IonModal, IonDatetime, IonTextarea, IonFooter, IonButton, IonText, IonPopover, IonCard, IonCardHeader, IonCardContent
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { IncomeService } from '../services/income.service';
import { CommonService } from '../services/common.service';
import { addIcons } from 'ionicons';
import { personOutline, personCircleOutline, documentTextOutline, calendarOutline, cashOutline, cardOutline, clipboardOutline, addCircleOutline, saveOutline } from 'ionicons/icons';

@Component({
    selector: 'app-add-income',
    templateUrl: './add-income.page.html',
    styleUrls: ['./add-income.page.scss'],
    standalone: true,
    imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardContent, CommonModule, FormsModule, ReactiveFormsModule, IonButtons, IonBackButton, IonLabel, IonInput, IonItem, IonIcon, IonList, IonSelect, IonSelectOption, IonModal, IonText, IonDatetime, IonTextarea, IonFooter, IonButton, IonPopover]
})
export class AddIncomePage implements OnInit {

    incomeForm!: FormGroup;
    isSubmitted = false;
    isEditMode = false;
    incomeId?: number;
    incomeData?: any;

    constructor(
        private router: Router,
        private fb: FormBuilder,
        private incomeService: IncomeService,
        public common: CommonService
    ) {
        addIcons({ personOutline, personCircleOutline, documentTextOutline, calendarOutline, cashOutline, cardOutline, clipboardOutline, addCircleOutline, saveOutline });

        const navigation = this.router.getCurrentNavigation();
        if (navigation?.extras?.state && navigation.extras.state['income']) {
            this.isEditMode = true;
            this.incomeData = navigation.extras.state['income'];
            this.incomeId = this.incomeData.id;
        }
    }

    ngOnInit() {
        this.incomeForm = this.fb.group({
            clientName: ['', Validators.required],
            loanType: ['', Validators.required],
            disbursedAmount: [null, [Validators.required, Validators.min(1)]],
            disbursedDate: [new Date().toISOString(), Validators.required],
            totalAmount: [null, [Validators.required, Validators.min(0)]],
            paidAmount: [null, [Validators.required, Validators.min(0)]],
            dueAmount: [0],
            incomeType: ["LEAD_INCOME"],
            paymentMode: ['', Validators.required],
            paymentDate: [new Date().toISOString(), Validators.required],
            description: ['']
        });

        // Listen to total and paid amount changes to calculate due amount
        this.incomeForm.get('totalAmount')?.valueChanges.subscribe(() => this.calculateDue());
        this.incomeForm.get('paidAmount')?.valueChanges.subscribe(() => this.calculateDue());

        if (this.isEditMode && this.incomeData) {
            this.incomeForm.patchValue({
                clientName: this.incomeData.clientName,
                loanType: this.incomeData.loanType,
                disbursedAmount: this.incomeData.disbursedAmount,
                disbursedDate: this.incomeData.disbursedDate ? new Date(this.incomeData.disbursedDate).toISOString() : new Date().toISOString(),
                totalAmount: this.incomeData.totalAmount,
                paidAmount: this.incomeData.paidAmount,
                dueAmount: this.incomeData.dueAmount,
                incomeType: this.incomeData.incomeType || 'LEAD_INCOME',
                paymentMode: this.incomeData.paymentMode,
                paymentDate: this.incomeData.paymentDate ? new Date(this.incomeData.paymentDate).toISOString() : new Date().toISOString(),
                description: this.incomeData.leadId ? '' : this.incomeData.description
            });

            this.incomeForm.get('clientName')?.disable();
            this.incomeForm.get('loanType')?.disable();
            this.incomeForm.get('disbursedAmount')?.disable();
            this.incomeForm.get('disbursedDate')?.disable();
            this.incomeForm.get('totalAmount')?.disable();
        }
    }

    calculateDue() {
        const total = this.incomeForm.get('totalAmount')?.value || 0;
        const paid = this.incomeForm.get('paidAmount')?.value || 0;
        this.incomeForm.patchValue({ dueAmount: Math.max(0, total - paid) }, { emitEvent: false });
    }

    isInvalid(controlName: string): boolean {
        const control = this.incomeForm.get(controlName);
        return !!(control && control.invalid && (control.dirty || control.touched || this.isSubmitted));
    }

    async submitIncome() {
        this.isSubmitted = true;
        if (this.incomeForm.invalid) {
            return;
        }

        // Save logic here
        this.common.showLoading(this.isEditMode ? 'Updating income...' : 'Saving income...');
        const incomeData = this.incomeForm.getRawValue();

        if (this.isEditMode) {
            this.incomeService.updateIncome(this.incomeId!, incomeData).subscribe({
                next: async (res) => {
                    this.common.hideLoading();
                    this.common.presentToast('Income updated successfully', 'success');
                    var lastState = await Preferences.get({ key: 'lastState' });
                    this.router.navigate([lastState?.value || '/tabs/income']);
                },
                error: (err) => {
                    this.common.hideLoading();
                    this.common.presentToast(err.error?.message || 'Failed to update income', 'danger');
                    console.error(err);
                }
            });
        } else {
            this.incomeService.createIncome(incomeData).subscribe({
                next: async (res) => {
                    this.common.hideLoading();
                    this.common.presentToast('Income added successfully', 'success');
                    var lastState = await Preferences.get({ key: 'lastState' });
                    this.router.navigate([lastState?.value || '/tabs/income']);
                },
                error: (err) => {
                    this.common.hideLoading();
                    this.common.presentToast(err.error?.message || 'Failed to add income', 'danger');
                    console.error(err);
                }
            });
        }
    }

    async back() {
        var lastState = await Preferences.get({ key: 'lastState' })
        this.router.navigate([lastState?.value || '/tabs/income'])
    }
}
