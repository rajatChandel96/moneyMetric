import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ViewDetailedLeadPage } from './view-detailed-lead.page';

describe('ViewDetailedLeadPage', () => {
  let component: ViewDetailedLeadPage;
  let fixture: ComponentFixture<ViewDetailedLeadPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ViewDetailedLeadPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
