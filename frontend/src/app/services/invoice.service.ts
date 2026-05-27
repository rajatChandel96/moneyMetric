import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, lastValueFrom } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { CommonService } from './common.service';

@Injectable({
  providedIn: 'root'
})
export class InvoiceService {
  private apiUrl = `${environment.apiUrl}/invoices`;

  constructor(private http: HttpClient, private common: CommonService) { }

  createInvoice(invoiceData: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, invoiceData);
  }

  /**
   * Updates an existing invoice.
   * @param id The ID of the invoice to update.
   * @param invoiceData The updated invoice data.
   * @returns An Observable with the response from the server.
   */
  updateInvoice(id: string, invoiceData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}`, invoiceData);
  }

  /**
   * Fetches all invoices.
   * @param startDate Optional start date for filtering.
   * @param endDate Optional end date for filtering.
   * @returns An Observable with the list of invoices.
   */
  deleteInvoice(id: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/delete`, {});
  }

  getInvoices(startDate?: string, endDate?: string): Observable<any> {
    let url = `${this.apiUrl}/search`;
    return this.http.post<any>(url, { startDate, endDate });
  }

  /**
   * Fetches a single invoice by ID.
   * @param id The ID of the invoice to fetch.
   * @returns An Observable with the invoice data.
   */
  getInvoiceById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  /**
   * Generates and downloads a PDF using html2canvas + jspdf.
   * @param invoice The invoice data.
   */
  /**
   * Internal helper to generate a jsPDF instance and filename from invoice data.
   */
  private async generatePDFDocument(invoice: any): Promise<{ pdf: any, filename: string }> {
    // 1. Dynamically import jspdf and html2canvas
    this.common.showLoading('');
    const [{ jsPDF }, html2canvas] = await Promise.all([
      import('jspdf'),
      import('html2canvas').then((m: any) => m.default)
    ]);

    // 2. Fetch the HTML template
    const template = await lastValueFrom(
      this.http.get('assets/invoice_Structure.html', { responseType: 'text' })
    );

    // 3. Populate template with invoice data
    let populatedHtml = template;

    populatedHtml = populatedHtml.replace('{{invoiceDate}}', invoice.date || new Date().toLocaleDateString());
    populatedHtml = populatedHtml.replace('{{customerName}}', invoice.customerName || invoice.client || '');
    populatedHtml = populatedHtml.replace('{{customerMobile}}', invoice.customerMobile || '');
    populatedHtml = populatedHtml.replace('{{productType}}', invoice.productType || '');
    populatedHtml = populatedHtml.replace('{{loanAmount}}', invoice.loanAmount ? `₹${invoice.loanAmount}` : '');
    populatedHtml = populatedHtml.replace('{{bankName}}', invoice.bankName || '');

    populatedHtml = populatedHtml.replace('{{loginFees}}', invoice.loginFees ? `₹${invoice.loginFees}/-` : '/-');
    populatedHtml = populatedHtml.replace('{{legalFee}}', invoice.legalFee ? `₹${invoice.legalFee}/- Legal` : '/- Legal');
    populatedHtml = populatedHtml.replace('{{technicalFee}}', invoice.technicalFee ? `₹${invoice.technicalFee}/- Technical` : '/- Technical');
    populatedHtml = populatedHtml.replace('{{loanDocketExpense}}', invoice.loanDocketExpense ? `₹${invoice.loanDocketExpense}/- (Loan Documents Signature)` : '/- (Loan Documents Signature)');

    let emSectionHtml = '';
    if (invoice.twoEm) {
      emSectionHtml = `
                <tr>
                    <td class="label" rowspan="2">EM (Equity Mortgage)</td>
                    <td class="right-Align">${invoice.emPercentage || 0}% Of ${invoice.firstEmCalAmount || 0}</td>
                    <td class="right-Align">₹${invoice.emAmount || 0}/-</td>
                </tr>
                <tr>
                    <td class="right-Align">${invoice.secondEmCalPerc || 0}% Of ${invoice.secondEmCalAmount || 0}</td>
                    <td class="right-Align">₹${invoice.secondEmAmount || 0}/-</td>
                </tr>`;
    } else {
      emSectionHtml = `
                <tr>
                    <td class="label">EM (Equity Mortgage)</td>
                    <td class="right-Align">${invoice.emPercentage || 0}% Of loan Amount</td>
                    <td class="right-Align">₹${invoice.emAmount || 0}/-</td>
                </tr>`;
    }
    populatedHtml = populatedHtml.replace('{{EM_SECTION}}', emSectionHtml);

    populatedHtml = populatedHtml.replace('{{bankProcPercentage}}', invoice.bankProcPercentage ? `${invoice.bankProcPercentage}%+18% GST` : '%+18% GST');
    populatedHtml = populatedHtml.replace('{{bankProcAmount}}', invoice.bankProcAmount ? `₹${invoice.bankProcAmount}/-` : '/-');

    populatedHtml = populatedHtml.replace('{{insurance}}', invoice.insurance ? `₹${invoice.insurance} (Age According)` : 'Age According');
    populatedHtml = populatedHtml.replace('{{loanRoi}}', invoice.loanRoi ? `${invoice.loanRoi}% (Reducing)*` : '% (Reducing)*');
    populatedHtml = populatedHtml.replace('{{loanTenure}}', invoice.loanTenure ? `${invoice.loanTenure} Years` : 'Years');
    populatedHtml = populatedHtml.replace('{{emiAmount}}', invoice.emiAmount ? `₹${invoice.emiAmount}/-` : '/-');

    populatedHtml = populatedHtml.replace('{{mvLoanFeesPercentage}}', invoice.mvLoanFeesPercentage ? `${invoice.mvLoanFeesPercentage}% Of Loan Amount` : '% Of Loan Amount');
    populatedHtml = populatedHtml.replace('{{mvAmount}}', invoice.mvAmount ? `₹${invoice.mvAmount}/-` : '/-');
    populatedHtml = populatedHtml.replace('{{totalBankExpenses}}', invoice.totalBankExpenses ? `₹${invoice.totalBankExpenses}/-` : '/-');
    populatedHtml = populatedHtml.replace('{{overallTotal}}', (invoice.overallTotal || invoice.amount) ? `₹${invoice.overallTotal || invoice.amount}/-` : '/-');
    populatedHtml = populatedHtml.replace('{{amountInWords}}', invoice.amountInWords || '');

    // 4. Inject into a hidden off-screen container
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.width = '900px';
    container.style.background = '#ffffff';
    container.innerHTML = populatedHtml;
    document.body.appendChild(container);

    // Give the browser time to render images & fonts
    await new Promise(resolve => setTimeout(resolve, 600));

    // 5. Render to canvas with html2canvas
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    });

    document.body.removeChild(container);

    // 6. Create A4 PDF from canvas image
    const imgData = canvas.toDataURL('image/png');
    const imgWidthMm = 210;
    const pageHeightMm = 297;
    const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;

    const pdf = new jsPDF('p', 'mm', 'a4');
    let yPos = 0;

    pdf.addImage(imgData, 'PNG', 0, yPos, imgWidthMm, imgHeightMm);

    // Add extra pages if content is taller than one A4 page
    let remaining = imgHeightMm - pageHeightMm;
    while (remaining > 0) {
      yPos -= pageHeightMm;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, yPos, imgWidthMm, imgHeightMm);
      remaining -= pageHeightMm;
    }

    const customerLabel = (invoice.customerName || invoice.client || 'Invoice').replace(/[^a-zA-Z0-9 ]/g, '');
    const dateLabel = new Date().toLocaleDateString('en-GB').replace(/\//g, '-');
    const filename = `${customerLabel.replace(/\s+/g, '_')}_${dateLabel}.pdf`;
    return { pdf, filename };
  }

  async generateInvoicePDF(invoice: any) {
    try {
      const { pdf, filename } = await this.generatePDFDocument(invoice);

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
        this.common.scheduleNotification('Invoice Downloaded', `Successfully saved ${filename} to documents folder.`);
      }

      this.common.hideLoading();
      this.common.presentToast(`Invoice saved successfully as ${filename}`, 'success');
    } catch (error) {
      console.error('Error generating PDF:', error);
      this.common.hideLoading();
      this.common.presentToast('Error saving invoice', 'danger');
      throw error;
    }
  }
}
