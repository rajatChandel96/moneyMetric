import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonRange, IonInput,
  IonButtons, IonBackButton, IonCard, IonCardContent, IonLabel, IonIcon, IonBadge, IonList, IonItem, IonNote, IonButton
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { lastValueFrom } from 'rxjs';
import { CommonService } from '../services/common.service';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';

@Component({
  selector: 'app-emi-calculator',
  templateUrl: './emi-calculator.page.html',
  styleUrls: ['./emi-calculator.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonRange, IonInput,
    IonButtons, IonBackButton, IonCard, IonCardContent, IonLabel, IonIcon, IonBadge, IonList, IonItem, IonNote, IonButton]
})
export class EmiCalculatorPage implements OnInit {

  loanAmount: number = 1000000;
  interestRate: number = 20;
  tenure: number = 120;
  totalPayable: number = 0;
  showSchedule: boolean = false;

  constructor(
    private router: Router,
    private http: HttpClient,
    private common: CommonService
  ) { }

  ngOnInit() {
  }

  back() {
    this.router.navigate(['/tabs/dashboard'])
  }

  calculateEMI() {
    const r = this.interestRate / 12 / 100;
    const n = this.tenure;
    const emi = (this.loanAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    return emi || 0;
  }

  getPrincipalAm() {
    return this.loanAmount.toLocaleString('en-IN');
  }

  getTotalPayable() {
    this.totalPayable = Math.trunc(this.calculateEMI() * this.tenure)
    return this.totalPayable.toLocaleString('en-IN');
  }

  getTotalInterest() {
    let data = Math.trunc(this.totalPayable - this.loanAmount);
    return data.toLocaleString('en-IN');
  }

  getInterestPercentage() {
    const total = this.totalPayable;
    if (total === 0) return 100;
    const principalPerc = (this.loanAmount / total) * 100;
    return principalPerc; // Used for the conic-gradient chart
  }

  getRepaymentSchedule() {
    const schedule = [];
    const monthlyRate = this.interestRate / 12 / 100;
    const emi = this.calculateEMI();
    let balance = this.loanAmount;

    for (let i = 1; i <= this.tenure; i++) {
      const interest = balance * monthlyRate;
      const principal = emi - interest;
      balance -= principal;

      schedule.push({
        month: i,
        principal: principal,
        interest: interest,
        balance: Math.max(0, balance)
      });
    }
    return schedule;
  }

  toggleSchedule() {
    this.showSchedule = !this.showSchedule;
  }

  async shareAsPDF() {
    try {
      this.common.showLoading('Generating PDF...');

      // 1. Import dependencies dynamically
      const [{ jsPDF }, html2canvas] = await Promise.all([
        import('jspdf'),
        import('html2canvas').then((m: any) => m.default)
      ]);
      (window as any).html2canvas = html2canvas;

      // 2. Fetch the EMI template
      const template = await lastValueFrom(
        this.http.get('assets/emi_schedule_Structure.html', { responseType: 'text' })
      );

      // 3. Prepare data
      const emi = this.calculateEMI();
      const schedule = this.getRepaymentSchedule();
      const dateStr = new Date().toLocaleDateString('en-IN');

      // 4. Populate template
      let populatedHtml = template;
      populatedHtml = populatedHtml.replace('{{DATE}}', dateStr);
      populatedHtml = populatedHtml.replace('{{LOAN_AMOUNT}}', this.loanAmount.toLocaleString('en-IN'));
      populatedHtml = populatedHtml.replace('{{INTEREST_RATE}}', this.interestRate.toString());
      populatedHtml = populatedHtml.replace('{{TENURE}}', this.tenure.toString());
      populatedHtml = populatedHtml.replace('{{EMI}}', Math.trunc(emi).toLocaleString('en-IN'));

      let rowsHtml = '';
      schedule.forEach(item => {
        rowsHtml += `
          <tr>
            <td>${item.month}</td>
            <td class="right-Align">${Math.trunc(item.principal).toLocaleString('en-IN')}</td>
            <td class="right-Align">${Math.trunc(item.interest).toLocaleString('en-IN')}</td>
            <td class="right-Align">${Math.trunc(emi).toLocaleString('en-IN')}</td>
            <td class="right-Align">${Math.trunc(item.balance).toLocaleString('en-IN')}</td>
          </tr>
        `;
      });
      populatedHtml = populatedHtml.replace('{{SCHEDULE_ROWS}}', rowsHtml);

      // 5. Render to hidden container
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '0';
      container.style.top = '0';
      container.style.width = '900px';
      container.style.opacity = '0.01';
      container.style.zIndex = '-1000';
      container.style.pointerEvents = 'none';
      container.style.background = '#ffffff';
      container.innerHTML = populatedHtml;
      document.body.appendChild(container);

      await new Promise(resolve => setTimeout(resolve, 600));

      // 5. Render directly to PDF using html() for better paging
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
        putOnlyUsedFonts: true,
        compress: true
      });
      
      const pageWidthMm = pdf.internal.pageSize.getWidth();
      const marginMm = 10;
      const contentWidthMm = pageWidthMm - (marginMm * 2);
      
      await pdf.html(container, {
        callback: async (doc: any) => {
          document.body.removeChild(container);
          const filename = `EMI_Schedule_${Date.now()}.pdf`;

          if (Capacitor.getPlatform() === 'web') {
            doc.save(filename);
            this.common.hideLoading();
            this.common.presentToast('PDF downloaded successfully', 'success');
          } else {
            const base64Raw = doc.output('datauristring');
            const base64Data = base64Raw.split(',')[1];

            const savedFile = await Filesystem.writeFile({
              path: filename,
              data: base64Data,
              directory: Directory.Cache
            });

            this.common.hideLoading();

            await Share.share({
              title: 'EMI Repayment Schedule',
              text: 'Sharing my EMI repayment schedule from Money Metric.',
              url: savedFile.uri,
              dialogTitle: 'Share EMI Schedule'
            });
          }
        },
        x: marginMm,
        y: marginMm,
        width: contentWidthMm,
        windowWidth: 900, // Matches template container width
        autoPaging: 'text',
        html2canvas: {
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff'
        }
      });

    } catch (error) {
      console.error('Error sharing PDF:', error);
      this.common.hideLoading();
      this.common.presentToast('Error generating PDF', 'danger');
    }
  }
}
