import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VisitorEntryPage } from './visitor-entry.page';

describe('VisitorEntryPage', () => {
  let component: VisitorEntryPage;
  let fixture: ComponentFixture<VisitorEntryPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(VisitorEntryPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
