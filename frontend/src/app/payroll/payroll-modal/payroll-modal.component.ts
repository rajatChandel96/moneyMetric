import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonButton,
  IonItem, IonLabel, IonInput, IonNote, IonIcon, IonGrid, IonRow, IonCol,
  IonCard, IonCardContent, ModalController
} from '@ionic/angular/standalone';

import { addIcons } from 'ionicons';
import { cloudDownloadOutline, walletOutline, calendarOutline, removeCircleOutline, receiptOutline, checkmarkCircleOutline, createOutline } from 'ionicons/icons';
import { CommonService } from '../../services/common.service';



import { PayrollService } from '../../services/payroll.service';

@Component({
  selector: 'app-payroll-modal',
  templateUrl: './payroll-modal.component.html',
  styleUrls: ['./payroll-modal.component.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonButton,
    IonItem, IonLabel, IonInput, IonNote, IonIcon, IonGrid, IonRow, IonCol,
    IonCard, IonCardContent
  ]
})
export class PayrollModalComponent implements OnInit {

  @Input() entry: any;

  localEntry: any;
  showPreview = false;

  constructor(
    private modalCtrl: ModalController,
    private payrollService: PayrollService,
    private commonService: CommonService
  ) {
    addIcons({ cloudDownloadOutline, walletOutline, calendarOutline, removeCircleOutline, receiptOutline, checkmarkCircleOutline, createOutline });
  }




  ngOnInit() {
    this.localEntry = JSON.parse(JSON.stringify(this.entry));
    // Ensure numeric fields
    this.localEntry.workingDays = Number(this.localEntry.workingDays) || 30;
    this.localEntry.presentDays = Number(this.localEntry.presentDays) || 0;
    this.localEntry.baseSalary = Number(this.localEntry.baseSalary) || 0;
    this.localEntry.hra = Number(this.localEntry.hra) || 0;
    this.localEntry.incentives = Number(this.localEntry.incentives) || 0;
    this.localEntry.specialAllowance = Number(this.localEntry.specialAllowance) || 0;
    this.localEntry.employeePf = Number(this.localEntry.employeePf) || 0;
    this.localEntry.employeeEsic = Number(this.localEntry.employeeEsic) || 0;
    this.localEntry.deductions = Number(this.localEntry.deductions) || 0;

    this.calculate();
  }

  calculate() {
    // Gross = Adjusted Base + HRA + Incentives + Special Allowance
    this.localEntry.grossSalary = Math.floor(
      this.localEntry.baseSalary +
      this.localEntry.hra +
      this.localEntry.incentives +
      this.localEntry.specialAllowance
    );

    // Total Deductions = PF + ESIC + Other Deductions
    const totalDeductions =
      this.localEntry.employeePf +
      this.localEntry.employeeEsic +
      this.localEntry.deductions;

    // Net = Gross - Total Deductions
    this.localEntry.netSalary = Math.floor(this.localEntry.grossSalary - totalDeductions);

    if (this.localEntry.netSalary < 0) this.localEntry.netSalary = 0;
  }

  getInitials(): string {
    return this.localEntry?.employeeName?.charAt(0) || '?';
  }


  togglePreview() {
    this.showPreview = !this.showPreview;
  }

  cancel() {
    this.modalCtrl.dismiss(null, 'cancel');
  }

  updateStatus(status: 'DRAFT' | 'PROCESSED') {
    const payload = {
      payrollId: this.localEntry.id,
      incentives: this.localEntry.incentives,
      deductions: this.localEntry.deductions,
      netSalary: this.localEntry.netSalary,
      status: status
    };

    this.payrollService.updatePayslip(payload).subscribe({
      next: (res) => {
        this.localEntry.status = status;
        this.modalCtrl.dismiss(this.localEntry, 'updated');
      },
      error: (err) => {
        console.error('Update failed', err);
      }
    });
  }

  downloadPayslip() {
    this.payrollService.downloadPayslip(this.localEntry);
  }
}




