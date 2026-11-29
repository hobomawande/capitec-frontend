import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi, describe, beforeEach, it, expect } from 'vitest';

import { AppointmentConfirmation } from './appointment-confirmation';
import { AppointmentService } from '../../../../core/services/appointment';
import { AppointmentResponse } from '../../../../Models/appointment/AppointmentResponse';

describe('AppointmentConfirmation', () => {
  let component: AppointmentConfirmation;
  let fixture: ComponentFixture<AppointmentConfirmation>;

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
    customerName: 'Test Customer',
    reason: 'Test reason',
    province: 'Gauteng'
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
      imports: [AppointmentConfirmation],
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
      .overrideComponent(AppointmentConfirmation, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AppointmentConfirmation);
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.appointment()).toBeNull();
    expect(component.loading()).toBe(true);
    expect(component.error()).toBe('');
  });

  it('should load appointment when ID exists', () => {
    component.ngOnInit();

    expect(appointmentServiceMock.getAppointmentById).toHaveBeenCalledWith('1');

    expect(component.appointment()).toEqual(mockAppointment);
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('');
  });

  it('should set error when appointment ID is missing', () => {
    activatedRouteMock.snapshot.paramMap.get.mockReturnValue(null);

    component.ngOnInit();

    expect(component.error()).toBe('Appointment reference not found.');
    expect(component.loading()).toBe(false);
    expect(appointmentServiceMock.getAppointmentById).not.toHaveBeenCalled();
  });

  it('should handle appointment loading errors', () => {
    appointmentServiceMock.getAppointmentById.mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    component.ngOnInit();

    expect(component.appointment()).toBeNull();
    expect(component.loading()).toBe(false);
    expect(component.error()).toBe('Unable to retrieve appointment confirmation.');
  });

  it('should call service with the appointment ID from the route', () => {
    activatedRouteMock.snapshot.paramMap.get.mockReturnValue('APT123');

    component.ngOnInit();

    expect(appointmentServiceMock.getAppointmentById).toHaveBeenCalledWith('APT123');
  });

  it('should stop loading after successful response', () => {
    component.ngOnInit();

    expect(component.loading()).toBe(false);
  });

  it('should stop loading after failed response', () => {
    appointmentServiceMock.getAppointmentById.mockReturnValue(
      throwError(() => new Error('Network error')),
    );

    component.ngOnInit();

    expect(component.loading()).toBe(false);
  });
});
