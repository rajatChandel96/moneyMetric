import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VisitorLogPage } from './visitor-log.page';

describe('VisitorLogPage', () => {
  let component: VisitorLogPage;
  let fixture: ComponentFixture<VisitorLogPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(VisitorLogPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
