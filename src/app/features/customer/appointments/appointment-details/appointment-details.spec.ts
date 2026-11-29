import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi, describe, beforeEach, it, expect } from 'vitest';

import { AppointmentDetails } from './appointment-details';
import { AppointmentService } from '../../../../core/services/appointment';
import { AppointmentResponse } from '../../../../Models/appointment/AppointmentResponse';

describe('AppointmentDetails', () => {
  let component: AppointmentDetails;
  let fixture: ComponentFixture<AppointmentDetails>;

  let appointmentServiceMock: any;
  let activatedRouteMock: any;

  const mockAppointment = {
    id: '1',
    appointmentReference: 'APT001',
    customerId: 'C001',
    branchId: 'B001',
    branchName: 'Johannesburg Branch',
    serviceName: 'Account Opening',
    appointmentDate: '2026-11-30',
    startTime: '09:00',
    endTime: '09:30',
    status: 'CONFIRMED',
    customerName: 'C001',
    province: 'C001',
    reason: 'testing'
  } as AppointmentResponse;

  beforeEach(async () => {
    appointmentServiceMock = {
      getAppointmentById: vi.fn().mockReturnValue(of(mockAppointment)),
    };

    activatedRouteMock = {
      snapshot: {
        paramMap: {
          get: vi.fn().mockReturnValue('1'),
        },
      },
    };

    await TestBed.configureTestingModule({
      imports: [AppointmentDetails],
      providers: [
        {
          provide: AppointmentService,
          useValue: appointmentServiceMock,
        },
        {
          provide: ActivatedRoute,
          useValue: activatedRouteMock,
        },
      ],
    })
      .overrideComponent(AppointmentDetails, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AppointmentDetails);
    component = fixture.componentInstance;
  });

  // Component creation
  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  // Initial values
  it('should initialize with default values', () => {
    expect(component.appointment()).toBeNull();
    expect(component.loading()).toBe(true);
    expect(component.errorMessage()).toBe('');
  });

  // Successful loading
  it('should load appointment when ID exists', () => {
    component.ngOnInit();

    expect(appointmentServiceMock.getAppointmentById).toHaveBeenCalledWith('1');

    expect(component.appointment()).toEqual(mockAppointment);
    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('');
  });

  // Missing ID
  it('should display error when appointment ID is missing', () => {
    activatedRouteMock.snapshot.paramMap.get.mockReturnValue(null);

    component.ngOnInit();

    expect(component.errorMessage()).toBe('Appointment ID not found');
    expect(component.loading()).toBe(false);
    expect(appointmentServiceMock.getAppointmentById).not.toHaveBeenCalled();
  });

  // Service error
  it('should handle appointment loading errors', () => {
    appointmentServiceMock.getAppointmentById.mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    component.ngOnInit();

    expect(component.appointment()).toBeNull();
    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Unable to load appointment details');
  });

  // Timeline tests
  it('should return cancelled timeline steps', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'CANCELLED',
    } as AppointmentResponse);

    expect(component.getTimelineSteps()).toEqual([
      { label: 'Booking Received', completed: true },
      { label: 'Cancelled', completed: true },
    ]);
  });

  it('should return pending timeline steps', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'PENDING',
    } as AppointmentResponse);

    expect(component.getTimelineSteps()).toEqual([
      { label: 'Booking Received', completed: true },
      { label: 'Confirmed', completed: false },
      { label: 'Completed', completed: false },
    ]);
  });

  it('should return confirmed timeline steps', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'CONFIRMED',
    } as AppointmentResponse);

    expect(component.getTimelineSteps()).toEqual([
      { label: 'Booking Received', completed: true },
      { label: 'Confirmed', completed: true },
      { label: 'Completed', completed: false },
    ]);
  });

  it('should return completed timeline steps', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'COMPLETED',
    } as AppointmentResponse);

    expect(component.getTimelineSteps()).toEqual([
      { label: 'Booking Received', completed: true },
      { label: 'Confirmed', completed: true },
      { label: 'Completed', completed: true },
    ]);
  });

  it('should default to first timeline step for unknown status', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'UNKNOWN',
    } as AppointmentResponse);

    expect(component.getTimelineSteps()).toEqual([
      { label: 'Booking Received', completed: true },
      { label: 'Confirmed', completed: false },
      { label: 'Completed', completed: false },
    ]);
  });

  // Notification tests
  it('should return pending notification', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'PENDING',
    } as AppointmentResponse);

    expect(component.getNotification()).toBe(
      'Your appointment booking has been received and is awaiting confirmation.',
    );
  });

  it('should return confirmed notification', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'CONFIRMED',
    } as AppointmentResponse);

    expect(component.getNotification()).toBe('Great! Your appointment has been confirmed.');
  });

  it('should return completed notification', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'COMPLETED',
    } as AppointmentResponse);

    expect(component.getNotification()).toBe('Your appointment has been successfully completed.');
  });

  it('should return cancelled notification', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'CANCELLED',
    } as AppointmentResponse);

    expect(component.getNotification()).toBe('This appointment has been cancelled.');
  });

  it('should return default notification for unknown status', () => {
    component.appointment.set({
      ...mockAppointment,
      status: 'UNKNOWN',
    } as AppointmentResponse);

    expect(component.getNotification()).toBe('Appointment status is currently unavailable.');
  });

  it('should return default notification when appointment is null', () => {
    component.appointment.set(null);

    expect(component.getNotification()).toBe('Appointment status is currently unavailable.');
  });
});
