import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar,
  IonButtons, IonBackButton, IonIcon, IonLabel, IonSelect, IonSelectOption, IonInput, IonItem, IonPopover, IonDatetime, IonTextarea, IonFooter, IonButton,
  IonCard,
  IonCardHeader,
  IonCardContent
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { CategoryService } from '../services/category.service';
import { CommonService } from '../services/common.service';
import { ExpenseService } from '../services/expense.service';
import { AlertController } from '@ionic/angular/standalone';

@Component({
  selector: 'app-add-expense',
  templateUrl: './add-expense.page.html',
  styleUrls: ['./add-expense.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonHeader, IonCard, IonCardHeader, IonCardContent, IonTitle, IonToolbar, IonSelect, IonSelectOption,
    CommonModule, FormsModule, ReactiveFormsModule, IonButtons, IonBackButton, IonIcon, IonLabel,
    IonInput, IonItem, IonPopover, IonDatetime, IonTextarea, IonFooter, IonButton
  ]
})
export class AddExpensePage {

  expenseForm: FormGroup;
  pageTitle: string = 'Add Expense';
  expenseId: number | null = null;
  approvalStatus: string | null = null;

  categories: any[] = [];

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private categoryService: CategoryService,
    private commonService: CommonService,
    private alertController: AlertController,
    private expenseService: ExpenseService
  ) {
    this.expenseForm = this.fb.group({
      categoryId: ['', Validators.required],
      purpose: ['', [Validators.required, Validators.minLength(3)]],
      amount: [null, [Validators.required, Validators.min(1)]],
      expenseDate: [new Date().toLocaleString('sv-SE').replace(' ', 'T'), Validators.required],
      paymentMode: [''],
      paymentBy: [''],
      account: [''],
      paymentTo: [''],
      paymentStatus: ['unpaid', Validators.required],
      notes: ['']
    });

    // Initial validator setup
    this.updatePaymentValidators(this.expenseForm.get('paymentStatus')?.value);

    // Add/Remove account validation based on payment mode
    this.expenseForm.get('paymentMode')?.valueChanges.subscribe(mode => {
      const accountControl = this.expenseForm.get('account');
      if (mode !== 'cash' && this.expenseForm.get('paymentStatus')?.value === 'paid') {
        accountControl?.setValidators([Validators.required]);
      } else {
        accountControl?.clearValidators();
      }
      accountControl?.updateValueAndValidity();
    });

    // Add/Remove payment fields validation based on payment status
    this.expenseForm.get('paymentStatus')?.valueChanges.subscribe(status => {
      this.updatePaymentValidators(status);
    });
  }

  updatePaymentValidators(status: string) {
    const modeControl = this.expenseForm.get('paymentMode');
    const byControl = this.expenseForm.get('paymentBy');
    const toControl = this.expenseForm.get('paymentTo');
    const accountControl = this.expenseForm.get('account');

    if (status === 'paid') {
      modeControl?.setValidators([Validators.required]);
      byControl?.setValidators([Validators.required]);
      toControl?.setValidators([Validators.required]);
      if (modeControl?.value && modeControl?.value !== 'cash') {
        accountControl?.setValidators([Validators.required]);
      }
    } else {
      modeControl?.clearValidators();
      byControl?.clearValidators();
      toControl?.clearValidators();
      accountControl?.clearValidators();
    }

    modeControl?.updateValueAndValidity();
    byControl?.updateValueAndValidity();
    toControl?.updateValueAndValidity();
    accountControl?.updateValueAndValidity();
  }

  ionViewWillEnter() {
    this.loadCategories();
    const state = history.state;
    if (state) {
      if (state['expenseId']) {
        this.fetchAndPrefill(state['expenseId']);
      } else if (state['expense']) {
        this.prefillForm(state['expense']);
      }
    }
  }

  async fetchAndPrefill(id: any) {
    await this.commonService.showLoading('Fetching details...');
    this.expenseService.getExpensesById(String(id)).subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        if (res.success) {
          this.prefillForm(res.data);
        }
      },
      error: (err) => {
        this.commonService.hideLoading();
        console.error('Error fetching details', err);
      }
    });
  }

  prefillForm(expense: any) {
    this.pageTitle = 'Edit Expense';
    this.expenseId = expense.id;
    this.approvalStatus = expense.approvalStatus;

    this.expenseForm.patchValue({
      categoryId: expense.categoryId,
      purpose: expense.purpose,
      amount: expense.amount,
      expenseDate: expense.expenseDate,
      paymentMode: expense.paymentMode ? expense.paymentMode.toLowerCase() : '',
      paymentBy: expense.paymentBy,
      account: expense.account,
      paymentTo: expense.paymentTo,
      paymentStatus: expense.paymentStatus ? expense.paymentStatus.toLowerCase() : 'paid',
      notes: expense.notes
    });

    if (this.approvalStatus === 'APPROVED') {
      this.expenseForm.get('categoryId')?.disable();
      this.expenseForm.get('purpose')?.disable();
      this.expenseForm.get('amount')?.disable();
      this.expenseForm.get('expenseDate')?.disable();
    }
  }

  async back() {
    const { value: lastState } = await Preferences.get({ key: 'lastState' });
    if (lastState) {
      this.router.navigate([lastState]);
    } else {
      this.router.navigate(['/']);
    }
  }

  selectCategory(id: any) {
    this.expenseForm.get('categoryId')?.setValue(id);
  }

  loadCategories() {
    this.categoryService.getCategories().subscribe({
      next: (res) => {
        this.categories = res.data;
      },
      error: (err) => {
        console.error('Error fetching categories', err);
      }
    });
  }

  async addNewCategory() {
    const alert = await this.alertController.create({
      header: 'Add New Category',
      inputs: [
        {
          name: 'name',
          type: 'text',
          placeholder: 'Category Name (e.g. Travel)'
        }
      ],
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Add',
          handler: (data) => {
            if (data.name) {
              this.saveCategory({ name: data.name });
            } else {
              this.commonService.presentToast('Please provide a category name', 'warning');
              return false;
            }
            return true;
          }
        }
      ]
    });

    await alert.present();
  }

  saveCategory(category: any) {
    this.commonService.showLoading('Adding category...');
    this.categoryService.createCategory(category).subscribe({
      next: (res) => {
        this.commonService.hideLoading();
        this.commonService.presentToast('Category added successfully', 'success');
        this.loadCategories();
      },
      error: (err) => {
        this.commonService.hideLoading();
        this.commonService.presentToast(err.error?.message || 'Failed to add category', 'danger');
        console.error(err);
      }
    });
  }

  submitExpense() {
    if (this.expenseForm.valid) {
      this.commonService.showLoading(this.expenseId ? 'Updating expense...' : 'Submitting expense...');
      const expenseData = this.expenseForm.getRawValue();

      const request = this.expenseId
        ? this.expenseService.updateExpense(this.expenseId, expenseData)
        : this.expenseService.createExpense(expenseData);

      request.subscribe({
        next: (res) => {
          this.commonService.hideLoading();
          this.commonService.presentToast(
            this.expenseId ? 'Expense updated successfully' : 'Expense added successfully',
            'success'
          );
          this.back();
        },
        error: (err) => {
          this.commonService.hideLoading();
          this.commonService.presentToast(err.error?.message || 'Failed to save expense', 'danger');
          console.error(err);
        }
      });
    } else {
      this.expenseForm.markAllAsTouched();
      this.commonService.presentToast('Please fill all required fields correctly', 'warning');
    }
  }

  // Helper for template
  isInvalid(controlName: string) {
    const control = this.expenseForm.get(controlName);
    return control ? control.invalid && (control.dirty || control.touched) : false;
  }
}
