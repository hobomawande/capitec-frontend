import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { AppointmentManagement } from './appointment-management';
import { AppointmentService } from '../../../../core/services/appointment';
import { AuthService } from '../../../../core/services/auth';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { AppointmentResponse } from '../../../../Models/appointment/AppointmentResponse';

describe('AppointmentManagement', () => {
  let component: AppointmentManagement;
  let fixture: ComponentFixture<AppointmentManagement>;

  let appointmentService: any;
  let authService: any;
  let dialogMock: any;
  let router: any;

  const mockAppointments: AppointmentResponse[] = [
    {
      id: '1',
      appointmentReference: 'APT-001',
      customerName: 'John Smith',
      branchName: 'Johannesburg',
      reason: 'Account Opening',
      appointmentDate: '2026-12-01',
      startTime: '09:00',
      status: 'PENDING',
    } as AppointmentResponse,
    {
      id: '2',
      appointmentReference: 'APT-002',
      customerName: 'Jane Doe',
      branchName: 'Pretoria',
      reason: 'Card Replacement',
      appointmentDate: '2026-12-02',
      startTime: '10:00',
      status: 'CONFIRMED',
    } as AppointmentResponse,
  ];

  beforeEach(async () => {
    appointmentService = {
      getAllAppointments: vi.fn().mockReturnValue(of(mockAppointments)),
      confirmAppointment: vi.fn().mockReturnValue(of({})),
      cancelAppointment: vi.fn().mockReturnValue(of({})),
      completeAppointment: vi.fn().mockReturnValue(of({})),
      noshowAppointment: vi.fn().mockReturnValue(of({})),
      deleteAppointment: vi.fn().mockReturnValue(of({})),
    };

    authService = {
      getCurrentUser: vi.fn().mockReturnValue({
        staffId: 'staff-123',
      }),
    };

    dialogMock = {
      open: vi.fn().mockReturnValue({
        afterClosed: vi.fn().mockReturnValue(of(true)),
      }),
    };

    router = {
      navigate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AppointmentManagement],
      providers: [
        { provide: AppointmentService, useValue: appointmentService },
        { provide: AuthService, useValue: authService },
        { provide: MatDialog, useValue: dialogMock },
        { provide: Router, useValue: router },
      ],
    })
      .overrideComponent(AppointmentManagement, {
        set: {
          template: '',
          providers: [
            { provide: MatDialog, useValue: dialogMock },
            { provide: AppointmentService, useValue: appointmentService },
            { provide: AuthService, useValue: authService },
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AppointmentManagement);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should inject the mocked MatDialog', () => {
    expect(TestBed.inject(MatDialog)).toBe(dialogMock);
  });

  it('should load appointments on initialization', () => {
    fixture.detectChanges();

    expect(appointmentService.getAllAppointments).toHaveBeenCalled();
    expect(component.appointments()).toEqual(mockAppointments);
    expect(component.loading()).toBe(false);
  });

  it('should load all appointments successfully', () => {
    component.loadAppointments();

    expect(appointmentService.getAllAppointments).toHaveBeenCalled();
    expect(component.appointments()).toEqual(mockAppointments);
    expect(component.loading()).toBe(false);
  });

  it('should reset page index when appointments are loaded', () => {
    component.pageIndex.set(3);
    component.loadAppointments();

    expect(component.pageIndex()).toBe(0);
  });

  it('should handle appointment loading errors', () => {
    appointmentService.getAllAppointments.mockReturnValue(
      throwError(() => ({
        error: { message: 'Server unavailable' },
      })),
    );

    component.loadAppointments();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Server unavailable');
  });

  it('should display default error when loading fails without a message', () => {
    appointmentService.getAllAppointments.mockReturnValue(throwError(() => ({})));

    component.loadAppointments();

    expect(component.errorMessage()).toBe('Unable to load appointments.');
  });

  it('should filter appointments by customer name', () => {
    component.appointments.set(mockAppointments);
    component.onSearchChange('john');

    expect(component.filteredAppointments()).toHaveLength(1);
    expect(component.filteredAppointments()[0].customerName).toBe('John Smith');
  });

  it('should filter appointments by reference', () => {
    component.appointments.set(mockAppointments);
    component.onSearchChange('APT-002');

    expect(component.filteredAppointments()).toHaveLength(1);
  });

  it('should filter appointments by branch', () => {
    component.appointments.set(mockAppointments);
    component.onSearchChange('Pretoria');

    expect(component.filteredAppointments()).toHaveLength(1);
  });

  it('should return all appointments when search is empty', () => {
    component.appointments.set(mockAppointments);
    component.onSearchChange('');

    expect(component.filteredAppointments()).toHaveLength(2);
  });

  it('should clear search', () => {
    component.onSearchChange('John');
    component.clearSearch();

    expect(component.searchTerm()).toBe('');
    expect(component.pageIndex()).toBe(0);
  });

  it('should return paginated appointments', () => {
    const appointments = Array.from({ length: 15 }, (_, index) => ({
      ...mockAppointments[0],
      id: String(index + 1),
    }));

    component.appointments.set(appointments);
    component.pageIndex.set(0);

    expect(component.paginatedAppointments()).toHaveLength(7);
  });

  it('should return the next page of appointments', () => {
    const appointments = Array.from({ length: 15 }, (_, index) => ({
      ...mockAppointments[0],
      id: String(index + 1),
    }));

    component.appointments.set(appointments);
    component.pageIndex.set(1);

    expect(component.paginatedAppointments()).toHaveLength(7);
  });

  it('should update page index', () => {
    component.onPageChange({
      pageIndex: 2,
      pageSize: 7,
      length: 20,
    });

    expect(component.pageIndex()).toBe(2);
  });

  it('should allow updating pending appointments', () => {
    expect(component.canUpdateStatus(mockAppointments[0])).toBe(true);
  });

  it('should not allow updating completed appointments', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'COMPLETED',
    } as AppointmentResponse;

    expect(component.canUpdateStatus(appointment)).toBe(false);
  });

  it('should not allow updating cancelled appointments', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'CANCELLED',
    } as AppointmentResponse;

    expect(component.canUpdateStatus(appointment)).toBe(false);
  });

  it('should not allow updating no-show appointments', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'NO_SHOW',
    } as AppointmentResponse;

    expect(component.canUpdateStatus(appointment)).toBe(false);
  });

  it('should return the correct status colors', () => {
    expect(component.getStatusColor('CONFIRMED')).toBe('primary');
    expect(component.getStatusColor('COMPLETED')).toBe('accent');
    expect(component.getStatusColor('CANCELLED')).toBe('warn');
    expect(component.getStatusColor('NO_SHOW')).toBe('warn');
    expect(component.getStatusColor('PENDING')).toBe('');
  });

  it('should not update status if appointment already has that status', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'CONFIRMED',
    } as AppointmentResponse;

    component.updateStatus(appointment, 'CONFIRMED');

    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should not update status if appointment cannot be updated', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'COMPLETED',
    } as AppointmentResponse;

    component.updateStatus(appointment, 'CONFIRMED');

    expect(component.errorMessage()).toBe('This appointment can no longer be updated.');
    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should not update status while another update is running', () => {
    component.updating.set(true);

    component.updateStatus(mockAppointments[0], 'CONFIRMED');

    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should confirm an appointment after dialog confirmation', () => {
    component.updateStatus(mockAppointments[0], 'CONFIRMED');

    expect(dialogMock.open).toHaveBeenCalled();

    expect(appointmentService.confirmAppointment).toHaveBeenCalledWith({
      appointmentId: '1',
      userId: 'staff-123',
    });

    expect(component.updating()).toBe(false);
    expect(component.successMessage()).toContain('updated successfully');
  });

  it('should cancel an appointment after confirmation', () => {
    component.updateStatus(mockAppointments[0], 'CANCELLED');

    expect(appointmentService.cancelAppointment).toHaveBeenCalled();
  });

  it('should complete an appointment after confirmation', () => {
    component.updateStatus(mockAppointments[0], 'COMPLETED');

    expect(appointmentService.completeAppointment).toHaveBeenCalled();
  });

  it('should mark an appointment as no-show after confirmation', () => {
    component.updateStatus(mockAppointments[0], 'NO_SHOW');

    expect(appointmentService.noshowAppointment).toHaveBeenCalled();
  });

  it('should not update appointment if dialog is cancelled', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.updateStatus(mockAppointments[0], 'CONFIRMED');

    expect(appointmentService.confirmAppointment).not.toHaveBeenCalled();
  });

  it('should handle status update errors', () => {
    appointmentService.confirmAppointment.mockReturnValue(
      throwError(() => ({
        error: { message: 'Update failed' },
      })),
    );

    component.updateStatus(mockAppointments[0], 'CONFIRMED');

    expect(component.updating()).toBe(false);
  });

  it('should delete an appointment after confirmation', () => {
    component.deleteAppointment(mockAppointments[0]);

    expect(appointmentService.deleteAppointment).toHaveBeenCalledWith({
      appointmentId: '1',
      userId: 'staff-123',
    });

    expect(component.updating()).toBe(false);
    expect(component.successMessage()).toContain('deleted successfully');
  });

  it('should not delete appointment when dialog is cancelled', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.deleteAppointment(mockAppointments[0]);

    expect(appointmentService.deleteAppointment).not.toHaveBeenCalled();
  });

  it('should not delete appointment while another update is running', () => {
    component.updating.set(true);

    component.deleteAppointment(mockAppointments[0]);

    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should handle delete appointment errors', () => {
    appointmentService.deleteAppointment.mockReturnValue(
      throwError(() => ({
        error: { message: 'Delete failed' },
      })),
    );

    component.deleteAppointment(mockAppointments[0]);

    expect(component.updating()).toBe(false);
    expect(component.errorMessage()).toBe('Delete failed');
  });
});
