import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminDashboardComponent } from './dashboard';

import { BranchService } from '../../../core/services/branch';
import { AppointmentService } from '../../../core/services/appointment';
import { AuthService } from '../../../core/services/auth';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';

import { of, throwError } from 'rxjs';
import { vi, describe, beforeEach, afterEach, it, expect } from 'vitest';

describe('AdminDashboardComponent', () => {
  let component: AdminDashboardComponent;
  let fixture: ComponentFixture<AdminDashboardComponent>;

  let branchServiceMock: any;
  let appointmentServiceMock: any;
  let routerMock: any;
  let authMock: any;
  let dialogMock: any;

  const mockBranches = [
    {
      id: '1',
      branchCode: 'JHB001',
      branchName: 'Johannesburg Branch',
      address: 'Main Street',
      city: 'Johannesburg',
      province: 'Gauteng',
      postalCode: '2000',
      active: true,
    },
    {
      id: '2',
      branchCode: 'CPT001',
      branchName: 'Cape Town Branch',
      address: 'Long Street',
      city: 'Cape Town',
      province: 'Western Cape',
      postalCode: '8000',
      active: false,
    },
    {
      id: '3',
      branchCode: 'DBN001',
      branchName: 'Durban Branch',
      address: 'Beach Road',
      city: 'Durban',
      province: 'KwaZulu-Natal',
      postalCode: '4000',
      active: true,
    },
  ];

  const mockAppointments: any[] = [
    {
      id: '1',
      appointmentReference: 'APT001',
      appointmentDate: '2026-11-30',
      startTime: '09:00',
      status: 'PENDING',
      branchName: 'Johannesburg Branch',
    },
    {
      id: '2',
      appointmentReference: 'APT002',
      appointmentDate: '2026-12-01',
      startTime: '10:00',
      status: 'CONFIRMED',
      branchName: 'Cape Town Branch',
    },
    {
      id: '3',
      appointmentReference: 'APT003',
      appointmentDate: '2026-11-28',
      startTime: '11:00',
      status: 'COMPLETED',
      branchName: 'Durban Branch',
    },
    {
      id: '4',
      appointmentReference: 'APT004',
      appointmentDate: '2026-12-02',
      startTime: '12:00',
      status: 'CANCELLED',
      branchName: 'Johannesburg Branch',
    },
    {
      id: '5',
      appointmentReference: 'APT005',
      appointmentDate: '2026-12-03',
      startTime: '13:00',
      status: 'NO_SHOW',
      branchName: 'Cape Town Branch',
    },
    {
      id: '6',
      appointmentReference: 'APT006',
      appointmentDate: '2026-12-04',
      startTime: '14:00',
      status: 'PENDING',
      branchName: 'Durban Branch',
    },
  ];

  beforeEach(async () => {
    branchServiceMock = {
      getActiveBranches: vi.fn().mockReturnValue(of(mockBranches)),
    };

    appointmentServiceMock = {
      getAllAppointments: vi.fn().mockReturnValue(of(mockAppointments)),
    };

    routerMock = {
      navigate: vi.fn(),
    };

    authMock = {
      logout: vi.fn(),
    };

    // Mock MatDialog completely. Do not use the real MatDialog.
    dialogMock = {
      open: vi.fn().mockReturnValue({
        afterClosed: vi.fn().mockReturnValue(of(false)),
      }),
    };

    await TestBed.configureTestingModule({
      imports: [AdminDashboardComponent],
      providers: [
        { provide: BranchService, useValue: branchServiceMock },
        { provide: AppointmentService, useValue: appointmentServiceMock },
        { provide: Router, useValue: routerMock },
        { provide: AuthService, useValue: authMock },
        { provide: MatDialog, useValue: dialogMock },
      ],
    })
      .overrideComponent(AdminDashboardComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AdminDashboardComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the dashboard', () => {
    component.ngOnInit();

    expect(branchServiceMock.getActiveBranches).toHaveBeenCalled();
    expect(appointmentServiceMock.getAllAppointments).toHaveBeenCalled();
  });

  it('should load dashboard data', () => {
    component.loadDashboard();

    expect(branchServiceMock.getActiveBranches).toHaveBeenCalled();
    expect(appointmentServiceMock.getAllAppointments).toHaveBeenCalled();
  });

  // BRANCH TESTS

  it('should load branches and calculate total branches', () => {
    component.loadBranches();

    expect(component.totalBranches()).toBe(3);
    expect(component.loadingBranches()).toBe(false);
  });

  it('should calculate active branches correctly', () => {
    component.loadBranches();

    expect(component.activeBranches()).toBe(2);
  });

  it('should handle branch loading errors', () => {
    branchServiceMock.getActiveBranches.mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    component.loadBranches();

    expect(component.loadingBranches()).toBe(false);
    expect(component.branchError()).toBe('Unable to load branch information.');
  });

  it('should set branch loading to false after successful loading', () => {
    component.loadBranches();

    expect(component.loadingBranches()).toBe(false);
  });

  // APPOINTMENT TESTS

  it('should load all appointments', () => {
    component.loadAppointments();

    expect(appointmentServiceMock.getAllAppointments).toHaveBeenCalled();
    expect(component.totalAppointments()).toBe(6);
  });

  it('should calculate pending appointments', () => {
    component.loadAppointments();

    expect(component.pendingAppointments()).toBe(2);
  });

  it('should calculate confirmed appointments', () => {
    component.loadAppointments();

    expect(component.confirmedAppointments()).toBe(1);
  });

  it('should calculate completed appointments', () => {
    component.loadAppointments();

    expect(component.completedAppointments()).toBe(1);
  });

  it('should calculate upcoming appointments correctly', () => {
    component.loadAppointments();

    const expected = mockAppointments.filter(
      (appointment) =>
        appointment.appointmentDate >= component.today &&
        !['CANCELLED', 'COMPLETED', 'NO_SHOW'].includes(appointment.status.toUpperCase()),
    ).length;

    expect(component.upcomingAppointments()).toBe(expected);
  });

  it('should sort recent appointments by date and time descending', () => {
    component.loadAppointments();

    const recent = component.recentAppointments();

    expect(recent.length).toBe(5);

    expect(recent[0].id).toBe('6');
    expect(recent[1].id).toBe('5');
    expect(recent[2].id).toBe('4');
    expect(recent[3].id).toBe('2');
    expect(recent[4].id).toBe('1');
  });

  it('should only return five recent appointments', () => {
    component.loadAppointments();

    expect(component.recentAppointments().length).toBe(5);
  });

  it('should handle appointment loading errors', () => {
    appointmentServiceMock.getAllAppointments.mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    component.loadAppointments();

    expect(component.loadingAppointments()).toBe(false);
    expect(component.appointmentError()).toBe('Unable to load appointment information.');
  });

  it('should clear appointment error before loading', () => {
    component.appointmentError.set('Previous error');

    component.loadAppointments();

    expect(component.appointmentError()).toBe('');
  });

  // GENERAL TESTS

  it('should return today in YYYY-MM-DD format', () => {
    const today = component.getToday();

    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('should return the correct status class', () => {
    expect(component.getStatusClass('PENDING')).toBe('pending');
    expect(component.getStatusClass('CONFIRMED')).toBe('confirmed');
    expect(component.getStatusClass('COMPLETED')).toBe('completed');
  });

  it('should replace underscore in status class', () => {
    expect(component.getStatusClass('NO_SHOW')).toBe('no-show');
  });

  // LOGOUT TESTS

  it('should open logout confirmation dialog', () => {
    component.logout();

    expect(dialogMock.open).toHaveBeenCalled();
  });

  it('should open dialog with correct configuration', () => {
    component.logout();

    expect(dialogMock.open).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({
        width: '420px',
        maxWidth: '95vw',
        disableClose: true,
        data: expect.objectContaining({
          title: 'Logout',
          message: 'Are you sure you want to logout?',
          confirmText: 'Yes, signout',
          cancelText: 'Stay',
        }),
      }),
    );
  });

  it('should not logout when confirmation is rejected', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.logout();

    expect(authMock.logout).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should logout and navigate to login when confirmed', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    component.logout();

    expect(authMock.logout).toHaveBeenCalled();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
  });
});
