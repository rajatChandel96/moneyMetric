import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AddConnectorPage } from './add-connector.page';

describe('AddConnectorPage', () => {
  let component: AddConnectorPage;
  let fixture: ComponentFixture<AddConnectorPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(AddConnectorPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
