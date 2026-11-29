import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { AppointmentCreateComponent } from './appointment-create';

import { BranchService } from '../../../core/services/branch';
import { AppointmentService } from '../../../core/services/appointment';
import { AuthService } from '../../../core/services/auth';

describe('AppointmentCreateComponent', () => {
  let component: AppointmentCreateComponent;
  let fixture: ComponentFixture<AppointmentCreateComponent>;

  let branchService: any;
  let appointmentService: any;
  let authService: any;
  let router: any;

  const mockBranches = [
    {
      id: 'branch-1',
      branchName: 'Johannesburg Branch',
      province: 'Gauteng',
      active: true,
    },
    {
      id: 'branch-2',
      branchName: 'Cape Town Branch',
      province: 'Western Cape',
      active: true,
    },
  ];

  const mockAppointments = [
    {
      id: 'appointment-1',
      customerId: 'customer-123',
      appointmentDate: '2026-11-30',
      startTime: '09:00:00',
      status: 'PENDING',
    },
    {
      id: 'appointment-2',
      customerId: 'customer-123',
      appointmentDate: '2026-11-30',
      startTime: '10:00:00',
      status: 'CONFIRMED',
    },
    {
      id: 'appointment-3',
      customerId: 'customer-456',
      appointmentDate: '2026-11-30',
      startTime: '11:00:00',
      status: 'PENDING',
    },
  ];

  beforeEach(async () => {
    branchService = {
      getActiveBranches: vi.fn().mockReturnValue(of(mockBranches)),
    };

    appointmentService = {
      getAllAppointments: vi.fn().mockReturnValue(of(mockAppointments)),
      createAppointment: vi.fn().mockReturnValue(of({ id: 'new-appointment-123' })),
    };

    authService = {
      getCurrentUser: vi.fn().mockReturnValue({
        staffId: 'customer-123',
        role: 'CUSTOMER',
      }),
    };

    router = {
      navigate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AppointmentCreateComponent],
      providers: [
        FormBuilder,
        { provide: BranchService, useValue: branchService },
        { provide: AppointmentService, useValue: appointmentService },
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
      ],
    })
      .overrideComponent(AppointmentCreateComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AppointmentCreateComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // Component initialization

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the booking form', () => {
    expect(component.bookingForm).toBeTruthy();
    expect(component.bookingForm.controls.province).toBeDefined();
    expect(component.bookingForm.controls.branchId).toBeDefined();
    expect(component.bookingForm.controls.serviceName).toBeDefined();
    expect(component.bookingForm.controls.appointmentDate).toBeDefined();
    expect(component.bookingForm.controls.appointmentTime).toBeDefined();
  });

  it('should set the dashboard route for customers', () => {
    component.ngOnInit();

    expect(component.dashboardRoute).toBe('/customer/dashboard');
  });

  it('should set the dashboard route for administrators', () => {
    authService.getCurrentUser.mockReturnValue({
      staffId: 'staff-123',
      role: 'ADMIN',
    });

    component.ngOnInit();

    expect(component.dashboardRoute).toBe('/admin/dashboard');
  });

  // Branch loading

  it('should load active branches', () => {
    component.loadBranches();

    expect(branchService.getActiveBranches).toHaveBeenCalled();
    expect(component.branches).toEqual(mockBranches);
    expect(component.loading()).toBe(false);
  });

  it('should handle branch loading errors', () => {
    branchService.getActiveBranches.mockReturnValue(throwError(() => new Error('Server error')));

    component.loadBranches();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Unable to load branches.');
  });

  it('should filter branches by selected province after loading', () => {
    component.bookingForm.controls.province.setValue('Gauteng');

    component.loadBranches();

    expect(component.filteredBranches).toHaveLength(1);
    expect(component.filteredBranches[0].province).toBe('Gauteng');
  });

  it('should return an empty filtered branch list when province does not match', () => {
    component.bookingForm.controls.province.setValue('Limpopo');

    component.loadBranches();

    expect(component.filteredBranches).toHaveLength(0);
  });

  // Province filtering

  it('should filter branches when province changes', () => {
    // @ts-ignore
    component.branches = mockBranches;

    component.bookingForm.controls.province.setValue('Western Cape');

    component.bookingForm.controls.branchId.setValue('branch-1');

    component.provinceChanged();

    expect(component.filteredBranches).toHaveLength(1);
    expect(component.filteredBranches[0].id).toBe('branch-2');
  });

  it('should clear the selected branch when province changes', () => {
    component.bookingForm.controls.province.setValue('Gauteng');
    component.bookingForm.controls.branchId.setValue('branch-1');

    // @ts-ignore
    component.branches = mockBranches;

    component.provinceChanged();

    expect(component.bookingForm.controls.branchId.value).toBe('');
  });

  // Date handling

  it('should return a minimum date', () => {
    const result = component.getMinDate();

    expect(result).toBeInstanceOf(Date);
  });

  it('should submit a date string correctly', () => {
    component.bookingForm.setValue({
      province: 'Gauteng',
      branchId: 'branch-1',
      serviceName: 'Account Opening',
      appointmentDate: '2026-11-30',
      appointmentTime: '08:00',
    });

    component.submit();

    expect(appointmentService.createAppointment).toHaveBeenCalledWith(
      expect.objectContaining({
        appointmentDate: '2026-11-30',
      }),
    );
  });

  it('should load available appointment slots', () => {
    component.bookingForm.controls.appointmentDate.setValue('2026-11-30');

    component.loadAvailableSlots();

    expect(appointmentService.getAllAppointments).toHaveBeenCalled();
    expect(component.availableSlots()).not.toContain('09:00');
    expect(component.availableSlots()).not.toContain('10:00');
    expect(component.availableSlots()).toContain('08:00');
  });

  it('should not remove appointments belonging to another customer', () => {
    component.bookingForm.controls.appointmentDate.setValue('2026-11-30');

    component.loadAvailableSlots();

    expect(component.availableSlots()).toContain('11:00');
  });

  it('should ignore cancelled appointments when calculating slots', () => {
    appointmentService.getAllAppointments.mockReturnValue(
      of([
        {
          customerId: 'customer-123',
          appointmentDate: '2026-11-30',
          startTime: '09:00:00',
          status: 'CANCELLED',
        },
      ]),
    );

    component.bookingForm.controls.appointmentDate.setValue('2026-11-30');

    component.loadAvailableSlots();

    expect(component.availableSlots()).toContain('09:00');
  });

  it('should ignore completed appointments when calculating slots', () => {
    appointmentService.getAllAppointments.mockReturnValue(
      of([
        {
          customerId: 'customer-123',
          appointmentDate: '2026-11-30',
          startTime: '09:00:00',
          status: 'COMPLETED',
        },
      ]),
    );

    component.bookingForm.controls.appointmentDate.setValue('2026-11-30');

    component.loadAvailableSlots();

    expect(component.availableSlots()).toContain('09:00');
  });

  it('should ignore no-show appointments when calculating slots', () => {
    appointmentService.getAllAppointments.mockReturnValue(
      of([
        {
          customerId: 'customer-123',
          appointmentDate: '2026-11-30',
          startTime: '09:00:00',
          status: 'NO_SHOW',
        },
      ]),
    );

    component.bookingForm.controls.appointmentDate.setValue('2026-11-30');

    component.loadAvailableSlots();

    expect(component.availableSlots()).toContain('09:00');
  });

  it('should handle errors when loading appointment slots', () => {
    appointmentService.getAllAppointments.mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    component.loadAvailableSlots();

    expect(component.error()).toBe('Unable to load appointment.');
    expect(component.loading()).toBe(false);
  });

  // Form validation

  it('should mark the form as invalid when required fields are empty', () => {
    expect(component.bookingForm.invalid).toBe(true);
  });

  it('should not submit an invalid form', () => {
    component.submit();

    expect(appointmentService.createAppointment).not.toHaveBeenCalled();
  });

  // Appointment submission

  it('should submit a valid appointment', () => {
    component.bookingForm.setValue({
      province: 'Gauteng',
      branchId: 'branch-1',
      serviceName: 'Account Opening',
      appointmentDate: '2026-11-30',
      appointmentTime: '08:00',
    });

    component.submit();

    expect(appointmentService.createAppointment).toHaveBeenCalledWith({
      branchId: 'branch-1',
      serviceName: 'Account Opening',
      appointmentDate: '2026-11-30',
      startTime: '08:00',
      province: 'Gauteng',
      customerId: 'customer-123',
    });
  });

  it('should navigate after successful appointment creation', () => {
    component.bookingForm.setValue({
      province: 'Gauteng',
      branchId: 'branch-1',
      serviceName: 'Account Opening',
      appointmentDate: '2026-11-30',
      appointmentTime: '08:00',
    });

    component.submit();

    expect(router.navigate).toHaveBeenCalledWith(['/customer/appointments', 'new-appointment-123']);

    expect(component.loading()).toBe(false);
  });

  it('should handle appointment creation errors', () => {
    appointmentService.createAppointment.mockReturnValue(
      throwError(() => ({
        error: {
          message: 'Booking failed',
        },
      })),
    );

    component.bookingForm.setValue({
      province: 'Gauteng',
      branchId: 'branch-1',
      serviceName: 'Account Opening',
      appointmentDate: '2026-11-30',
      appointmentTime: '08:00',
    });

    component.submit();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Booking failed');
  });

  it('should show a default error when appointment creation fails without a message', () => {
    appointmentService.createAppointment.mockReturnValue(throwError(() => ({})));

    component.bookingForm.setValue({
      province: 'Gauteng',
      branchId: 'branch-1',
      serviceName: 'Account Opening',
      appointmentDate: '2026-11-30',
      appointmentTime: '08:00',
    });

    component.submit();

    expect(component.errorMessage()).toBe('Appointment booking failed.');
  });
});
