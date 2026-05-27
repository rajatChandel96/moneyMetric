import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar,
  IonButtons, IonBackButton, IonCard, IonCardHeader, IonCardSubtitle, IonIcon, IonCardContent, IonLabel, IonInput, IonSelect, IonSelectOption,
  IonGrid, IonRow, IonCol, IonItem, IonNote, IonButton, IonToggle
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import { InvoiceService } from '../services/invoice.service';
import { CommonService } from '../services/common.service';
import {
  personOutline, cashOutline, documentTextOutline,
  businessOutline, calendarOutline, walletOutline,
  trendingUpOutline, timeOutline, calculatorOutline,
  receiptOutline, statsChartOutline,
  callOutline, createOutline, layersOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-create-invoice',
  templateUrl: './create-invoice.page.html',
  styleUrls: ['./create-invoice.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, ReactiveFormsModule, IonButtons, IonBackButton, IonCard, IonCardHeader, IonCardSubtitle, IonIcon, IonCardContent, IonLabel, IonInput, IonSelect, IonSelectOption,
    IonGrid, IonRow, IonCol, IonItem, IonNote, IonButton, IonToggle]
})
export class CreateInvoicePage implements OnInit {

  invoiceForm: FormGroup;
  overallTotal: number = 0;
  totalBankExpenses: number = 0;
  amountInWords: string = '';
  isEditMode: boolean = false;
  invoiceId: string | null = null;

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private invoiceService: InvoiceService,
    private common: CommonService
  ) {
    addIcons({
      personOutline, cashOutline, documentTextOutline,
      businessOutline, calendarOutline, walletOutline,
      trendingUpOutline, timeOutline, calculatorOutline,
      receiptOutline, statsChartOutline, callOutline, createOutline, layersOutline
    });

    this.invoiceForm = this.fb.group({
      customerName: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-zA-Z\s]{3,50}$/)]],
      productType: ['', [Validators.required]],
      loanAmount: [null, [Validators.required, Validators.min(1000)]],
      bankName: [''],
      loginFees: [null, [Validators.min(0)]],
      legalFee: [null, [Validators.min(0)]],
      customerMobile: [null, [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
      technicalFee: [null, [Validators.min(0)]],
      loanDocketExpense: [null, [Validators.min(0)]],
      emPercentage: [null, [Validators.min(0), Validators.max(100)]],
      emAmount: [{ value: 0, disabled: false }],
      twoEm: [false],
      firstEmCalAmount: [null],
      secondEmCalAmount: [{ value: 0, disabled: false }],
      secondEmCalPerc: [null],
      secondEmAmount: [{ value: 0, disabled: false }],
      bankProcPercentage: [null, [Validators.min(0), Validators.max(100)]],
      bankProcAmount: [{ value: 0, disabled: false }],
      insurance: [null, [Validators.min(0)]],
      loanRoi: [null, [Validators.min(0), Validators.max(100)]],
      loanTenure: [null, [Validators.min(1), Validators.max(50)]],
      emiAmount: [],
      mvLoanFeesPercentage: [null, [Validators.min(0), Validators.max(100)]],
      mvAmount: [{ value: 0, disabled: false }],
      amountInWords: ['']
    }, { validators: [this.firstEmCalAmountLessThanLoanAmountValidator()] });

    this.setupDynamicValidators();

    // Handle Edit State from Router
    const navigation = this.router.getCurrentNavigation();
    if (navigation?.extras.state && navigation.extras.state['invoice']) {
      const invoice = navigation.extras.state['invoice'];
      this.isEditMode = true;
      this.invoiceId = invoice.id;
      this.invoiceForm.patchValue({
        ...invoice,
        customerMobile: invoice.customerMobile || invoice.mobile
      });
      // Trigger validators initial check
      this.invoiceForm.get('twoEm')?.updateValueAndValidity();
    }
  }

  ngOnInit() {
    this.invoiceForm.valueChanges.subscribe(() => {
      this.calculateTotals();
    });
  }

  calculateTotals() {
    const loanAmount = parseFloat(this.invoiceForm.get('loanAmount')?.value) || 0;

    // Auto calculate amounts from percentages
    const emPerc = parseFloat(this.invoiceForm.get('emPercentage')?.value) || 0;
    const isTwoEm = this.invoiceForm.get('twoEm')?.value;
    let emAmt = 0;
    let secondEmAmt = 0;
    let secondEmCalAmount = 0;

    if (isTwoEm) {
      const firstEmCalAmount = parseFloat(this.invoiceForm.get('firstEmCalAmount')?.value) || 0;
      secondEmCalAmount = loanAmount - firstEmCalAmount;
      const secondEmCalPerc = parseFloat(this.invoiceForm.get('secondEmCalPerc')?.value) || 0;

      emAmt = (firstEmCalAmount * emPerc) / 100;
      secondEmAmt = (secondEmCalAmount * secondEmCalPerc) / 100;
    } else {
      emAmt = (loanAmount * emPerc) / 100;
    }

    const bankPerc = parseFloat(this.invoiceForm.get('bankProcPercentage')?.value) || 0;
    const bankAmt = ((loanAmount * bankPerc) / 100) * 1.18;

    const mvPerc = parseFloat(this.invoiceForm.get('mvLoanFeesPercentage')?.value) || 0;
    const mvAmt = (loanAmount * mvPerc) / 100;

    // EMI Calculation
    const annualRoi = parseFloat(this.invoiceForm.get('loanRoi')?.value) || 0;
    const tenureYears = parseFloat(this.invoiceForm.get('loanTenure')?.value) || 0;
    let emi = 0;

    if (loanAmount > 0 && annualRoi > 0 && tenureYears > 0) {
      const monthlyRoi = annualRoi / 12 / 100;
      const totalMonths = tenureYears * 12;
      emi = (loanAmount * monthlyRoi * Math.pow(1 + monthlyRoi, totalMonths)) / (Math.pow(1 + monthlyRoi, totalMonths) - 1);
    }

    // Patch without emitting event to prevent infinite loop
    this.invoiceForm.patchValue({
      emAmount: emAmt,
      secondEmCalAmount: secondEmCalAmount,
      secondEmAmount: secondEmAmt,
      bankProcAmount: bankAmt,
      mvAmount: mvAmt,
      emiAmount: emi.toFixed(2)
    }, { emitEvent: false });

    // Sum everything
    const login = parseFloat(this.invoiceForm.get('loginFees')?.value) || 0;
    const legal = parseFloat(this.invoiceForm.get('legalFee')?.value) || 0;
    const tech = parseFloat(this.invoiceForm.get('technicalFee')?.value) || 0;
    const docket = parseFloat(this.invoiceForm.get('loanDocketExpense')?.value) || 0;
    const insurance = parseFloat(this.invoiceForm.get('insurance')?.value) || 0;

    this.totalBankExpenses = login + legal + tech + docket + emAmt + secondEmAmt + bankAmt + insurance;
    this.overallTotal = this.totalBankExpenses + mvAmt;

    const rupees = Math.floor(this.overallTotal);
    const paisa = Math.round((this.overallTotal - rupees) * 100);

    let words = '';
    if (rupees > 0) {
      words += this.numberToWords(rupees) + ' RUPEES';
    }

    if (paisa > 0) {
      if (rupees > 0) {
        words += ' AND ' + this.numberToWords(paisa) + ' PAISA';
      } else {
        words += this.numberToWords(paisa) + ' PAISA';
      }
    }

    if (rupees === 0 && paisa === 0) {
      words = 'ZERO RUPEES';
    }

    this.amountInWords = words.trim() + ' ONLY';
    this.invoiceForm.patchValue({ amountInWords: this.amountInWords }, { emitEvent: false });
  }

  numberToWords(num: number): string {
    if (num === 0) return 'ZERO';
    const ones = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
    const tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];
    const scales = ['', 'THOUSAND', 'LAKH', 'CRORE'];

    const getBelowThousand = (n: number): string => {
      let s = '';
      if (n >= 100) {
        s += ones[Math.floor(n / 100)] + ' HUNDRED ';
        n %= 100;
      }
      if (n >= 20) {
        s += tens[Math.floor(n / 10)] + ' ';
        n %= 10;
      }
      if (n > 0) {
        s += ones[n] + ' ';
      }
      return s.trim();
    };

    let word = '';
    let scaleIndex = 0;

    // Indian scale: Crore, Lakh, Thousand
    if (num >= 10000000) {
      word += getBelowThousand(Math.floor(num / 10000000)) + ' CRORE ';
      num %= 10000000;
    }
    if (num >= 100000) {
      word += getBelowThousand(Math.floor(num / 100000)) + ' LAKH ';
      num %= 100000;
    }
    if (num >= 1000) {
      word += getBelowThousand(Math.floor(num / 1000)) + ' THOUSAND ';
      num %= 1000;
    }
    word += getBelowThousand(num);

    return word.trim();
  }

  async saveInvoice() {
    if (this.invoiceForm.invalid) {
      this.invoiceForm.markAllAsTouched();
      this.common.presentToast('Please correct the validation errors in the form', 'warning');
      return;
    }

    const loading = await this.common.showLoading('Saving invoice...');
    const formData = {
      ...this.invoiceForm.getRawValue(),
      overallTotal: this.overallTotal,
      totalBankExpenses: this.totalBankExpenses
    };

    const saveObs = (this.isEditMode && this.invoiceId)
      ? this.invoiceService.updateInvoice(this.invoiceId, formData)
      : this.invoiceService.createInvoice(formData);

    saveObs.subscribe({
      next: (res) => {
        this.common.hideLoading();
        if (res.success) {
          this.common.presentToast(`Invoice ${this.isEditMode ? 'updated' : 'saved'} successfully`, 'success');
          this.router.navigate(['/invoice-list']);
        } else {
          this.common.presentToast(res.message || 'Error saving invoice', 'danger');
        }
      },
      error: (err) => {
        this.common.hideLoading();
        this.common.presentToast(err.error?.message || 'Error connecting to server', 'danger');
        console.error('Invoice save error:', err);
      }

    });
  }

  back() {
    this.router.navigate(['/invoice-list'])
  }

  firstEmCalAmountLessThanLoanAmountValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const isTwoEm = control.get('twoEm')?.value;
      if (!isTwoEm) return null;
      const loanAmount = parseFloat(control.get('loanAmount')?.value) || 0;
      const firstEmCalAmount = parseFloat(control.get('firstEmCalAmount')?.value) || 0;
      if (firstEmCalAmount > loanAmount) {
        control.get('firstEmCalAmount')?.setErrors({ firstEmExceedsLoan: true });
        return { firstEmExceedsLoan: true };
      } else {
        const errors = control.get('firstEmCalAmount')?.errors;
        if (errors && errors['firstEmExceedsLoan']) {
          delete errors['firstEmExceedsLoan'];
          control.get('firstEmCalAmount')?.setErrors(Object.keys(errors).length ? errors : null);
        }
      }
      return null;
    };
  }

  setupDynamicValidators() {
    this.invoiceForm.get('twoEm')?.valueChanges.subscribe((isTwoEm) => {
      const firstEmCalAmountCtrl = this.invoiceForm.get('firstEmCalAmount');
      const secondEmCalPercCtrl = this.invoiceForm.get('secondEmCalPerc');
      if (isTwoEm) {
        firstEmCalAmountCtrl?.setValidators([Validators.min(1)]);
        secondEmCalPercCtrl?.setValidators([Validators.min(0), Validators.max(100)]);
      } else {
        firstEmCalAmountCtrl?.clearValidators();
        secondEmCalPercCtrl?.clearValidators();
      }
      firstEmCalAmountCtrl?.updateValueAndValidity();
      secondEmCalPercCtrl?.updateValueAndValidity();
    });
  }

}
