import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LeadListPage } from './lead-list.page';

describe('LeadListPage', () => {
  let component: LeadListPage;
  let fixture: ComponentFixture<LeadListPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(LeadListPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
