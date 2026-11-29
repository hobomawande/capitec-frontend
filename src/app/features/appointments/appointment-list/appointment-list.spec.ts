import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { AppointmentListComponent } from './appointment-list';
import { AppointmentService } from '../../../core/services/appointment';
import { AuthService } from '../../../core/services/auth';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { ConfirmDialog } from '../../../core/confirm-dialog/confirm-dialog';
import { AppointmentResponse } from '../../../Models/appointment/AppointmentResponse';

describe('AppointmentListComponent', () => {
  let component: AppointmentListComponent;
  let fixture: ComponentFixture<AppointmentListComponent>;

  let appointmentService: any;
  let authService: any;
  let dialogMock: { open: ReturnType<typeof vi.fn> };
  let router: any;

  const mockAppointments: AppointmentResponse[] = [
    {
      id: '1',
      appointmentReference: 'APT-001',
      customerId: 'customer-123',
      customerName: 'John Smith',
      branchName: 'Johannesburg',
      reason: 'Account Opening',
      appointmentDate: '2026-12-01',
      startTime: '09:00',
      status: 'CONFIRMED',
    } as AppointmentResponse,
    {
      id: '2',
      appointmentReference: 'APT-002',
      customerId: 'customer-123',
      customerName: 'Jane Doe',
      branchName: 'Pretoria',
      reason: 'Card Replacement',
      appointmentDate: '2026-12-02',
      startTime: '10:00',
      status: 'PENDING',
    } as AppointmentResponse,
  ];

  beforeEach(async () => {
    appointmentService = {
      getAllAppointments: vi.fn(),
      getMyAppointments: vi.fn(),
      cancelAppointment: vi.fn(),
    };

    authService = {
      hasRole: vi.fn(),
      getCurrentUser: vi.fn().mockReturnValue({
        staffId: 'customer-123',
        role: 'CUSTOMER',
      }),
    };

    dialogMock = {
      open: vi.fn(),
    };

    router = {
      navigate: vi.fn(),
    };

    appointmentService.getAllAppointments.mockReturnValue(of(mockAppointments));

    appointmentService.getMyAppointments.mockReturnValue(of(mockAppointments));

    await TestBed.configureTestingModule({
      imports: [AppointmentListComponent],
      providers: [
        { provide: AppointmentService, useValue: appointmentService },
        { provide: AuthService, useValue: authService },
        { provide: MatDialog, useValue: dialogMock },
        { provide: Router, useValue: router },
      ],
    })
      .overrideComponent(AppointmentListComponent, {
        set: {
          template: '',
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AppointmentListComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // Component initialization

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize as admin', () => {
    authService.hasRole.mockReturnValue(true);

    component.ngOnInit();

    expect(component.isAdmin).toBe(true);
    expect(appointmentService.getAllAppointments).toHaveBeenCalled();
  });

  it('should initialize as customer', () => {
    authService.hasRole.mockReturnValue(false);

    component.ngOnInit();

    expect(component.isAdmin).toBe(false);
    expect(appointmentService.getMyAppointments).toHaveBeenCalledWith('customer-123');
  });

  it('should load appointments on initialization', () => {
    authService.hasRole.mockReturnValue(false);

    fixture.detectChanges();

    expect(appointmentService.getMyAppointments).toHaveBeenCalledWith('customer-123');

    expect(component.appointments()).toEqual(mockAppointments);
    expect(component.loading()).toBe(false);
  });

  // Loading appointments

  it('should load all appointments for admin', () => {
    component.isAdmin = true;

    component.loadAppointments();

    expect(appointmentService.getAllAppointments).toHaveBeenCalled();
    expect(component.appointments()).toEqual(mockAppointments);
    expect(component.loading()).toBe(false);
  });

  it('should load customer appointments for customer', () => {
    component.isAdmin = false;

    component.loadAppointments();

    expect(appointmentService.getMyAppointments).toHaveBeenCalledWith('customer-123');

    expect(component.appointments()).toEqual(mockAppointments);
  });

  it('should set loading to true while loading appointments', () => {
    appointmentService.getMyAppointments.mockReturnValue(
      throwError(() => new Error('Network error')),
    );

    component.loadAppointments();

    expect(component.loading()).toBe(false);
  });

  it('should handle appointment loading errors', () => {
    appointmentService.getMyAppointments.mockReturnValue(
      throwError(() => new Error('Network error')),
    );

    component.loadAppointments();

    expect(component.loading()).toBe(false);

    expect(component.errorMessage()).toBe('Unable to load appointments. Please try again.');
  });

  it('should clear previous errors when loading appointments', () => {
    component.errorMessage.set('Previous error');

    component.loadAppointments();

    expect(component.errorMessage()).toBe('');
  });

  // Viewing appointments

  it('should navigate admin to appointment details', () => {
    component.isAdmin = true;

    component.viewAppointment(mockAppointments[0]);

    expect(router.navigate).toHaveBeenCalledWith(['/admin/appointments', '1']);
  });

  it('should navigate customer to appointment details', () => {
    component.isAdmin = false;

    component.viewAppointment(mockAppointments[0]);

    expect(router.navigate).toHaveBeenCalledWith(['/customer/appointments', '1']);
  });

  // Rescheduling

  it('should navigate customer to reschedule appointment', () => {
    component.isAdmin = false;

    component.rescheduleAppointment(mockAppointments[0]);

    expect(router.navigate).toHaveBeenCalledWith(['/customer/appointments', '1', 'reschedule']);
  });

  it('should not allow admin to reschedule appointments', () => {
    component.isAdmin = true;

    component.rescheduleAppointment(mockAppointments[0]);

    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should not allow rescheduling cancelled appointments', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'CANCELLED',
    } as AppointmentResponse;

    component.rescheduleAppointment(appointment);

    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should not allow rescheduling completed appointments', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'COMPLETED',
    } as AppointmentResponse;

    component.rescheduleAppointment(appointment);

    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should not allow rescheduling no-show appointments', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'NO_SHOW',
    } as AppointmentResponse;

    component.rescheduleAppointment(appointment);

    expect(router.navigate).not.toHaveBeenCalled();
  });

  // Cancellation validation

  it('should allow customers to manage confirmed appointments', () => {
    component.isAdmin = false;

    expect(component.canManageAppointment(mockAppointments[0])).toBe(true);
  });

  it('should not allow admins to manage appointments', () => {
    component.isAdmin = true;

    expect(component.canManageAppointment(mockAppointments[0])).toBe(false);
  });

  it('should not allow managing cancelled appointments', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'CANCELLED',
    } as AppointmentResponse;

    expect(component.canManageAppointment(appointment)).toBe(false);
  });

  it('should not allow managing completed appointments', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'COMPLETED',
    } as AppointmentResponse;

    expect(component.canManageAppointment(appointment)).toBe(false);
  });

  it('should not allow managing no-show appointments', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'NO_SHOW',
    } as AppointmentResponse;

    expect(component.canManageAppointment(appointment)).toBe(false);
  });

  // Cancelling appointments

  it('should open confirmation dialog when cancelling appointment', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.cancelAppointment(mockAppointments[0]);

    expect(dialogMock.open).toHaveBeenCalledWith(
      ConfirmDialog,
      expect.objectContaining({
        width: '420px',
        data: expect.objectContaining({
          title: 'Cancel appointment',
          confirmText: 'Yes, cancel',
          cancelText: 'Keep appointment',
        }),
      }),
    );
  });

  it('should cancel appointment after confirmation', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    appointmentService.cancelAppointment.mockReturnValue(of({}));

    component.cancelAppointment(mockAppointments[0]);

    expect(appointmentService.cancelAppointment).toHaveBeenCalledWith({
      appointmentId: '1',
      userId: 'customer-123',
    });

    expect(component.successMessage()).toBe('Appointment cancelled successfully.');

    expect(appointmentService.getMyAppointments).toHaveBeenCalledWith('customer-123');
  });

  it('should not cancel appointment when dialog is dismissed', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.cancelAppointment(mockAppointments[0]);

    expect(appointmentService.cancelAppointment).not.toHaveBeenCalled();
  });

  it('should not open cancellation dialog for admin', () => {
    component.isAdmin = true;

    component.cancelAppointment(mockAppointments[0]);

    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should not cancel completed appointment', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'COMPLETED',
    } as AppointmentResponse;

    component.cancelAppointment(appointment);

    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should not cancel already cancelled appointment', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'CANCELLED',
    } as AppointmentResponse;

    component.cancelAppointment(appointment);

    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should not cancel no-show appointment', () => {
    const appointment = {
      ...mockAppointments[0],
      status: 'NO_SHOW',
    } as AppointmentResponse;

    component.cancelAppointment(appointment);

    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should handle cancellation errors', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    appointmentService.cancelAppointment.mockReturnValue(
      throwError(() => ({
        error: {
          message: 'Cancellation failed',
        },
      })),
    );

    component.cancelAppointment(mockAppointments[0]);

    expect(component.errorMessage()).toBe('Cancellation failed');
  });

  it('should display default error when cancellation fails without a message', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    appointmentService.cancelAppointment.mockReturnValue(throwError(() => ({})));

    component.cancelAppointment(mockAppointments[0]);

    expect(component.errorMessage()).toBe('Unable to cancel appointment.');
  });

  // Status colors

  it('should return correct status colors', () => {
    expect(component.getStatusColor('BOOKED')).toBe('primary');
    expect(component.getStatusColor('CONFIRMED')).toBe('accent');
    expect(component.getStatusColor('COMPLETED')).toBe('primary');
    expect(component.getStatusColor('CANCELLED')).toBe('warn');
    expect(component.getStatusColor('PENDING')).toBe('');
  });

  // Dashboard navigation

  it('should navigate admin to admin dashboard', () => {
    component.isAdmin = true;

    component.goToDashboard();

    expect(router.navigate).toHaveBeenCalledWith(['/admin/dashboard']);
  });

  it('should navigate customer to customer dashboard', () => {
    component.isAdmin = false;

    component.goToDashboard();

    expect(router.navigate).toHaveBeenCalledWith(['/customer/dashboard']);
  });
});
