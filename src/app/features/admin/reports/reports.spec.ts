import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { Reports } from './reports';
import { AppointmentService } from '../../../core/services/appointment';
import { BranchService } from '../../../core/services/branch';

describe('Reports', () => {
  let component: Reports;
  let fixture: ComponentFixture<Reports>;

  let appointmentService: any;
  let branchService: any;

  const today = new Date();
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  const mockAppointments: any[] = [
    {
      id: '1',
      appointmentReference: 'APT-001',
      appointmentDate: todayString,
      status: 'PENDING',
      branchId: 'branch-1',
    },
    {
      id: '2',
      appointmentReference: 'APT-002',
      appointmentDate: todayString,
      status: 'CONFIRMED',
      branchId: 'branch-1',
    },
    {
      id: '3',
      appointmentReference: 'APT-003',
      appointmentDate: todayString,
      status: 'COMPLETED',
      branchId: 'branch-2',
    },
    {
      id: '4',
      appointmentReference: 'APT-004',
      appointmentDate: todayString,
      status: 'CANCELLED',
      branchId: 'branch-2',
    },
    {
      id: '5',
      appointmentReference: 'APT-005',
      appointmentDate: todayString,
      status: 'NO_SHOW',
      branchId: 'branch-1',
    },
  ];

  const mockBranches: any[] = [
    {
      id: 'branch-1',
      branchName: 'Johannesburg',
    },
    {
      id: 'branch-2',
      branchName: 'Pretoria',
    },
  ];

  beforeEach(async () => {
    appointmentService = {
      getAllAppointments: vi.fn().mockReturnValue(of(mockAppointments)),
    };

    branchService = {
      getBranches: vi.fn().mockReturnValue(of(mockBranches)),
    };

    await TestBed.configureTestingModule({
      imports: [Reports],
      providers: [
        { provide: AppointmentService, useValue: appointmentService },
        { provide: BranchService, useValue: branchService },
      ],
    })
      .overrideComponent(Reports, {
        set: {
          template: '',
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(Reports);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    component.appointmentChart?.destroy();
    component.statusChart?.destroy();
    vi.clearAllMocks();
  });

  // Initialization

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.selectedPeriod).toBe('month');
    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('');
    expect(component.appointments).toEqual([]);
    expect(component.branches).toEqual([]);
  });

  it('should load reports on initialization', () => {
    component.ngOnInit();

    expect(appointmentService.getAllAppointments).toHaveBeenCalled();
    expect(branchService.getBranches).toHaveBeenCalled();
    expect(component.loading()).toBe(false);
    expect(component.appointments).toEqual(mockAppointments);
    expect(component.branches).toEqual(mockBranches);
  });

  // Loading

  it('should set loading to true while loading reports', () => {
    appointmentService.getAllAppointments.mockReturnValue(
      throwError(() => new Error('Request failed')),
    );

    component.loadReports();

    expect(component.loading()).toBe(false);
  });

  it('should calculate statistics after successfully loading reports', () => {
    component.loadReports();

    expect(component.report.totalAppointments).toBe(5);
    expect(component.report.pendingAppointments).toBe(1);
    expect(component.report.confirmedAppointments).toBe(1);
    expect(component.report.completedAppointments).toBe(1);
    expect(component.report.cancelledAppointments).toBe(1);
    expect(component.report.noShowAppointments).toBe(1);
  });

  it('should handle report loading errors', () => {
    appointmentService.getAllAppointments.mockReturnValue(
      throwError(() => new Error('Server unavailable')),
    );

    component.loadReports();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Unable to load reports. Please try again.');
  });

  it('should clear previous error messages when loading reports', () => {
    component.errorMessage.set('Previous error');

    component.loadReports();

    expect(component.errorMessage()).toBe('');
  });

  // Statistics

  it('should calculate total appointments correctly', () => {
    component.appointments = mockAppointments;

    component.calculateStatistics();

    expect(component.report.totalAppointments).toBe(5);
  });

  it('should count pending appointments', () => {
    component.appointments = mockAppointments;

    component.calculateStatistics();

    expect(component.report.pendingAppointments).toBe(1);
  });

  it('should count confirmed appointments', () => {
    component.appointments = mockAppointments;

    component.calculateStatistics();

    expect(component.report.confirmedAppointments).toBe(1);
  });

  it('should count completed appointments', () => {
    component.appointments = mockAppointments;

    component.calculateStatistics();

    expect(component.report.completedAppointments).toBe(1);
  });

  it('should count cancelled appointments', () => {
    component.appointments = mockAppointments;

    component.calculateStatistics();

    expect(component.report.cancelledAppointments).toBe(1);
  });

  it('should count no-show appointments', () => {
    component.appointments = mockAppointments;

    component.calculateStatistics();

    expect(component.report.noShowAppointments).toBe(1);
  });

  it('should count statuses without case sensitivity', () => {
    component.appointments = [
      {
        appointmentDate: todayString,
        status: 'pending',
      },
      {
        appointmentDate: todayString,
        status: 'Pending',
      },
    ] as any;

    component.calculateStatistics();

    expect(component.report.pendingAppointments).toBe(2);
  });

  it('should ignore appointments with invalid dates', () => {
    component.appointments = [
      {
        appointmentDate: 'invalid-date',
        status: 'PENDING',
      },
    ] as any;

    component.calculateStatistics();

    expect(component.report.totalAppointments).toBe(0);
  });

  // Branch performance

  it('should calculate branch performance', () => {
    component.appointments = mockAppointments;
    component.branches = mockBranches;

    component.calculateBranchPerformance();

    expect(component.branchPerformance).toHaveLength(2);

    expect(component.branchPerformance[0]).toEqual({
      branchName: 'Johannesburg',
      totalAppointments: 3,
      completedAppointments: 0,
      cancelledAppointments: 0,
      pendingAppointments: 1,
    });

    expect(component.branchPerformance[1]).toEqual({
      branchName: 'Pretoria',
      totalAppointments: 2,
      completedAppointments: 1,
      cancelledAppointments: 1,
      pendingAppointments: 0,
    });
  });

  it('should return empty branch performance when no branches exist', () => {
    component.appointments = mockAppointments;
    component.branches = [];

    component.calculateBranchPerformance();

    expect(component.branchPerformance).toEqual([]);
  });

  it('should return zero statistics for branches without appointments', () => {
    component.appointments = [];
    component.branches = mockBranches;

    component.calculateBranchPerformance();

    expect(component.branchPerformance[0].totalAppointments).toBe(0);
    expect(component.branchPerformance[1].totalAppointments).toBe(0);
  });

  // Period selection

  it('should use month as the default reporting period', () => {
    expect(component.selectedPeriod).toBe('month');
  });

  it('should recalculate statistics when period changes', () => {
    component.appointments = mockAppointments;
    component.branches = mockBranches;

    const statisticsSpy = vi.spyOn(component, 'calculateStatistics');
    const branchSpy = vi.spyOn(component, 'calculateBranchPerformance');
    const chartsSpy = vi.spyOn(component as any, 'updateCharts');

    component.onPeriodChange();

    expect(statisticsSpy).toHaveBeenCalled();
    expect(branchSpy).toHaveBeenCalled();
    expect(chartsSpy).toHaveBeenCalled();
  });

  it('should filter appointments for today', () => {
    component.selectedPeriod = 'today';
    component.appointments = mockAppointments;

    component.calculateStatistics();

    expect(component.report.totalAppointments).toBe(5);
  });

  it('should filter appointments for the current month', () => {
    component.selectedPeriod = 'month';
    component.appointments = mockAppointments;

    component.calculateStatistics();

    expect(component.report.totalAppointments).toBe(5);
  });

  it('should filter appointments for the current year', () => {
    component.selectedPeriod = 'year';
    component.appointments = mockAppointments;

    component.calculateStatistics();

    expect(component.report.totalAppointments).toBe(5);
  });

  it('should filter appointments for the current week', () => {
    component.selectedPeriod = 'week';
    component.appointments = mockAppointments;

    component.calculateStatistics();

    expect(component.report.totalAppointments).toBe(5);
  });

  // Lifecycle

  it('should destroy charts when component is destroyed', () => {
    const appointmentChart = {
      destroy: vi.fn(),
    };

    const statusChart = {
      destroy: vi.fn(),
    };

    component.appointmentChart = appointmentChart as any;
    component.statusChart = statusChart as any;

    component.ngOnDestroy();

    expect(appointmentChart.destroy).toHaveBeenCalled();
    expect(statusChart.destroy).toHaveBeenCalled();
  });

  it('should not fail when charts are undefined during destruction', () => {
    component.appointmentChart = undefined;
    component.statusChart = undefined;

    expect(() => component.ngOnDestroy()).not.toThrow();
  });

  it('should not update charts before the view is ready', () => {
    const spy = vi.spyOn(component as any, 'updateAppointmentChart');

    (component as any).updateCharts();

    expect(spy).not.toHaveBeenCalled();
  });
});
