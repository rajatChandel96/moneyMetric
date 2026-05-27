import { Routes } from '@angular/router';
import { MarkAttendenceComponent } from './mark-attendence/mark-attendence.component';

export const routes: Routes = [
  // {
  //   path: '',
  //   loadComponent: () => import('./startup/startup.page').then(m => m.StartupPage)
  // },
  {
    path: '',
    loadComponent: () => import('./onboarding/onboarding.page').then(m => m.OnboardingPage)
  },
  {
    path: 'tabs',
    loadChildren: () => import('./tabs/tabs.routes').then((m) => m.routes),
  },
  {
    path: 'profile',
    loadComponent: () => import('./profile/profile.page').then(m => m.ProfilePage)
  },
  {
    path: 'login',
    loadComponent: () => import('./login/login.page').then(m => m.LoginPage)
  },
  {
    path: 'forget-password',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'add-income',
    loadComponent: () => import('./add-income/add-income.page').then(m => m.AddIncomePage)
  },
  {
    path: 'add-expense',
    loadComponent: () => import('./add-expense/add-expense.page').then(m => m.AddExpensePage)
  },
  {
    path: 'add-lead',
    loadComponent: () => import('./add-lead/add-lead.page').then(m => m.AddLeadPage)
  },
  {
    path: 'view-detailed-lead/:id',
    loadComponent: () => import('./view-detailed-lead/view-detailed-lead.page').then(m => m.ViewDetailedLeadPage)
  },
  {
    path: 'add-team',
    loadComponent: () => import('./add-team/add-team.page').then(m => m.AddTeamPage)
  },
  {
    path: 'emi-calculator',
    loadComponent: () => import('./emi-calculator/emi-calculator.page').then(m => m.EmiCalculatorPage)
  },
  {
    path: 'team-list',
    loadComponent: () => import('./team-list/team-list.page').then(m => m.TeamListPage)
  },
  {
    path: 'create-invoice',
    loadComponent: () => import('./create-invoice/create-invoice.page').then(m => m.CreateInvoicePage)
  },
  {
    path: 'lead-list',
    loadComponent: () => import('./lead-list/lead-list.page').then(m => m.LeadListPage)
  },
  {
    path: 'add-connector',
    loadComponent: () => import('./add-connector/add-connector.page').then(m => m.AddConnectorPage)
  },
  {
    path: 'markAttendence', component: MarkAttendenceComponent
  },
  {
    path: 'invoice-list',
    loadComponent: () => import('./invoice-list/invoice-list.page').then(m => m.InvoiceListPage)
  },
  {
    path: 'attendance',
    loadComponent: () => import('./attendance/attendance.page').then(m => m.AttendancePage)
  },
  {
    path: 'visitor-log',
    loadComponent: () => import('./visitor-log/visitor-log.page').then(m => m.VisitorLogPage)
  },
  {
    path: 'payroll',
    loadComponent: () => import('./payroll/payroll.page').then(m => m.PayrollPage)
  },
  {
    path: 'my-payslips',
    loadComponent: () => import('./my-payslips/my-payslips.page').then(m => m.MyPayslipsPage)
  },
  {
    path: 'visitor-entry',
    loadComponent: () => import('./visitor-entry/visitor-entry.page').then(m => m.VisitorEntryPage)
  },
  {
    path: 'privacy-policy',
    loadComponent: () => import('./privacy-policy/privacy-policy.page').then(m => m.PrivacyPolicyPage)
  },
  {
    path: 'help-support',
    loadComponent: () => import('./help-support/help-support.page').then(m => m.HelpSupportPage)
  },
  {
    path: 'attendance-history',
    loadComponent: () => import('./attendance-history/attendance-history.page').then(m => m.AttendanceHistoryPage)
  },
  {
    path: 'apply-leave',
    loadComponent: () => import('./apply-leave/apply-leave.page').then(m => m.ApplyLeavePage)
  },
  {
    path: 'add-office-location',
    loadComponent: () => import('./add-office-location/add-office-location.page').then(m => m.AddOfficeLocationPage)
  },
  {
    path: 'manage-leave',
    loadComponent: () => import('./manage-leave/manage-leave.page').then(m => m.ManageLeavePage)
  }
];
