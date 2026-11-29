import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RescheduleAppointment } from './reschedule-appointment';

import { AppointmentService } from '../../../../core/services/appointment';
import { AuthService } from '../../../../core/services/auth';

import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { vi, describe, beforeEach, afterEach, it, expect } from 'vitest';

describe('RescheduleAppointment', () => {
  let component: RescheduleAppointment;
  let fixture: ComponentFixture<RescheduleAppointment>;

  let appointmentServiceMock: any;
  let authServiceMock: any;
  let routerMock: any;
  let activatedRouteMock: any;

  const mockAppointment: any = {
    id: '1',
    appointmentReference: 'APT001',
    appointmentDate: '2026-12-10',
    startTime: '09:00',
    status: 'BOOKED',
    reason: 'Account Opening',
    branchName: 'Johannesburg Branch',
    customerId: 'customer-1',
  };

  const mockAppointments: any[] = [
    {
      ...mockAppointment,
      id: '2',
      startTime: '10:00',
    },
    {
      ...mockAppointment,
      id: '3',
      startTime: '11:00',
    },
    {
      ...mockAppointment,
      id: '4',
      startTime: '12:00',
      status: 'COMPLETED',
    },
    {
      ...mockAppointment,
      id: '5',
      startTime: '13:00',
      status: 'CANCELLED',
    },
  ];

  beforeEach(async () => {
    activatedRouteMock = {
      snapshot: {
        paramMap: {
          get: vi.fn().mockReturnValue('1'),
        },
      },
    };

    appointmentServiceMock = {
      getAppointmentById: vi.fn().mockReturnValue(of(mockAppointment)),

      getAllAppointments: vi.fn().mockReturnValue(of(mockAppointments)),

      updateAppointment: vi.fn().mockReturnValue(of({})),
    };

    authServiceMock = {
      getCurrentUser: vi.fn().mockReturnValue({
        staffId: 'customer-1',
        role: 'CUSTOMER',
      }),
    };

    routerMock = {
      navigate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [RescheduleAppointment],
      providers: [
        {
          provide: AppointmentService,
          useValue: appointmentServiceMock,
        },
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
        {
          provide: Router,
          useValue: routerMock,
        },
        {
          provide: ActivatedRoute,
          useValue: activatedRouteMock,
        },
      ],
    })
      .overrideComponent(RescheduleAppointment, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(RescheduleAppointment);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Component creation

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  // Initialization

  it('should load appointment on initialization', () => {
    component.ngOnInit();

    expect(appointmentServiceMock.getAppointmentById).toHaveBeenCalledWith('1');

    expect(component.appointment()).toEqual(mockAppointment);
    expect(component.loading()).toBe(false);
  });

  it('should set dashboard route for customer', () => {
    component.ngOnInit();

    expect(component.dashboardRoute).toBe('/customer/dashboard');
  });

  it('should set dashboard route for admin', () => {
    authServiceMock.getCurrentUser.mockReturnValue({
      staffId: 'admin-1',
      role: 'ADMIN',
    });

    component.ngOnInit();

    expect(component.dashboardRoute).toBe('/admin/dashboard');
  });

  it('should display error when appointment ID is missing', () => {
    activatedRouteMock.snapshot.paramMap.get.mockReturnValue(null);

    component.ngOnInit();

    expect(component.error()).toBe('Appointment ID not found.');
    expect(component.loading()).toBe(false);

    expect(appointmentServiceMock.getAppointmentById).not.toHaveBeenCalled();
  });

  it('should handle appointment loading errors', () => {
    appointmentServiceMock.getAppointmentById.mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    component.ngOnInit();

    expect(component.error()).toBe('Unable to load appointment.');
    expect(component.loading()).toBe(false);
  });

  // Appointment status validation

  it('should prevent rescheduling a cancelled appointment', () => {
    appointmentServiceMock.getAppointmentById.mockReturnValue(
      of({
        ...mockAppointment,
        status: 'CANCELLED',
      }),
    );

    component.ngOnInit();

    expect(component.error()).toBe('This appointment cannot be rescheduled.');

    expect(component.loading()).toBe(false);
    expect(appointmentServiceMock.getAllAppointments).not.toHaveBeenCalled();
  });

  it('should prevent rescheduling a completed appointment', () => {
    appointmentServiceMock.getAppointmentById.mockReturnValue(
      of({
        ...mockAppointment,
        status: 'COMPLETED',
      }),
    );

    component.ngOnInit();

    expect(component.error()).toBe('This appointment cannot be rescheduled.');
  });

  it('should prevent rescheduling a NO_SHOW appointment', () => {
    appointmentServiceMock.getAppointmentById.mockReturnValue(
      of({
        ...mockAppointment,
        status: 'NO_SHOW',
      }),
    );

    component.ngOnInit();

    expect(component.error()).toBe('This appointment cannot be rescheduled.');
  });

  // Preloaded appointment information

  it('should preload the appointment date', () => {
    component.ngOnInit();

    expect(component.appointmentDate).toEqual(new Date(2026, 11, 10));
  });

  it('should preload the appointment time', () => {
    component.ngOnInit();

    expect(component.selectedTime).toBe('09:00');
  });

  it('should preload the appointment service name', () => {
    component.ngOnInit();

    expect(component.selectedServiceName).toBe('Account Opening');
  });

  it('should load available slots after appointment is loaded', () => {
    component.ngOnInit();

    expect(appointmentServiceMock.getAllAppointments).toHaveBeenCalled();
  });

  // Date handling

  it('should return today as the minimum date', () => {
    const today = new Date();

    const expected = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    expect(component.getMinDate()).toEqual(expected);
  });

  // Available slots

  it('should clear available slots when appointment is missing', () => {
    component.appointment.set(null);

    component.appointmentDate = new Date(2026, 11, 10);

    component.loadAvailableSlots();

    expect(component.availableSlots()).toEqual([]);
  });

  it('should clear available slots when appointment date is missing', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = null;

    component.loadAvailableSlots();

    expect(component.availableSlots()).toEqual([]);
  });

  it('should reject a date in the past', () => {
    component.appointment.set(mockAppointment);

    component.appointmentDate = new Date(2020, 0, 1);

    component.loadAvailableSlots();

    expect(component.error()).toBe('Appointment date cannot be in the past.');

    expect(component.availableSlots()).toEqual([]);
    expect(component.selectedTime).toBe('');
    expect(appointmentServiceMock.getAllAppointments).not.toHaveBeenCalled();
  });

  it('should load available appointment slots', () => {
    component.ngOnInit();

    expect(component.availableSlots()).toBeInstanceOf(Array);
    expect(component.loadingSlots()).toBe(false);
  });

  it('should remove occupied appointment time slots', () => {
    component.appointment.set(mockAppointment);

    component.appointmentDate = new Date(2026, 11, 10);

    appointmentServiceMock.getAllAppointments.mockReturnValue(
      of([
        {
          ...mockAppointment,
          startTime: '10:00:00',
          status: 'BOOKED',
        },
      ]),
    );

    component.loadAvailableSlots();

    expect(component.availableSlots()).not.toContain('10:00');
  });

  it('should ignore completed appointments when checking occupied slots', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = new Date(2026, 11, 10);

    appointmentServiceMock.getAllAppointments.mockReturnValue(
      of([
        {
          ...mockAppointment,
          startTime: '10:00:00',
          status: 'COMPLETED',
        },
      ]),
    );

    component.loadAvailableSlots();

    expect(component.availableSlots()).toContain('10:00');
  });

  it('should ignore cancelled appointments when checking occupied slots', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = new Date(2026, 11, 10);

    appointmentServiceMock.getAllAppointments.mockReturnValue(
      of([
        {
          ...mockAppointment,
          startTime: '10:00:00',
          status: 'CANCELLED',
        },
      ]),
    );

    component.loadAvailableSlots();

    expect(component.availableSlots()).toContain('10:00');
  });

  it('should preserve selected time when requested', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = new Date(2026, 11, 10);
    component.selectedTime = '09:00';

    component.loadAvailableSlots(true);

    expect(component.selectedTime).toBe('09:00');
  });

  it('should clear selected time when preserveSelectedTime is false', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = new Date(2026, 11, 10);
    component.selectedTime = '09:00';

    component.loadAvailableSlots(false);

    expect(component.selectedTime).toBe('');
  });

  it('should handle available slots loading errors', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = new Date(2026, 11, 10);

    appointmentServiceMock.getAllAppointments.mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    component.loadAvailableSlots();

    expect(component.error()).toBe('Unable to load available time slots. Please try again.');

    expect(component.loadingSlots()).toBe(false);
  });

  // Saving changes

  it('should not save when appointment is missing', () => {
    component.appointment.set(null);

    component.saveChanges();

    expect(appointmentServiceMock.updateAppointment).not.toHaveBeenCalled();
  });

  it('should not save when already saving', () => {
    component.appointment.set(mockAppointment);
    component.saving.set(true);

    component.saveChanges();

    expect(appointmentServiceMock.updateAppointment).not.toHaveBeenCalled();
  });

  it('should reject saving cancelled appointments', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'CANCELLED',
    });

    component.saveChanges();

    expect(component.error()).toBe('This appointment cannot be rescheduled.');
  });

  it('should reject saving completed appointments', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'COMPLETED',
    });

    component.saveChanges();

    expect(component.error()).toBe('This appointment cannot be rescheduled.');
  });

  it('should reject saving NO_SHOW appointments', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'NO_SHOW',
    });

    component.saveChanges();

    expect(component.error()).toBe('This appointment cannot be rescheduled.');
  });

  it('should require all fields before saving', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = null;
    component.selectedTime = '';
    component.selectedServiceName = '';

    component.saveChanges();

    expect(component.error()).toBe('Please complete all fields.');
  });

  it('should reject appointment dates in the past', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = new Date(2020, 0, 1);
    component.selectedTime = '09:00';
    component.selectedServiceName = 'Account Opening';

    component.saveChanges();

    expect(component.error()).toBe('Please select a valid appointment date.');
  });

  it('should reject unavailable time slots', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = new Date(2026, 11, 10);
    component.selectedTime = '09:00';
    component.selectedServiceName = 'Account Opening';
    component.availableSlots.set(['10:00', '11:00']);

    component.saveChanges();

    expect(component.error()).toBe('Please select an available time slot.');

    expect(appointmentServiceMock.updateAppointment).not.toHaveBeenCalled();
  });

  it('should successfully update an appointment', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = new Date(2026, 11, 10);
    component.selectedTime = '10:00';
    component.selectedServiceName = 'Card Services';
    component.availableSlots.set(['10:00', '11:00']);

    component.saveChanges();

    expect(appointmentServiceMock.updateAppointment).toHaveBeenCalledWith('1', {
      appointmentDate: '2026-12-10',
      startTime: '10:00',
      serviceName: 'Card Services',
      userId: 'customer-1',
    });

    expect(component.saving()).toBe(false);

    expect(routerMock.navigate).toHaveBeenCalledWith(['/customer/appointments', '1']);
  });

  it('should handle appointment update errors', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = new Date(2026, 11, 10);
    component.selectedTime = '10:00';
    component.selectedServiceName = 'Card Services';
    component.availableSlots.set(['10:00']);

    appointmentServiceMock.updateAppointment.mockReturnValue(
      throwError(() => ({
        error: {
          message: 'Update failed',
        },
      })),
    );

    component.saveChanges();

    expect(component.saving()).toBe(false);
    expect(component.error()).toBe('Update failed');
  });

  it('should use default error message when update fails without a server message', () => {
    component.appointment.set(mockAppointment);
    component.appointmentDate = new Date(2026, 11, 10);
    component.selectedTime = '10:00';
    component.selectedServiceName = 'Card Services';
    component.availableSlots.set(['10:00']);

    appointmentServiceMock.updateAppointment.mockReturnValue(
      throwError(() => ({
        error: {},
      })),
    );

    component.saveChanges();

    expect(component.error()).toBe('Unable to update appointment. Please try again.');
  });

  // Navigation

  it('should navigate back to customer appointments', () => {
    component.goBack();

    expect(routerMock.navigate).toHaveBeenCalledWith(['/customer/appointments']);
  });

  it('should navigate back to admin appointments', () => {
    authServiceMock.getCurrentUser.mockReturnValue({
      staffId: 'admin-1',
      role: 'ADMIN',
    });

    component.goBack();

    expect(routerMock.navigate).toHaveBeenCalledWith(['admin/appointments']);
  });
});
