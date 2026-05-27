import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';
import {DashboardComponent} from '../dashboard/dashboard.component';
import {LeadComponent} from '../lead/lead.component';
import {IncomeComponent} from '../income/income.component';
import {ExpenseComponent} from '../expense/expense.component';
import { ConnectorsComponent } from '../connectors/connectors.component';

export const routes: Routes = [
  {
    path: '',
    component: TabsPage,
    children: [
      {
        path: 'dashboard',
        component: DashboardComponent,
      },
      {
        path: 'lead',
        component: LeadComponent,
      },
      {
        path: 'income',
        component: IncomeComponent,
      },
      {
        path: 'expense',
        component: ExpenseComponent,
      },
      {
        path: 'connectors',
        component: ConnectorsComponent,
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: '/tabs/dashboard',
    pathMatch: 'full',
  },
];
