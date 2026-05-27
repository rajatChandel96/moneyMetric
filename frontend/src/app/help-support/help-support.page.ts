import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonList,
    IonItem,
    IonLabel,
    IonIcon,
    IonAccordion,
    IonAccordionGroup,
    IonBadge,
    IonSearchbar,
    IonSpinner
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
    callOutline,
    mailOutline,
    locationOutline,
    logoWhatsapp,
    searchOutline,
    personOutline,
    shieldCheckmarkOutline,
    cashOutline,
    peopleOutline,
    timeOutline,
    documentTextOutline,
    sendOutline,
    chatbubbleEllipsesOutline,
    businessOutline,
    sparklesOutline,
    ribbonOutline,
    personAddOutline,
    helpCircleOutline,
    checkmarkCircleOutline,
    chevronForwardOutline
} from 'ionicons/icons';
import { CommonService } from '../services/common.service';

@Component({
    selector: 'app-help-support',
    templateUrl: './help-support.page.html',
    styleUrls: ['./help-support.page.scss'],
    standalone: true,
    imports: [
        IonContent,
        IonHeader,
        IonTitle,
        IonToolbar,
        IonButtons,
        IonBackButton,
        IonList,
        IonItem,
        IonLabel,
        IonIcon,
        IonAccordion,
        IonAccordionGroup,
        IonBadge,
        IonSearchbar,
        IonSpinner,
        CommonModule,
        FormsModule
    ]
})
export class HelpSupportPage implements OnInit {

    // Identity state
    userRole: string = 'Employee'; // Defaults to Employee
    userName: string = 'Valued User';
    userId: string = '';

    // Search and dynamic display states
    searchQuery: string = '';
    activeCategories: any[] = [];
    activeFaqs: any[] = [];
    filteredFaqs: any[] = [];

    // Support Form State
    ticket = {
        category: '',
        message: ''
    };
    isSubmitting: boolean = false;

    // Role-specific static datasets
    adminCategories = [
        {
            title: 'Lead Allocations',
            desc: 'Reassign connectors & allocate customer files',
            icon: 'people-outline',
            colorClass: 'leads-card'
        },
        {
            title: 'Financial Auditing',
            desc: 'Track branch charges, expenses & net company income',
            icon: 'cash-outline',
            colorClass: 'finance-card'
        },
        {
            title: 'Branch Setup',
            desc: 'Manage global offices, team roles & permissions',
            icon: 'business-outline',
            colorClass: 'team-card'
        }
    ];

    employeeCategories = [
        {
            title: 'Lead Progress',
            desc: 'Move pipelines, add charges & attach references',
            icon: 'sparkles-outline',
            colorClass: 'leads-card'
        },
        {
            title: 'Attendance & Check-in',
            desc: 'Mark daily attendance & verify location details',
            icon: 'time-outline',
            colorClass: 'attendance-card'
        },
        {
            title: 'Payslips',
            desc: 'View salary breakdown & download monthly PDFs',
            icon: 'document-text-outline',
            colorClass: 'payroll-card'
        }
    ];

    connectorCategories = [
        {
            title: 'New Referral',
            desc: 'Instantly refer a new client for valuation or loan',
            icon: 'person-add-outline',
            colorClass: 'referrals-card'
        },
        {
            title: 'Earnings Trackers',
            desc: 'Monitor percentage-based & fixed payout parameters',
            icon: 'ribbon-outline',
            colorClass: 'earnings-card'
        },
        {
            title: 'Valuation Status',
            desc: 'Follow status levels from new to fully disbursed',
            icon: 'chatbubble-ellipses-outline',
            colorClass: 'support-card'
        }
    ];

    adminFaqs = [
        {
            question: 'How do I reassign a connector\'s leads to another employee?',
            answer: 'Navigate to the Connectors list page. Click the reassign icon on the connector\'s card, select the target employee from the list, and confirm. All their assigned leads will be seamlessly reassigned.',
            category: 'leads'
        },
        {
            question: 'What happens when a lead is marked as "COMPLETED"?',
            answer: 'Once marked as "COMPLETED", the lead’s financial details, commissions, and referral payouts are locked. The final net summary amount is automatically moved to the company income ledger.',
            category: 'finances'
        },
        {
            question: 'How do I manage and approve employee leave requests?',
            answer: 'Go to the "Manage Leaves" panel. You will see a chronological list of pending leaves. Click "Approve" or "Reject" with optional remarks to notify the employee.',
            category: 'team'
        },
        {
            question: 'How can I add a new team member and set their role?',
            answer: 'Navigate to the Team list page, click the FAB (+ button) at the bottom, fill in their full name, mobile number, designated branch, and role (e.g. Employee or Admin), then click save.',
            category: 'team'
        },
        {
            question: 'How do I track overall office expenses and regional branches?',
            answer: 'Use the "Expense Log" and "Income Log" on the dashboard for real-time finance auditing. Office branches can be managed via the "Office Location" settings page.',
            category: 'finances'
        },
        {
            question: 'How do I add a new branch office location?',
            answer: 'Go to the "Add Office Location" page from your Admin settings. Fill in the branch name, full postal address, and regional parameters. Once saved, this branch becomes available when assigning team members or setting up regional leads.',
            category: 'branches'
        }
    ];

    employeeFaqs = [
        {
            question: 'How do I mark my daily attendance and check-in?',
            answer: 'Open the "Mark Attendance" page from your home tab. The app will fetch your location. Click the "Check-In" button when you arrive at the designated branch.',
            category: 'attendance'
        },
        {
            question: 'Where can I download my monthly salary payslips?',
            answer: 'Go to your Profile tab and click on "My Payslips". You will see a list of generated payslips. Click the download icon next to any month to save it as a PDF.',
            category: 'payroll'
        },
        {
            question: 'How do I create a new lead and update customer details?',
            answer: 'Go to the Leads section and click the (+) button. Enter name, loan amount, and product. Later, open the lead, click "Edit", and supply additional details like PAN, Aadhar, and segment.',
            category: 'leads'
        },
        {
            question: 'How do I apply for leave and view my history?',
            answer: 'Navigate to the "Apply Leave" page. Choose the dates, specify the leave type (Casual, Sick, etc.), add comments, and submit. Status updates are visible in your leave history list.',
            category: 'attendance'
        },
        {
            question: 'Can I add a referral commission for a connector on a lead?',
            answer: 'Yes! When a lead reaches the "Sanctioned" or "Disbursed" stage, an Employee or Admin can click the "Add Referral" button on the lead finance tab to allocate commissions to the referrer.',
            category: 'leads'
        },
        {
            question: 'What should I do if my attendance location check-in is inaccurate?',
            answer: 'Please ensure that your mobile device\'s GPS is enabled and that location permissions are allowed for the app or browser. If the accuracy remains low, try moving near an open area or window to establish satellite connection and refresh the check-in screen.',
            category: 'attendance'
        }
    ];

    connectorFaqs = [
        {
            question: 'How do I submit a new client referral?',
            answer: 'Tap the "+" button in your Leads tab. Fill in your client\'s basic information, selected product (Home Loan, Business Loan, Valuation), and contact number. Our team will pick it up immediately.',
            category: 'referrals'
        },
        {
            question: 'How is my referral payout commission calculated?',
            answer: 'Referral commission can be defined either as a Percentage of the disbursed loan amount (e.g., 0.5%) or as a Fixed Fee, determined upon lead conversion. You can track this in each lead\'s details.',
            category: 'earnings'
        },
        {
            question: 'Can I track the real-time progress of my referred clients?',
            answer: 'Yes! Your leads dashboard shows a pipeline of all referred clients. You can see real-time status transitions from "New" to "In Progress", "Approved", "Disbursed", or "Completed".',
            category: 'referrals'
        },
        {
            question: 'How do I register or update my bank account details?',
            answer: 'For security reasons, bank account updates for commission disbursements are managed by the administration. Please contact support via WhatsApp or email with your verified details.',
            category: 'support'
        },
        {
            question: 'Is there a daily limit on how many client leads I can refer?',
            answer: 'No, there are no daily limits. You can submit as many customer referrals as you wish. Our loan experts and valuation professionals will process each lead independently and transition the status in real-time.',
            category: 'referrals'
        }
    ];

    generalFaqs = [
        {
            question: 'What is moneyMetric?',
            answer: 'moneyMetric is an enterprise-grade platform for financial valuations, loan distributions, lead pipelines, visitor tracking, and team business metrics.',
            category: 'general'
        },
        {
            question: 'How do I log in to the application?',
            answer: 'Enter your registered mobile number on the login page. You will receive a 6-digit OTP. Enter the OTP to securely access your personalized dashboard.',
            category: 'general'
        },
        {
            question: 'Is my personal and financial data secure?',
            answer: 'Absolutely. We utilize industry-standard data encryption, secure APIs, and strictly partitioned role-based access control to ensure complete security of all records.',
            category: 'general'
        },
        {
            question: 'What should I do if I forget my login credentials or do not receive OTP?',
            answer: 'Ensure that your registered mobile number has active cellular service and SMS reception. If you still do not receive the OTP within 2 minutes, click "Resend OTP". If issues persist, please contact the branch administrator to verify your credentials.',
            category: 'login'
        },
        {
            question: 'Does the moneyMetric platform support offline transactions?',
            answer: 'Some local calculation tools like the EMI Calculator and cached dashboard metrics are available offline. However, processing active pipelines, submitting new lead referrals,or checking in attendance require an active internet connection.',
            category: 'general'
        }
    ];

    constructor(private commonService: CommonService) {
        addIcons({
            callOutline,
            mailOutline,
            locationOutline,
            logoWhatsapp,
            searchOutline,
            personOutline,
            shieldCheckmarkOutline,
            cashOutline,
            peopleOutline,
            timeOutline,
            documentTextOutline,
            sendOutline,
            chatbubbleEllipsesOutline,
            businessOutline,
            sparklesOutline,
            ribbonOutline,
            personAddOutline,
            helpCircleOutline,
            checkmarkCircleOutline,
            chevronForwardOutline
        });
    }

    ngOnInit() {
        // Core lifecycle hooks
    }

    async ionViewWillEnter() {
        // Read user data from Capacitor Preferences
        const role = await this.commonService.getStorage('userRole');
        const name = await this.commonService.getStorage('userName');
        const uid = await this.commonService.getStorage('userId');

        if (role) {
            const roleLower = role.toLowerCase();
            if (roleLower === 'admin') {
                this.userRole = 'Admin';
            } else if (roleLower === 'employee') {
                this.userRole = 'Employee';
            } else if (roleLower === 'connector') {
                this.userRole = 'Connector';
            } else {
                this.userRole = role;
            }
        } else {
            this.userRole = 'Employee'; // Default fallback
        }

        this.userName = name || 'User';
        this.userId = uid || '';

        this.loadRoleSpecificContent();
    }

    loadRoleSpecificContent() {
        // Setup role badge and categories
        if (this.userRole === 'Admin') {
            this.activeFaqs = [...this.adminFaqs];
            this.activeCategories = [...this.adminCategories];
        } else if (this.userRole === 'Employee') {
            this.activeFaqs = [...this.employeeFaqs];
            this.activeCategories = [...this.employeeCategories];
        } else if (this.userRole === 'Connector') {
            this.activeFaqs = [...this.connectorFaqs];
            this.activeCategories = [...this.connectorCategories];
        } else {
            this.activeFaqs = [...this.generalFaqs];
            this.activeCategories = [...this.employeeCategories];
        }

        // Add general FAQs as secondary items for everyone
        this.activeFaqs = [...this.activeFaqs, ...this.generalFaqs];
        this.filterFaqs();
    }

    filterFaqs() {
        if (!this.searchQuery || this.searchQuery.trim() === '') {
            this.filteredFaqs = [...this.activeFaqs];
        } else {
            const query = this.searchQuery.toLowerCase().trim();
            this.filteredFaqs = this.activeFaqs.filter(
                faq => faq.question.toLowerCase().includes(query) || faq.answer.toLowerCase().includes(query)
            );
        }
    }

    onSearchChange(event: any) {
        this.searchQuery = event.detail.value || '';
        this.filterFaqs();
    }

    clearSearch() {
        this.searchQuery = '';
        this.filterFaqs();
    }
}
