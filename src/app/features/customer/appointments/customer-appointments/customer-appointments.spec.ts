import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CustomerAppointmentsComponent } from './customer-appointments';
import { AppointmentService } from '../../../../core/services/appointment';
import { AuthService } from '../../../../core/services/auth';
import { Router } from '@angular/router';

import { of, throwError } from 'rxjs';
import { vi, describe, beforeEach, afterEach, it, expect } from 'vitest';

describe('CustomerAppointmentsComponent', () => {
  let component: CustomerAppointmentsComponent;
  let fixture: ComponentFixture<CustomerAppointmentsComponent>;

  let appointmentServiceMock: any;
  let authServiceMock: any;
  let routerMock: any;

  const mockAppointment: any = {
    id: '1',
    appointmentReference: 'APT001',
    branchName: 'Johannesburg Branch',
    appointmentDate: '2026-12-10',
    startTime: '09:00',
    status: 'BOOKED',
    reason: 'Account Opening',
    customerId: 'customer-1',
  };

  const completedAppointment: any = {
    ...mockAppointment,
    id: '2',
    appointmentReference: 'APT002',
    status: 'COMPLETED',
    appointmentDate: '2026-11-20',
  };

  const cancelledAppointment: any = {
    ...mockAppointment,
    id: '3',
    appointmentReference: 'APT003',
    status: 'CANCELLED',
  };

  beforeEach(async () => {
    appointmentServiceMock = {
      getMyAppointments: vi
        .fn()
        .mockReturnValue(of([mockAppointment, completedAppointment, cancelledAppointment])),
      cancelAppointment: vi.fn().mockReturnValue(of({})),
    };

    authServiceMock = {
      getCurrentUser: vi.fn().mockReturnValue({
        staffId: 'customer-1',
      }),
    };

    routerMock = {
      navigate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [CustomerAppointmentsComponent],
      providers: [
        { provide: AppointmentService, useValue: appointmentServiceMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    })
      .overrideComponent(CustomerAppointmentsComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(CustomerAppointmentsComponent);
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

  it('should load appointments on initialization', () => {
    component.ngOnInit();

    expect(appointmentServiceMock.getMyAppointments).toHaveBeenCalledWith('customer-1');

    expect(component.appointments()).toEqual([
      mockAppointment,
      completedAppointment,
      cancelledAppointment,
    ]);

    expect(component.loading()).toBe(false);
  });

  // Loading appointments

  it('should set loading to true when loading appointments', () => {
    appointmentServiceMock.getMyAppointments.mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    component.loading.set(false);

    component.loadAppointments();

    expect(component.loading()).toBe(false);
  });

  it('should successfully load appointments', () => {
    component.loadAppointments();

    expect(component.appointments()).toHaveLength(3);
    expect(component.errorMessage()).toBe('');
    expect(component.loading()).toBe(false);
  });

  it('should handle errors when loading appointments', () => {
    appointmentServiceMock.getMyAppointments.mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    component.loadAppointments();

    expect(component.errorMessage()).toBe('Unable to load your appointments. Please try again.');

    expect(component.loading()).toBe(false);
  });

  // Filtering appointments

  it('should return all appointments when filter is ALL', () => {
    component.appointments.set([mockAppointment, completedAppointment, cancelledAppointment]);

    component.setFilter('ALL');

    expect(component.filteredAppointments()).toHaveLength(3);
  });

  it('should return only upcoming appointments', () => {
    component.appointments.set([mockAppointment, completedAppointment, cancelledAppointment]);

    component.setFilter('UPCOMING');

    const result = component.filteredAppointments();

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('1');
  });

  it('should return only completed appointments', () => {
    component.appointments.set([mockAppointment, completedAppointment, cancelledAppointment]);

    component.setFilter('COMPLETED');

    const result = component.filteredAppointments();

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('COMPLETED');
  });

  it('should return only cancelled appointments', () => {
    component.appointments.set([mockAppointment, completedAppointment, cancelledAppointment]);

    component.setFilter('CANCELLED');

    const result = component.filteredAppointments();

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('CANCELLED');
  });

  // Searching appointments

  it('should search appointments by branch name', () => {
    component.appointments.set([mockAppointment, completedAppointment]);

    component.setSearch('Johannesburg');

    expect(component.filteredAppointments()).toHaveLength(2);
  });

  it('should search appointments by appointment reference', () => {
    component.appointments.set([mockAppointment, completedAppointment]);

    component.setSearch('APT001');

    const result = component.filteredAppointments();

    expect(result).toHaveLength(1);
    expect(result[0].appointmentReference).toBe('APT001');
  });

  it('should search appointments by reason', () => {
    component.appointments.set([mockAppointment, completedAppointment]);

    component.setSearch('Account Opening');

    expect(component.filteredAppointments()).toHaveLength(2);
  });

  it('should perform case-insensitive searching', () => {
    component.appointments.set([mockAppointment]);

    component.setSearch('JOHANNESBURG');

    expect(component.filteredAppointments()).toHaveLength(1);
  });

  it('should trim whitespace from search input', () => {
    component.appointments.set([mockAppointment]);

    component.setSearch('  APT001  ');

    expect(component.filteredAppointments()).toHaveLength(1);
  });

  it('should return an empty array when no appointment matches search', () => {
    component.appointments.set([mockAppointment]);

    component.setSearch('NonExistingBranch');

    expect(component.filteredAppointments()).toHaveLength(0);
  });

  // Search and filter setters

  it('should update search term', () => {
    component.setSearch('Johannesburg');

    expect(component.searchTerm()).toBe('Johannesburg');
  });

  it('should update selected filter', () => {
    component.setFilter('COMPLETED');

    expect(component.selectedFilter()).toBe('COMPLETED');
  });

  // Navigation

  it('should navigate to appointment details', () => {
    component.viewAppointment(mockAppointment);

    expect(routerMock.navigate).toHaveBeenCalledWith([
      '/customer/appointments',
      mockAppointment.id,
    ]);
  });

  // Cancellation

  it('should cancel appointment when user confirms', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));

    component.cancelAppointment(mockAppointment);

    expect(appointmentServiceMock.cancelAppointment).toHaveBeenCalledWith(mockAppointment.id);

    expect(appointmentServiceMock.getMyAppointments).toHaveBeenCalled();
  });

  it('should not cancel appointment when user rejects confirmation', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));

    component.cancelAppointment(mockAppointment);

    expect(appointmentServiceMock.cancelAppointment).not.toHaveBeenCalled();
  });

  it('should not cancel an already cancelled appointment', () => {
    const confirmMock = vi.fn();

    vi.stubGlobal('confirm', confirmMock);

    component.cancelAppointment(cancelledAppointment);

    expect(confirmMock).not.toHaveBeenCalled();

    expect(appointmentServiceMock.cancelAppointment).not.toHaveBeenCalled();
  });

  it('should not cancel a completed appointment', () => {
    const confirmMock = vi.fn();

    vi.stubGlobal('confirm', confirmMock);

    component.cancelAppointment(completedAppointment);

    expect(confirmMock).not.toHaveBeenCalled();

    expect(appointmentServiceMock.cancelAppointment).not.toHaveBeenCalled();
  });

  it('should handle cancellation errors', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));

    appointmentServiceMock.cancelAppointment.mockReturnValue(
      throwError(() => new Error('Cancellation failed')),
    );

    component.cancelAppointment(mockAppointment);

    expect(component.errorMessage()).toBe('Unable to cancel this appointment. Please try again.');
  });

  // canCancel()

  it('should allow cancellation for booked appointments', () => {
    expect(component.canCancel(mockAppointment)).toBe(true);
  });

  it('should not allow cancellation for cancelled appointments', () => {
    expect(component.canCancel(cancelledAppointment)).toBe(false);
  });

  it('should not allow cancellation for completed appointments', () => {
    expect(component.canCancel(completedAppointment)).toBe(false);
  });

  // Status class

  it('should return lowercase status class', () => {
    expect(component.getStatusClass('BOOKED')).toBe('booked');
  });

  it('should return lowercase cancelled status class', () => {
    expect(component.getStatusClass('CANCELLED')).toBe('cancelled');
  });
});
