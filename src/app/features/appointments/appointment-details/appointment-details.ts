import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AppointmentService } from '../../../core/services/appointment';
import { AppointmentResponse } from '../../../Models/appointment/AppointmentResponse';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth';
import { UpdateAppointmentRequest } from '../../../Models/appointment/UpdateAppointmentRequest';
import { AppointmentsUpdate } from '../../../Models/appointment/AppointmentsUpdate';
import { ConfirmDialog } from '../../../core/confirm-dialog/confirm-dialog';
import { MatDialog } from '@angular/material/dialog';
@Component({
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDividerModule,
    MatProgressSpinnerModule,
  ],
  selector: 'app-appointment-details',
  templateUrl: './appointment-details.html',
  styleUrl: './appointment-details.scss',
})
export class AppointmentDetailsComponent implements OnInit {
  appointment = signal<AppointmentResponse | null>(null);

  loading = signal(true);
  cancelling = signal(false);
  errorMessage = signal('');

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private appointmentService: AppointmentService,
    private authService: AuthService,
    private dialog : MatDialog,
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.errorMessage.set('Appointment ID was not found.');
      this.loading.set(false);
      return;
    }

    this.loadAppointment(id);
  }

  loadAppointment(id: string): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.appointmentService.getAppointmentById(id).subscribe({
      next: (response) => {
        this.appointment.set(response);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Unable to load appointment details.');
        this.loading.set(false);
      },
    });
  }

  cancelAppointment(): void {
    const current = this.appointment();

    const dialogRef = this.dialog.open(ConfirmDialog, {
      width: '420px',
      maxWidth: '95vw',
      autoFocus: false,
      disableClose: true,
      panelClass: 'custom-confirm-dialog',

      data: {
        title: 'Cancel appointment',
        message: `Are you sure you want to cancel appointment ${current?.appointmentReference}?`,
        confirmText: 'Yes, cancel',
        cancelText: 'Keep appointment',
        icon: 'event_busy',
        color: 'warn',
      },
    });

    dialogRef.afterClosed().subscribe((confirmed: any) => {
      if (!confirmed || !current) {
        return;
      }
      this.cancelling.set(true);
      var request: AppointmentsUpdate = {
        appointmentId: current.id,
        userId: this.authService.getCurrentUser().staffId,
      };
      this.appointmentService.cancelAppointment(request).subscribe({
        next: () => {
          this.cancelling.set(false);
          this.loadAppointment(current.id);
        },
        error: () => {
          this.cancelling.set(false);
          this.errorMessage.set('Unable to cancel appointment. Please try again.');
        },
      });
    });
  }

  canCancel(): boolean {
    const status = this.appointment()?.status;

    return status !== 'CANCELLED' && status !== 'COMPLETED';
  }

  goBack(): void {
    this.router.navigate([
      this.authService.getCurrentUser()?.role === 'CUSTOMER'
        ? '/customer/appointments'
        : '/admin/appointments',
    ]);
  }
}
