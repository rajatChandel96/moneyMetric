import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonButton, IonIcon, IonCard, IonCardContent,
  IonLabel, IonNote, IonList, IonItem, IonProgressBar, IonAvatar, IonCardHeader, IonCardTitle, IonGrid, IonCol, IonRow,
  IonBadge, IonHeader, IonToolbar, IonButtons, IonRefresher, IonRefresherContent, IonTitle
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  happyOutline, star, peopleOutline, businessOutline, locationOutline, briefcaseOutline,
  notificationsOutline, calendarOutline, receiptOutline, walletOutline, trendingUpOutline, documentTextOutline, calculatorOutline, personAddOutline,
  newspaperOutline, chevronForwardOutline, timeOutline, openOutline, arrowForwardOutline, homeOutline, statsChartOutline, cashOutline
} from 'ionicons/icons';
import { Preferences } from '@capacitor/preferences';
import { CommonService } from '../services/common.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  imports: [IonContent, IonHeader, IonToolbar, IonButtons, IonButton, IonIcon, IonCard, IonCardContent, CommonModule, FormsModule,
    IonBadge, IonLabel, IonNote, IonList, IonItem, IonProgressBar, IonAvatar, IonCardHeader, IonCardTitle, IonGrid, IonCol, IonRow,
    IonIcon, IonRefresher, IonRefresherContent, IonTitle
  ]
})
export class DashboardComponent implements OnDestroy {

  userRole: string = 'Admin';
  userName: string = 'User';
  today: Date = new Date();
  currentTestimonialIndex: number = 0;
  notifications: any;
  todaysNews: any[] = [];
  stats: any;

  private routerSubscription: Subscription | null = null;

  constructor(private router: Router, public common: CommonService) {
    addIcons({
      happyOutline, star, peopleOutline, businessOutline, locationOutline, briefcaseOutline,
      notificationsOutline, calendarOutline, receiptOutline, walletOutline, trendingUpOutline,
      documentTextOutline, calculatorOutline, personAddOutline, newspaperOutline, chevronForwardOutline, timeOutline, openOutline, arrowForwardOutline,
      homeOutline, statsChartOutline, cashOutline
    });

    // Listen for tab entries/returns to force a data reload
    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd && event.urlAfterRedirects.includes('/dashboard')) {
        this.loadData();
      }
    });
  }

  ngOnDestroy() {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }

  async ionViewWillEnter() {
    await this.loadData();
  }

  async loadData() {
    const { value: role } = await Preferences.get({ key: 'userRole' });
    if (role) this.userRole = role;

    const { value: name } = await Preferences.get({ key: 'userName' });
    if (name) this.userName = name;

    if (this.userRole === 'Admin') {
      this.common.showLoading();
      this.common.getNotifications().subscribe({
        next: (res) => {
          if (res.success) {
            this.notifications = res.data;
          }
          this.common.hideLoading()
        },
        error: () => this.common.hideLoading()
      });
    }

    this.common.getTodaysNews().subscribe({
      next: (res) => {
        if (res.success && res.data?.length > 0) {
          this.todaysNews = this.cleanNewsData(res.data);
        } else {
          this.todaysNews = [];
        }
      },
      error: () => {
        // Mock data fallback on error
        this.todaysNews = [];
      }
    });

    this.common.getStats().subscribe({
      next: (res) => {
        if (res.success) {
          this.stats = res.data;
        } else {
          this.stats = {};
        }
      },
      error: () => {
        // Mock data fallback on error
        this.stats = {};
      }
    });
  }

  doRefresh(event: any) {
    this.common.getNotifications().subscribe({
      next: (res) => {
        if (res.success) {
          this.notifications = res.data;
        }
        this.checkRefreshComplete(event);
      },
      error: () => this.checkRefreshComplete(event)
    });

    this.common.getTodaysNews().subscribe({
      next: (res) => {
        if (res.success && res.data?.length > 0) {
          this.todaysNews = this.cleanNewsData(res.data);
        }
        this.checkRefreshComplete(event);
      },
      error: () => this.checkRefreshComplete(event)
    });
    this.common.getStats().subscribe({
      next: (res) => {
        if (res.success) {
          this.stats = res.data;
        } else {
          this.stats = {};
        }
        this.checkRefreshComplete(event);
      },
      error: () => {
        // Mock data fallback on error
        this.stats = {};
        this.checkRefreshComplete(event);
      }
    });
  }

  private cleanNewsData(data: any[]): any[] {
    const cleaned = data.map((news: any) => {
      const searchStr = news.source ? news.source.toLowerCase() : '';

      let category = 'General Finance';
      let image = 'assets/news/general_finance.png';
      let icon = 'cash-outline';
      let themeClass = 'theme-general';

      if (searchStr.includes('rbi') || searchStr.includes('reserve bank') || searchStr.includes('repo rate') || searchStr.includes('monetary policy') || searchStr.includes('shaktikanta') || searchStr.includes('central bank')) {
        category = 'RBI Update';
        image = 'assets/news/rbi_update.png';
        icon = 'business-outline';
        themeClass = 'theme-rbi';
      } else if (searchStr.includes('loan') || searchStr.includes('emi') || searchStr.includes('interest rate') || searchStr.includes('mortgage') || searchStr.includes('lending') || searchStr.includes('borrow') || searchStr.includes('credit card')) {
        category = 'Loan Trends';
        image = 'assets/news/loan_trends.png';
        icon = 'wallet-outline';
        themeClass = 'theme-loans';
      } else if (searchStr.includes('real estate') || searchStr.includes('property') || searchStr.includes('housing') || searchStr.includes('apartment') || searchStr.includes('builder') || searchStr.includes('realty') || searchStr.includes('flat') || searchStr.includes('rera') || searchStr.includes('commercial space')) {
        category = 'Real Estate';
        image = 'assets/news/real_estate.png';
        icon = 'home-outline';
        themeClass = 'theme-realestate';
      } else if (searchStr.includes('stock') || searchStr.includes('share market') || searchStr.includes('nifty') || searchStr.includes('sensex') || searchStr.includes('bse') || searchStr.includes('nse') || searchStr.includes('equity') || searchStr.includes('invest') || searchStr.includes('mutual fund') || searchStr.includes('trading') || searchStr.includes('bull market')) {
        category = 'Stock Market';
        image = 'assets/news/stock_market.png';
        icon = 'stats-chart-outline';
        themeClass = 'theme-stocks';
      } else if (searchStr.includes('tax') || searchStr.includes('gst') || searchStr.includes('income tax') || searchStr.includes('itr') || searchStr.includes('fiscal') || searchStr.includes('budget') || searchStr.includes('customs duty')) {
        category = 'Tax & GST';
        image = 'assets/news/tax_gst.png';
        icon = 'receipt-outline';
        themeClass = 'theme-tax';
      }

      return {
        ...news,
        title: news.title ? news.title.replace(/&nbsp;?|&amp;nbsp;?/g, ' ').trim() : '',
        description: news.description ? news.description.replace(/&nbsp;?|&amp;nbsp;?/g, ' ').trim() : '',
        category,
        image,
        icon,
        themeClass
      };
    });

    // Sort by publication date descending (recent first)
    return cleaned.sort((a: any, b: any) => {
      const dateA = a.pubDate ? new Date(a.pubDate.replace('IST', '+0530')).getTime() : 0;
      const dateB = b.pubDate ? new Date(b.pubDate.replace('IST', '+0530')).getTime() : 0;
      return dateB - dateA;
    });
  }

  private refreshCount = 0;
  private checkRefreshComplete(event: any) {
    this.refreshCount++;
    if (this.refreshCount >= 2) {
      event.target.complete();
      this.refreshCount = 0;
    }
  }

  get totalPendingActions(): number {
    if (!this.notifications) return 0;
    return (this.notifications.pendingLeaves || 0) +
      (this.notifications.pendingExpenses || 0) +
      (this.notifications.pendingLeads || 0) +
      (this.notifications.pendingPayrolls || 0);
  }

  // Partner logos from assets/partner folder
  partners = [
    { name: 'HDFC Bank', logo: 'assets/partner/HDFC.png' },
    { name: 'ICICI Bank', logo: 'assets/partner/ICICI.png' },
    { name: 'SBI', logo: 'assets/partner/SBI.png' },
    { name: 'Axis Bank', logo: 'assets/partner/Axis.png' },
    { name: 'Kotak Mahindra', logo: 'assets/partner/Kotak.png' },
    { name: 'Yes Bank', logo: 'assets/partner/Yes_bank.png' },
    { name: 'Bajaj Finserv', logo: 'assets/partner/bajaj.png' },
    { name: 'Aditya Birla', logo: 'assets/partner/Aditya_birla.png' },
    { name: 'BOB', logo: 'assets/partner/BOB.png' },
    { name: 'IDFC First Bank', logo: 'assets/partner/IDFC.png' },
    { name: 'L&T Finance', logo: 'assets/partner/L&TF.png' },
    { name: 'Mahindra Finance', logo: 'assets/partner/Mahindra_F.png' },
    { name: 'Piramal Finance', logo: 'assets/partner/Piramal.png' },
    { name: 'IIFL', logo: 'assets/partner/IIFL.png' },
    { name: 'LICHFL', logo: 'assets/partner/LICHFL.png' },
    { name: 'Shriram Finance', logo: 'assets/partner/SF.png' },
    { name: 'Home First', logo: 'assets/partner/HF.png' },
    { name: 'Capri Global', logo: 'assets/partner/CAPRI.png' },
    { name: 'AAVAS Financiers', logo: 'assets/partner/AAUF.png' },
    { name: 'Ambit Finvest', logo: 'assets/partner/AMBIT.png' }
  ];

  // Client testimonials
  testimonials = [
    {
      initials: 'RK',
      name: 'Rajesh Kumar',
      role: 'Home Loan Client',
      photo: 'assets/clients/client_1.png',
      message: 'Excellent service! They helped me secure the best home loan deal with minimal documentation. Highly recommended for anyone looking for financial assistance.'
    },
    {
      initials: 'PS',
      name: 'Priya Sharma',
      role: 'Business Loan Client',
      photo: 'assets/clients/client_2.png',
      message: 'Professional and efficient team. They understood my business needs and arranged the perfect loan solution. The entire process was smooth and transparent.'
    },
    {
      initials: 'AP',
      name: 'Amit Patel',
      role: 'Personal Loan Client',
      photo: 'assets/clients/client_3.png',
      message: 'Great experience working with Money Metric. Their financial advisors are knowledgeable and helped me make informed decisions about my loan options.'
    }
  ];

  // Company statistics
  companyStats = {
    totalClients: 5000,
    leadingPartners: 20,
    cities: 15,
    financialAdvisors: 50
  };


  goToLead() {
    this.router.navigate(['/tabs/lead'])
  }
  async goToProfile() {
    await Preferences.set({ key: 'lastState', value: '/tabs/dashboard' });
    this.router.navigate(['/profile'])
  }

  goToCreateInvoice() {
    this.router.navigate(['/invoice-list']);
  }

  async goToAddExpense() {
    await Preferences.set({ key: 'lastState', value: '/tabs/dashboard' });
    this.router.navigate(['/add-expense'])
  }

  async goToAddLead() {
    await Preferences.set({ key: 'lastState', value: '/tabs/dashboard' });
    this.router.navigate(['/add-lead'])
  }

  async viewDetailedLead() {
    await Preferences.set({ key: 'lastStateLead', value: '/tabs/dashboard' });
    this.router.navigate(['/view-detailed-lead'])
  }

  goToEMICalculator() {
    this.router.navigate(['/emi-calculator'])
  }

  goToManageLeave() {
    this.router.navigate(['/manage-leave']);
  }

  goToExpense() {
    this.router.navigate(['/tabs/expense']);
  }

  goToPayroll() {
    this.router.navigate(['/payroll']);
  }

  onTestimonialScroll(event: any) {
    const scrollLeft = event.target.scrollLeft;
    const itemWidth = event.target.clientWidth * 0.85; // matches 85% flex-basis in CSS
    this.currentTestimonialIndex = Math.round(scrollLeft / (itemWidth + 16)); // 16 is the gap in CSS
  }

  openNewsLink(link: string) {
    if (link) {
      window.open(link, '_blank');
    }
  }

  getRelativeTime(dateStr: string): string {
    if (!dateStr) return '';
    try {
      // Ensure 'IST' is handled as '+0530' for consistent parsing
      const cleanedDateStr = dateStr.replace('IST', '+0530');
      const date = new Date(cleanedDateStr);
      const now = new Date();

      const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

      if (diffInSeconds < 60) return 'Just now';
      if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} min ago`;
      if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hr ago`;

      // Format for Indian locale specifically
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        hour12: true,
        timeZone: 'Asia/Kolkata'
      }).format(date);
    } catch (e) {
      return dateStr;
    }
  }

  formatCurrency(value: number | undefined): string {
    if (value === undefined || value === null) return '₹0';
    const isNegative = value < 0;
    const absValue = Math.abs(value);

    let formatted = '';
    if (absValue >= 10000000) {
      formatted = (absValue / 10000000).toFixed(2) + 'Cr';
    } else if (absValue >= 100000) {
      formatted = (absValue / 100000).toFixed(2) + 'L';
    } else if (absValue >= 1000) {
      formatted = (absValue / 1000).toFixed(2) + 'K';
    } else {
      formatted = absValue.toString();
    }

    return (isNegative ? '-₹' : '₹') + formatted;
  }

}
