import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, lastValueFrom } from 'rxjs';
import { environment } from 'src/environments/environment';
import { CommonService } from './common.service';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';


@Injectable({
  providedIn: 'root'
})
export class PayrollService {

  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient, private common: CommonService) { }


  /**
   * Fetches payroll history for a given month and year.
   */
  getPayrollHistory(month: string, year: string): Observable<any> {
    const url = `${this.apiUrl}/payroll/history?month=${month}&year=${year}`;
    return this.http.get(url);
  }

  getMyPayslip(year: string): Observable<any> {
    const url = `${this.apiUrl}/payroll/my-payslips?year=${year}`;
    return this.http.get(url);
  }

  /**
   * Triggers generation of payslips for a given month and year.
   * If userIds is provided (as an array), it generates for specific employees.
   */
  generatePayslips(month: string, year: string, userIds?: string[]): Observable<any> {
    const url = `${this.apiUrl}/payroll/initialize`;
    return this.http.post(url, { month, year, userIds });
  }


  updatePayslip(payslip: any): Observable<any> {
    const url = `${this.apiUrl}/payroll/update`;
    return this.http.post(url, payslip);
  }

  processBulkStatus(payrollIds: string[], status: string): Observable<any> {
    const url = `${this.apiUrl}/payroll/status`;
    return this.http.post(url, { payrollIds, status });
  }

  downloadPayslip(entry: any) {

    this.generatePayslipPDF(entry);
  }

  private async generatePayslipPDF(entry: any) {
    try {
      this.common.showLoading('Generating PDF...');

      // 1. Fetch template
      const template = await lastValueFrom(
        this.http.get('assets/payslip_structue.html', { responseType: 'text' })
      );

      const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      const monthWord = entry.month ? monthNames[parseInt(entry.month) - 1] : '';

      // 2. Prepare data
      let populated = template;
      populated = populated.replace(/{{month}}/g, monthWord || '');
      populated = populated.replace(/{{year}}/g, entry.year || '');
      populated = populated.replace(/{{employeeName}}/g, entry.employeeName || '');
      populated = populated.replace(/{{employeeCode}}/g, entry.employeeCode || '-');
      populated = populated.replace(/{{designation}}/g, entry.designation || 'Staff');
      populated = populated.replace(/{{doj}}/g, entry.doj || '-');
      populated = populated.replace(/{{bankAccount}}/g, entry.bankAccount || 'XXXXXX');
      populated = populated.replace(/{{workingDays}}/g, entry.workingDays?.toString() || '0');
      populated = populated.replace(/{{presentDays}}/g, entry.presentDays?.toString() || '0');
      populated = populated.replace(/{{baseSalary}}/g, entry.baseSalary?.toLocaleString() || '0');
      populated = populated.replace(/{{hra}}/g, entry.hra?.toLocaleString() || '0');
      populated = populated.replace(/{{specialAllowance}}/g, entry.specialAllowance?.toLocaleString() || '0');
      populated = populated.replace(/{{incentives}}/g, entry.incentives?.toLocaleString() || '0');
      populated = populated.replace(/{{grossSalary}}/g, entry.grossSalary?.toLocaleString() || '0');
      populated = populated.replace(/{{employeePf}}/g, entry.employeePf?.toLocaleString() || '0');
      populated = populated.replace(/{{employeeEsic}}/g, entry.employeeEsic?.toLocaleString() || '0');
      populated = populated.replace(/{{deductions}}/g, entry.deductions?.toLocaleString() || '0');
      populated = populated.replace(/{{totalDeductions}}/g, (entry.employeePf + entry.employeeEsic + entry.deductions).toLocaleString() || '0');
      populated = populated.replace(/{{netSalary}}/g, entry.netSalary?.toLocaleString() || '0');
      populated = populated.replace(/{{netSalaryWords}}/g, this.numberToWords(entry.netSalary) || '');

      // 3. Render
      const [{ jsPDF }, html2canvas] = await Promise.all([
        import('jspdf'),
        import('html2canvas').then(m => m.default)
      ]);

      const container = document.createElement('div');
      container.style.position = 'fixed';
      container.style.left = '-9999px';
      container.style.width = '800px';
      container.innerHTML = populated;
      document.body.appendChild(container);

      // Wait for rendering
      await new Promise(r => setTimeout(r, 500));

      const canvas = await html2canvas(container, { scale: 2, useCORS: true });
      document.body.removeChild(container);

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);

      const sanitizedEmployeeName = (entry.employeeName || 'Staff').replace(/[^a-zA-Z0-9 ]/g, '').replace(/\s+/g, '_');
      const filename = `Payslip_${sanitizedEmployeeName}_${entry.month}_${entry.year}.pdf`;

      if (Capacitor.getPlatform() === 'web') {
        pdf.save(filename);
      } else {
        const base64Raw = pdf.output('datauristring');
        const base64 = base64Raw.split(',')[1];

        await Filesystem.writeFile({
          path: filename,
          data: base64,
          directory: Directory.Documents,
          recursive: true
        });
        this.common.scheduleNotification('Payslip Downloaded', `Successfully saved ${filename} to documents folder.`);
      }

      this.common.hideLoading();
      this.common.presentToast(`Payslip saved successfully as ${filename}`, 'success');
    } catch (error) {
      console.error('PDF Error:', error);
      this.common.hideLoading();
      this.common.presentToast('Error generating PDF', 'danger');
    }
  }

  private numberToWords(num: number): string {
    if (num === 0) return 'Zero';
    const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const convert = (n: number): string => {
      if (n < 20) return a[n];
      const d = Math.floor(n / 10);
      const r = n % 10;
      return b[d] + (r > 0 ? ' ' + a[r] : '');
    };

    const inWords = (n: number): string => {
      let str = '';
      const cr = Math.floor(n / 10000000);
      n %= 10000000;
      const lk = Math.floor(n / 100000);
      n %= 100000;
      const th = Math.floor(n / 1000);
      n %= 1000;
      const hn = Math.floor(n / 100);
      n %= 100;

      if (cr > 0) str += convert(cr) + 'Crore ';
      if (lk > 0) str += convert(lk) + 'Lakh ';
      if (th > 0) str += convert(th) + 'Thousand ';
      if (hn > 0) str += convert(hn) + 'Hundred ';
      if (n > 0) {
        if (str !== '') str += 'and ';
        str += convert(n);
      }
      return str;
    };
    return inWords(num);
  }
}


