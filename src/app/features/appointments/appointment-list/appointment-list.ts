
import { Component, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AppointmentService } from '../../../core/services/appointment';
import { AuthService } from '../../../core/services/auth';
import { AppointmentResponse } from '../../../Models/appointment/AppointmentResponse';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { DatePipe } from '@angular/common';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialog } from '../../../core/confirm-dialog/confirm-dialog';
import { AppointmentsUpdate } from '../../../Models/appointment/AppointmentsUpdate';

@Component({
  standalone: true,
  imports: [
    MatTableModule,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    RouterLink,
    MatNativeDateModule,
    MatDatepickerModule,
    MatInputModule,
    MatSelectModule,
    MatFormFieldModule,
    MatCardModule,
    DatePipe,
  ],
  selector: 'app-appointment-list',
  styleUrl: './appointment-list.css',
  templateUrl: './appointment-list.html',
})
export class AppointmentListComponent implements OnInit {
  appointments = signal<AppointmentResponse[]>([]);
  loading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  isAdmin = false;

  displayedColumns = [
    'referenceNumber',
    'branchName',
    'serviceName',
    'appointmentDate',
    'appointmentTime',
    'status',
    'actions',
  ];

  constructor(
    private appointmentService: AppointmentService,
    private auth: AuthService,
    private router: Router,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.isAdmin = this.auth.hasRole('ADMIN');
    this.loadAppointments();
  }

  loadAppointments(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    // @ts-ignore
    var id: string = this.auth.getCurrentUser()?.staffId;

    const request = this.isAdmin
      ? this.appointmentService.getAllAppointments()
      : this.appointmentService.getMyAppointments(id);

    request.subscribe({
      next: (data) => {
        this.appointments.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.errorMessage.set('Unable to load appointments. Please try again.');
      },
    });
  }

  viewAppointment(appointment: AppointmentResponse): void {
    const route = this.isAdmin
      ? ['/admin/appointments', appointment.id]
      : ['/customer/appointments', appointment.id];

    this.router.navigate(route);
  }

  rescheduleAppointment(appointment: AppointmentResponse): void {
    if (!this.canManageAppointment(appointment)) {
      return;
    }

    this.router.navigate(['/customer/appointments', appointment.id, 'reschedule']);
  }

  cancelAppointment(appointment: AppointmentResponse): void {
    if (!this.canManageAppointment(appointment)) {
      return;
    }
    const dialogRef = this.dialog.open(ConfirmDialog, {
      width: '420px',
      maxWidth: '95vw',
      autoFocus: false,
      disableClose: true,
      panelClass: 'custom-confirm-dialog',

      data: {
        title: 'Cancel appointment',
        message: `Are you sure you want to cancel appointment ${appointment.appointmentReference}?`,
        confirmText: 'Yes, cancel',
        cancelText: 'Keep appointment',
        icon: 'event_busy',
        color: 'warn',
      },
    });

    dialogRef.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }

      var request: AppointmentsUpdate = {
        appointmentId : appointment.id,
        userId : this.auth.getCurrentUser().staffId
      };

      this.appointmentService.cancelAppointment(request).subscribe({
        next: () => {
          this.successMessage.set('Appointment cancelled successfully.');
          this.loadAppointments();
        },
        error: (error) => {
          this.errorMessage.set(error.error?.message || 'Unable to cancel appointment.');
        },
      });
    });
  }

  canManageAppointment(appointment: AppointmentResponse): boolean {
    return (
      !this.isAdmin &&
      appointment.status !== 'CANCELLED' &&
      appointment.status !== 'COMPLETED' &&
      appointment.status !== 'NO_SHOW'
    );
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'BOOKED':
        return 'primary';
      case 'CONFIRMED':
        return 'accent';
      case 'COMPLETED':
        return 'primary';
      case 'CANCELLED':
        return 'warn';
      default:
        return '';
    }
  }
  goToDashboard(): void {
    if (this.isAdmin) {
      this.router.navigate(['/admin/dashboard']);
    } else {
      this.router.navigate(['/customer/dashboard']);
    }
  }
}
