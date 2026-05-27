import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
  IonButton, IonIcon, IonInput, IonFooter, IonFab, IonFabButton, IonModal,
  AlertController, IonBadge, IonToggle
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  pinOutline, saveOutline, locateOutline, businessOutline, globeOutline,
  mapOutline, addOutline, trashOutline, createOutline, ellipsisVerticalOutline,
  closeOutline, checkmarkCircleOutline, navigateOutline, sparklesOutline, earthOutline,
  locationSharp
} from 'ionicons/icons';
import { AttendanceService } from '../services/attendance.service';
import { CommonService } from '../services/common.service';
import { LocationService } from '../location-service';
import { OfficeLocationService } from '../services/officeLocation.service';

declare var L: any;

@Component({
  selector: 'app-add-office-location',
  templateUrl: './add-office-location.page.html',
  styleUrls: ['./add-office-location.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton,
    IonButton, IonIcon, IonInput, IonFooter,
    IonFab, IonFabButton, IonModal, IonBadge, IonToggle,
    CommonModule, ReactiveFormsModule
  ]
})
export class AddOfficeLocationPage implements OnInit {
  locationForm: FormGroup;
  officeLocations: any[] = [];
  isModalOpen = false;
  editingId: string | null = null;
  map: any;
  marker: any;

  constructor(
    private fb: FormBuilder,
    private attendanceService: AttendanceService,
    private common: CommonService,
    private locationService: LocationService,
    private officeLocationService: OfficeLocationService,
    private alertCtrl: AlertController
  ) {
    addIcons({
      pinOutline, saveOutline, locationSharp, locateOutline, businessOutline, globeOutline,
      mapOutline, addOutline, trashOutline, createOutline, ellipsisVerticalOutline,
      closeOutline, checkmarkCircleOutline, navigateOutline, sparklesOutline, earthOutline
    });

    this.locationForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      latitude: ['', [Validators.required, Validators.min(-90), Validators.max(90)]],
      longitude: ['', [Validators.required, Validators.min(-180), Validators.max(180)]],
      address: ['', [Validators.required, Validators.minLength(3)]]
    });
  }

  ngOnInit() {
    this.loadOfficeLocations();

    // Smoothly update marker when coordinates are manually entered
    this.locationForm.valueChanges.subscribe(val => {
      if (this.locationForm.get('latitude')?.valid && this.locationForm.get('longitude')?.valid) {
        this.updateMarker(val.latitude, val.longitude);
      }
    });
  }

  loadOfficeLocations() {
    this.officeLocationService.getOfficeLocation().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.officeLocations = res.data;
          this.common.setOfficeLocation(res.data);
        }
      }
    });
  }

  onModalPresented() {
    this.initMap();
    const lat = this.locationForm.get('latitude')?.value;
    const lng = this.locationForm.get('longitude')?.value;
    if (lat && lng && this.marker && this.map) {
      this.updateMarker(lat, lng);
    }
  }

  initMap() {
    const mapElement = document.getElementById('map');
    if (!mapElement) {
      console.warn('Map element not found in DOM yet.');
      return;
    }

    // If map already exists, just invalidate size and return
    if (this.map) {
      setTimeout(() => {
        this.map.invalidateSize();
      }, 300);
      return;
    }

    const lat = this.locationForm.get('latitude')?.value || 22.800451;
    const lng = this.locationForm.get('longitude')?.value || 75.849152;

    this.map = L.map('map').setView([lat, lng], 15);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);

    this.marker = L.marker([lat, lng], {
      draggable: true
    }).addTo(this.map);

    // Pinning via drag
    this.marker.on('dragend', async (event: any) => {
      const position = event.target.getLatLng();
      this.locationForm.patchValue({
        latitude: position.lat,
        longitude: position.lng
      });
      await this.fetchAddressFromCoords(position.lat, position.lng);
    });

    // Pinning via click
    this.map.on('click', async (event: any) => {
      const position = event.latlng;
      this.locationForm.patchValue({
        latitude: position.lat,
        longitude: position.lng
      });
      this.updateMarker(position.lat, position.lng);
      await this.fetchAddressFromCoords(position.lat, position.lng);
    });

    setTimeout(() => {
      this.map.invalidateSize();
    }, 500);
  }

  updateMarker(lat: number, lng: number) {
    if (this.marker && this.map) {
      this.marker.setLatLng([lat, lng]);
      this.map.panTo([lat, lng]);
    }
  }

  openAddModal() {
    this.editingId = null;
    this.locationForm.reset();
    this.isModalOpen = true;
    this.getCurrentLocation();
  }

  editLocation(location: any) {
    this.editingId = location.id;
    this.locationForm.patchValue({
      name: location.name || '',
      latitude: location.latitude,
      longitude: location.longitude,
      address: location.address
    });
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
  }

  async getCurrentLocation() {
    this.common.showLoading('Getting current location...');
    try {
      const position = await this.locationService.getCurrentLocation();
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;

      this.locationForm.patchValue({
        latitude: lat,
        longitude: lng
      });

      this.updateMarker(lat, lng);
      await this.fetchAddressFromCoords(lat, lng);

      this.common.presentToast('Location synchronized', 'success');
    } catch (e) {
      this.common.presentToast('Unable to access GPS', 'danger');
    } finally {
      this.common.hideLoading();
    }
  }

  async fetchAddressFromCoords(lat: number, lng: number) {
    try {
      const res = await this.locationService.reverseGeocode(lat, lng);
      if (res && res.display_name) {
        this.locationForm.patchValue({ address: res.display_name });
      }
    } catch (e) {
      console.error('Reverse geocode failed', e);
    }
  }

  async toggleStatus(event: any, loc: any) {
    const isChecked = event.detail.checked;

    // Case 1: Activating (Inactive -> Active)
    if (isChecked) {
      this.common.showLoading('Activating location...');
      this.officeLocationService.activateOfficeLocation(loc.id).subscribe({
        next: (res) => {
          this.common.hideLoading();
          if (res.success) {
            this.loadOfficeLocations();
            this.common.presentToast('Location activated successfully.', 'success');
          }
        },
        error: (err) => {
          this.common.hideLoading();
          event.target.checked = false;
          this.common.presentToast(err.error?.message || 'Failed to activate location.', 'danger');
        }
      });
      return;
    }

    // Case 2: Deactivating (Active -> Inactive)
    // For simplicity in this master setup, always ask about transfer if any locations exist
    const otherLocations = this.officeLocations.filter(l => l.id !== loc.id && l.active === true);

    if (otherLocations.length === 0) {
      // If no other active locations, just deactivate directly (assuming no transfer possible)
      this.performDeactivation(loc, event);
      return;
    }

    const alert = await this.alertCtrl.create({
      header: 'Deactive Location',
      message: 'Do you want to transfer assigned employees before deactivating?',
      cssClass: 'premium-alert',
      inputs: [
        { label: 'Deactivate Only (Dismiss Staff)', type: 'radio', value: 'keep', checked: true },
        { label: 'Transfer Staff & Deactivate', type: 'radio', value: 'transfer' }
      ],
      buttons: [
        {
          text: 'Cancel', role: 'cancel',
          handler: () => {
            event.target.checked = true;
          }
        },
        {
          text: 'Proceed',
          handler: (data) => {
            if (data === 'transfer') {
              this.showReassignPopup(loc, event);
            } else {
              this.performDeactivation(loc, event);
            }
          }
        }
      ]
    });
    await alert.present();
  }

  private async performDeactivation(loc: any, event: any) {
    this.common.showLoading('Deactivating location...');
    this.officeLocationService.deleteOfficeLocation(loc.id, '').subscribe({
      next: (res) => {
        this.common.hideLoading();
        if (res.success) {
          this.loadOfficeLocations();
          this.common.presentToast('Location deactivated.', 'success');
        }
      },
      error: (err) => {
        this.common.hideLoading();
        event.target.checked = true;
        this.common.presentToast(err.error?.message || 'Failed to deactivate location.', 'danger');
      }
    });
  }

  async showReassignPopup(loc: any, toggleEvent: any) {
    const otherLocations = this.officeLocations.filter(l => l.id !== loc.id && l.active === true);

    const inputs = otherLocations.map((l, index) => ({
      type: 'radio' as const,
      label: l.name || 'Branch Office',
      value: l.id,
      checked: index === 0
    }));

    const alert = await this.alertCtrl.create({
      header: 'Select Destination',
      message: 'Choose a site to receive the personnel:',
      cssClass: 'premium-alert',
      inputs: inputs,
      buttons: [
        {
          text: 'Cancel', role: 'cancel',
          handler: () => { toggleEvent.target.checked = true; }
        },
        {
          text: 'Transfer',
          handler: (targetId) => {
            if (!targetId) {
              this.common.presentToast('Please select a destination.', 'warning');
              toggleEvent.target.checked = true;
              return;
            }
            this.common.showLoading('Transferring personnel...');
            this.officeLocationService.deleteOfficeLocation(loc.id, targetId).subscribe({
              next: (res: any) => {
                this.common.hideLoading();
                if (res.success) {
                  this.loadOfficeLocations();
                  this.common.presentToast(`Data transferred and ${loc.name || 'site'} deactivated.`, 'success');
                }
              },
              error: (err) => {
                this.common.hideLoading();
                toggleEvent.target.checked = true;
                this.common.presentToast(err.error?.message || 'Failed to transfer and deactivate.', 'danger');
              }
            });
          }
        }
      ]
    });
    await alert.present();
  }

  saveLocation() {
    if (this.locationForm.invalid) {
      this.locationForm.markAllAsTouched();
      this.common.presentToast('Validation error: Incomplete data', 'warning');
      return;
    }

    const payload = this.locationForm.value;
    this.common.showLoading(this.editingId ? 'Updating location...' : 'Saving location...');

    const request = this.editingId
      ? this.officeLocationService.updateOfficeLocation(this.editingId, payload)
      : this.officeLocationService.addOfficeLocation(payload);

    request.subscribe({
      next: (res) => {
        this.common.hideLoading();
        if (res.success) {
          this.common.presentToast('Location saved successfully', 'success');
          this.isModalOpen = false;
          this.loadOfficeLocations();
        } else {
          this.common.presentToast(res.message || 'Verification failed', 'danger');
        }
      },
      error: (err) => {
        this.common.hideLoading();
        this.common.presentToast(err.error?.message || 'Network error: Transmission failed', 'danger');
      }
    });
  }
}
