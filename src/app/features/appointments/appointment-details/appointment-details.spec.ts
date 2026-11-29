import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { AppointmentDetailsComponent } from './appointment-details';
import { AppointmentService } from '../../../core/services/appointment';
import { AuthService } from '../../../core/services/auth';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { AppointmentResponse } from '../../../Models/appointment/AppointmentResponse';
import { ConfirmDialog } from '../../../core/confirm-dialog/confirm-dialog';

describe('AppointmentDetailsComponent', () => {
  let component: AppointmentDetailsComponent;
  let fixture: ComponentFixture<AppointmentDetailsComponent>;

  let appointmentService: any;
  let authService: any;
  let dialogMock: { open: ReturnType<typeof vi.fn> };
  let router: any;
  let route: any;

  const mockAppointment: AppointmentResponse = {
    id: 'appointment-123',
    appointmentReference: 'APT-001',
    customerName: 'John Smith',
    customerId: 'customer-123',
    branchName: 'Johannesburg',
    reason: 'Account Opening',
    appointmentDate: '2026-12-01',
    startTime: '09:00',
    status: 'CONFIRMED',
  } as AppointmentResponse;

  beforeEach(async () => {
    appointmentService = {
      getAppointmentById: vi.fn(),
      cancelAppointment: vi.fn(),
    };

    authService = {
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

    route = {
      snapshot: {
        paramMap: {
          get: vi.fn().mockReturnValue('appointment-123'),
        },
      },
    };

    appointmentService.getAppointmentById.mockReturnValue(of(mockAppointment));

    await TestBed.configureTestingModule({
      imports: [AppointmentDetailsComponent],
      providers: [
        { provide: AppointmentService, useValue: appointmentService },
        { provide: AuthService, useValue: authService },
        { provide: MatDialog, useValue: dialogMock },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: route },
      ],
    })
      .overrideComponent(AppointmentDetailsComponent, {
        set: {
          template: '',
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AppointmentDetailsComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // Component initialization

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should load appointment on initialization', () => {
    fixture.detectChanges();

    expect(appointmentService.getAppointmentById).toHaveBeenCalledWith('appointment-123');

    expect(component.appointment()).toEqual(mockAppointment);
    expect(component.loading()).toBe(false);
  });

  it('should handle missing appointment ID', () => {
    route.snapshot.paramMap.get.mockReturnValue(null);

    component.ngOnInit();

    expect(component.errorMessage()).toBe('Appointment ID was not found.');
    expect(component.loading()).toBe(false);
    expect(appointmentService.getAppointmentById).not.toHaveBeenCalled();
  });

  // Appointment loading

  it('should load appointment successfully', () => {
    component.loadAppointment('appointment-123');

    expect(appointmentService.getAppointmentById).toHaveBeenCalledWith('appointment-123');

    expect(component.appointment()).toEqual(mockAppointment);
    expect(component.loading()).toBe(false);
  });

  it('should handle appointment loading errors', () => {
    appointmentService.getAppointmentById.mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    component.loadAppointment('appointment-123');

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Unable to load appointment details.');
  });

  it('should clear previous errors when loading appointment', () => {
    component.errorMessage.set('Previous error');

    component.loadAppointment('appointment-123');

    expect(component.errorMessage()).toBe('');
  });

  // Cancellation validation

  it('should allow cancellation of confirmed appointments', () => {
    component.appointment.set(mockAppointment);

    expect(component.canCancel()).toBe(true);
  });

  it('should allow cancellation when appointment is pending', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'PENDING',
    } as AppointmentResponse);

    expect(component.canCancel()).toBe(true);
  });

  it('should not allow cancellation of cancelled appointments', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'CANCELLED',
    } as AppointmentResponse);

    expect(component.canCancel()).toBe(false);
  });

  it('should not allow cancellation of completed appointments', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'COMPLETED',
    } as AppointmentResponse);

    expect(component.canCancel()).toBe(false);
  });

  // Cancellation

  it('should open confirmation dialog when cancelling appointment', () => {
    component.appointment.set(mockAppointment);

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.cancelAppointment();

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
    component.appointment.set(mockAppointment);

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    appointmentService.cancelAppointment.mockReturnValue(of({}));

    component.cancelAppointment();

    expect(appointmentService.cancelAppointment).toHaveBeenCalledWith({
      appointmentId: 'appointment-123',
      userId: 'customer-123',
    });

    expect(component.cancelling()).toBe(false);

    expect(appointmentService.getAppointmentById).toHaveBeenCalledWith('appointment-123');
  });

  it('should not cancel appointment when dialog is dismissed', () => {
    component.appointment.set(mockAppointment);

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.cancelAppointment();

    expect(appointmentService.cancelAppointment).not.toHaveBeenCalled();
    expect(component.cancelling()).toBe(false);
  });

  it('should handle appointment cancellation errors', () => {
    component.appointment.set(mockAppointment);

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    appointmentService.cancelAppointment.mockReturnValue(
      throwError(() => new Error('Cancellation failed')),
    );

    component.cancelAppointment();

    expect(component.cancelling()).toBe(false);

    expect(component.errorMessage()).toBe('Unable to cancel appointment. Please try again.');
  });

  it('should reload appointment after successful cancellation', () => {
    component.appointment.set(mockAppointment);

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    appointmentService.cancelAppointment.mockReturnValue(of({}));

    component.cancelAppointment();

    expect(appointmentService.getAppointmentById).toHaveBeenCalledWith('appointment-123');
  });

  // Navigation

  it('should navigate customer to customer appointments', () => {
    authService.getCurrentUser.mockReturnValue({
      staffId: 'customer-123',
      role: 'CUSTOMER',
    });

    component.goBack();

    expect(router.navigate).toHaveBeenCalledWith(['/customer/appointments']);
  });

  it('should navigate admin to admin appointments', () => {
    authService.getCurrentUser.mockReturnValue({
      staffId: 'staff-123',
      role: 'ADMIN',
    });

    component.goBack();

    expect(router.navigate).toHaveBeenCalledWith(['/admin/appointments']);
  });

  it('should navigate admin when current user is unavailable', () => {
    authService.getCurrentUser.mockReturnValue(null);

    component.goBack();

    expect(router.navigate).toHaveBeenCalledWith(['/admin/appointments']);
  });
});
