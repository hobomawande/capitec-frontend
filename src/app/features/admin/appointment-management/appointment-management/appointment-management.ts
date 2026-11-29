
import { Component, computed, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AppointmentService } from '../../../../core/services/appointment';
import { AppointmentResponse } from '../../../../Models/appointment/AppointmentResponse';
import { AppointmentStatus } from '../../../../Models/appointment/AppointmentStatus';
import { AppointmentsUpdate } from '../../../../Models/appointment/AppointmentsUpdate';
import { AuthService } from '../../../../core/services/auth';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ConfirmDialog } from '../../../../core/confirm-dialog/confirm-dialog';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatInputModule } from '@angular/material/input';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatFormFieldModule,
    MatTooltipModule,
    MatDialogModule,
    MatPaginatorModule,
    MatInputModule,
  ],
  selector: 'app-appointment-management',
  styleUrl: './appointment-management.scss',
  templateUrl: './appointment-management.html',
})
export class AppointmentManagement implements OnInit {
  appointments = signal<AppointmentResponse[]>([]);

  loading = signal(false);
  updating = signal(false);
  searchTerm = signal('');
  pageSize = 7;
  pageIndex = signal(0);
  errorMessage = signal('');
  successMessage = signal('');

  displayedColumns: string[] = [
    'reference',
    'customer',
    'branch',
    'service',
    'date',
    'time',
    'status',
    'updateStatus',
    'actions',
  ];

  statuses: AppointmentStatus[] = ['CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'];

  constructor(
    private appointmentService: AppointmentService,
    private router: Router,
    private authService: AuthService,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.loadAppointments();
  }

  loadAppointments(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.appointmentService.getAllAppointments().subscribe({

      next: (data) => {
        this.appointments.set(data);
        this.pageIndex.set(0);
        this.loading.set(false);
      },

      error: (error) => {
        this.loading.set(false);

        this.errorMessage.set(error.error?.message || 'Unable to load appointments.');
      },
    });
  }

  updateStatus(item: AppointmentResponse, newStatus: AppointmentStatus): void {
    if (this.updating()) {
      return;
    }

    if (item.status === newStatus) {
      return;
    }

    if (!this.canUpdateStatus(item)) {
      this.errorMessage.set('This appointment can no longer be updated.');
      return;
    }
    const dialogRef = this.dialog.open(ConfirmDialog, {
      width: '420px',
      maxWidth: '95vw',
      autoFocus: false,
      disableClose: true,
      panelClass: 'custom-confirm-dialog',

      data: {
        title: 'Update Appointment?',
        message: `Update appointment ${item.appointmentReference} ? from ${item.status} to ${newStatus}`,
        confirmText: 'Yes, Update',
        cancelText: 'Keep Appointment',
        icon: 'edit_note',
        color: 'primary',
      },
    });

    dialogRef.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }
      this.updating.set(true);

      this.errorMessage.set('');
      this.successMessage.set('');

      let request;
      var requesBody: AppointmentsUpdate = {
        appointmentId: item.id,
        userId: this.authService.getCurrentUser().staffId,
      };

      switch (newStatus) {
        case 'CONFIRMED':
          request = this.appointmentService.confirmAppointment(requesBody);
          break;

        case 'CANCELLED':
          request = this.appointmentService.cancelAppointment(requesBody);
          break;

        case 'COMPLETED':
          request = this.appointmentService.completeAppointment(requesBody);
          break;

        case 'NO_SHOW':
          request = this.appointmentService.noshowAppointment(requesBody);
          break;

        default:
          this.updating.set(false);
          this.errorMessage.set('This status is not supported by the available backend actions.');
          this.loadAppointments();
          return;
      }

      request.subscribe({
        next: () => {
          this.updating.set(false);

          this.successMessage.set(
            `Appointment ${item.appointmentReference} status updated successfully.`,
          );

          this.loadAppointments();
        },

        error: (error) => {
          this.updating.set(false);

          this.errorMessage.set(error.error?.message || 'Unable to update appointment status.');

          this.loadAppointments();
        },
      });
    });
  }

  deleteAppointment(appointment: AppointmentResponse): void {
    if (this.updating()) {
      return;
    }

    const dialogRef = this.dialog.open(ConfirmDialog, {
      width: '420px',
      maxWidth: '95vw',
      autoFocus: false,
      disableClose: true,
      panelClass: 'custom-confirm-dialog',

      data: {
        title: 'Delete Appointment?',
        message: `Are you sure you want to delete appointment ${appointment.appointmentReference}? \n\nThis action cannot be undone.`,
        confirmText: 'Yes, Delete',
        cancelText: 'Keep Appointment',
        icon: 'delete_outline',
        color: 'warn',
      },
    });

    dialogRef.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }

      this.updating.set(true);

      this.errorMessage.set('');
      this.successMessage.set('');
      var request: AppointmentsUpdate = {
        appointmentId: appointment.id,
        userId: this.authService.getCurrentUser().staffId,
      };
      this.appointmentService.deleteAppointment(request).subscribe({
        next: () => {
          this.updating.set(false);

          this.successMessage.set(
            `Appointment ${appointment.appointmentReference} deleted successfully.`,
          );

          this.loadAppointments();
        },

        error: (error) => {
          this.updating.set(false);

          this.errorMessage.set(error.error?.message || 'Unable to delete appointment.');
        },
      });
    });
  }

  canUpdateStatus(appointment: AppointmentResponse): boolean {
    return !['CANCELLED', 'COMPLETED', 'NO_SHOW', 'DELETED'].includes(appointment.status);
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'CONFIRMED':
        return 'primary';

      case 'COMPLETED':
        return 'accent';

      case 'CANCELLED':
      case 'NO_SHOW':
        return 'warn';

      default:
        return '';
    }
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.pageIndex.set(0);
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
  }

  clearSearch(): void {
    this.searchTerm.set('');
    this.pageIndex.set(0);
  }


  filteredAppointments = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();

    const filtered = this.appointments().filter((item) =>
      [
        item.appointmentReference,
        item.id,
        item.customerName,
        item.branchName,
        item.reason,
        item.status,
        item.appointmentDate,
        item.startTime,
      ].some((value) =>
        String(value ?? '')
          .toLowerCase()
          .includes(search),
      ),
    );

    return filtered;
  });

  paginatedAppointments = computed(() => {
    const start = this.pageIndex() * this.pageSize;

    return this.filteredAppointments().slice(start, start + this.pageSize);
  });
}
