import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CustomerDashboardComponent } from './customer-dashboard';

import { AppointmentService } from '../../../../core/services/appointment';
import { AuthService } from '../../../../core/services/auth';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';

import { of, throwError } from 'rxjs';
import { vi, describe, beforeEach, afterEach, it, expect } from 'vitest';

describe('CustomerDashboardComponent', () => {
  let component: CustomerDashboardComponent;
  let fixture: ComponentFixture<CustomerDashboardComponent>;

  let appointmentServiceMock: any;
  let authMock: any;
  let routerMock: any;
  let dialogMock: any;

  const today = new Date();
  const formatDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  };

  const todayString = formatDate(today);

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const mockAppointments: any[] = [
    {
      id: '1',
      appointmentReference: 'APT001',
      appointmentDate: todayString,
      startTime: '09:00',
      status: 'PENDING',
      branchName: 'Johannesburg Branch',
    },
    {
      id: '2',
      appointmentReference: 'APT002',
      appointmentDate: formatDate(tomorrow),
      startTime: '10:00',
      status: 'CONFIRMED',
      branchName: 'Cape Town Branch',
    },
    {
      id: '3',
      appointmentReference: 'APT003',
      appointmentDate: formatDate(yesterday),
      startTime: '11:00',
      status: 'COMPLETED',
      branchName: 'Durban Branch',
    },
    {
      id: '4',
      appointmentReference: 'APT004',
      appointmentDate: formatDate(tomorrow),
      startTime: '12:00',
      status: 'CANCELLED',
      branchName: 'Johannesburg Branch',
    },
    {
      id: '5',
      appointmentReference: 'APT005',
      appointmentDate: formatDate(tomorrow),
      startTime: '13:00',
      status: 'NO_SHOW',
      branchName: 'Cape Town Branch',
    },
  ];

  const mockUser = {
    staffId: 'USER001',
    fullName: 'John Smith',
    role: 'CUSTOMER',
  };

  beforeEach(async () => {
    appointmentServiceMock = {
      getMyAppointments: vi.fn().mockReturnValue(of(mockAppointments)),
    };

    authMock = {
      getCurrentUser: vi.fn().mockReturnValue(mockUser),
      logout: vi.fn(),
    };

    routerMock = {
      navigate: vi.fn(),
    };

    dialogMock = {
      open: vi.fn().mockReturnValue({
        afterClosed: vi.fn().mockReturnValue(of(false)),
      }),
    };

    await TestBed.configureTestingModule({
      imports: [CustomerDashboardComponent],
      providers: [
        {
          provide: AppointmentService,
          useValue: appointmentServiceMock,
        },
        {
          provide: AuthService,
          useValue: authMock,
        },
        {
          provide: Router,
          useValue: routerMock,
        },
        {
          provide: MatDialog,
          useValue: dialogMock,
        },
      ],
    })
      .overrideComponent(CustomerDashboardComponent, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(CustomerDashboardComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // COMPONENT TESTS

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the customer dashboard', () => {
    component.ngOnInit();

    expect(authMock.getCurrentUser).toHaveBeenCalled();
    expect(component.firstName).toBe('John Smith');
    expect(appointmentServiceMock.getMyAppointments).toHaveBeenCalledWith('USER001');
  });

  it('should load customer appointments', () => {
    component.loadAppointments();

    expect(appointmentServiceMock.getMyAppointments).toHaveBeenCalledWith('USER001');

    expect(component.appointments()).toEqual(mockAppointments);
    expect(component.loading()).toBe(false);
  });

  it('should calculate total appointments correctly', () => {
    component.loadAppointments();

    expect(component.totalAppointments()).toBe(5);
  });

  it('should calculate upcoming appointments correctly', () => {
    component.loadAppointments();
    expect(component.upcomingAppointments()).toBe(3);
  });

  it('should include appointments scheduled for today', () => {
    const appointments = [
      {
        ...mockAppointments[0],
        appointmentDate: todayString,
        status: 'PENDING',
      },
    ];

    appointmentServiceMock.getMyAppointments.mockReturnValue(of(appointments));

    component.loadAppointments();

    expect(component.upcomingAppointments()).toBe(1);
  });

  it('should exclude cancelled appointments from upcoming appointments', () => {
    appointmentServiceMock.getMyAppointments.mockReturnValue(
      of([
        {
          ...mockAppointments[0],
          status: 'CANCELLED',
        },
      ]),
    );

    component.loadAppointments();

    expect(component.upcomingAppointments()).toBe(0);
  });

  it('should exclude completed appointments from upcoming appointments', () => {
    appointmentServiceMock.getMyAppointments.mockReturnValue(
      of([
        {
          ...mockAppointments[0],
          status: 'COMPLETED',
        },
      ]),
    );

    component.loadAppointments();

    expect(component.upcomingAppointments()).toBe(0);
  });

  it('should exclude past appointments from upcoming appointments', () => {
    appointmentServiceMock.getMyAppointments.mockReturnValue(
      of([
        {
          ...mockAppointments[0],
          appointmentDate: formatDate(yesterday),
          status: 'PENDING',
        },
      ]),
    );

    component.loadAppointments();

    expect(component.upcomingAppointments()).toBe(0);
  });

  it('should handle empty appointment response', () => {
    appointmentServiceMock.getMyAppointments.mockReturnValue(of([]));

    component.loadAppointments();

    expect(component.appointments()).toEqual([]);
    expect(component.totalAppointments()).toBe(0);
    expect(component.upcomingAppointments()).toBe(0);
    expect(component.loading()).toBe(false);
  });

  it('should handle null appointment response', () => {
    appointmentServiceMock.getMyAppointments.mockReturnValue(of(null));

    component.loadAppointments();

    expect(component.appointments()).toEqual([]);
    expect(component.totalAppointments()).toBe(0);
    expect(component.upcomingAppointments()).toBe(0);
    expect(component.loading()).toBe(false);
  });

  it('should clear previous error message before loading', () => {
    component.errorMessage.set('Previous error');

    component.loadAppointments();

    expect(component.errorMessage()).toBe('');
  });

  it('should handle appointment loading errors', () => {
    appointmentServiceMock.getMyAppointments.mockReturnValue(
      throwError(() => new Error('Server error')),
    );

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    component.loadAppointments();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage).toBe('Unable to load your appointments. Please try again.');
    expect(component.appointments()).toEqual([]);
    expect(component.totalAppointments()).toBe(0);
    expect(component.upcomingAppointments()).toBe(0);

    consoleSpy.mockRestore();
  });

  it('should display server error message when available', () => {
    appointmentServiceMock.getMyAppointments.mockReturnValue(
      throwError(() => ({
        error: {
          message: 'Server unavailable',
        },
      })),
    );

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    component.loadAppointments();

    expect(component.errorMessage).toBe('Server unavailable');

    consoleSpy.mockRestore();
  });

  it('should navigate to appointment details', () => {
    component.viewAppointment(mockAppointments[0]);

    expect(routerMock.navigate).toHaveBeenCalledWith(['/customer/appointments', '1']);
  });

  it('should refresh appointments', () => {
    component.refreshAppointments();

    expect(appointmentServiceMock.getMyAppointments).toHaveBeenCalled();
    expect(component.appointments()).toEqual(mockAppointments);
  });

  it('should open logout confirmation dialog', () => {
    component.logout();

    expect(dialogMock.open).toHaveBeenCalled();
  });

  it('should open logout dialog with correct configuration', () => {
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
          icon: 'logout',
          color: 'warn',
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

  it('should logout when confirmation is accepted', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    component.logout();

    expect(authMock.logout).toHaveBeenCalled();
  });

  it('should navigate to login after successful logout', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    component.logout();

    expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
  });
});
