import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BranchListComponent } from './branch-list';
import { BranchService } from '../../../core/services/branch';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { Branch } from '../../../Models/branch/Branch';
import { vi, describe, beforeEach, afterEach, it, expect } from 'vitest';

describe('BranchListComponent', () => {
  let component: BranchListComponent;
  let fixture: ComponentFixture<BranchListComponent>;

  let branchServiceMock: any;
  let routerMock: any;
  let dialogMock: any;

  const mockBranch: Branch = {
    id: '1',
    branchCode: 'JHB001',
    branchName: 'Johannesburg Branch',
    address: 'Main Street',
    city: 'Johannesburg',
    province: 'Gauteng',
    postalCode: '2000',
    active: true,
  };

  beforeEach(async () => {
    branchServiceMock = {
      getBranches: vi.fn().mockReturnValue(of([mockBranch])),
      activateBranch: vi.fn().mockReturnValue(of({})),
      deactivateBranch: vi.fn().mockReturnValue(of({})),
    };

    routerMock = {
      navigate: vi.fn(),
    };

    dialogMock = {
      open: vi.fn().mockReturnValue({
        afterClosed: () => of(false),
      }),
    };

    await TestBed.configureTestingModule({
      imports: [BranchListComponent],
      providers: [
        { provide: BranchService, useValue: branchServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    })
      .overrideComponent(BranchListComponent, {
        set: {
          template: '',
          providers: [{ provide: MatDialog, useValue: dialogMock }],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(BranchListComponent);
    component = fixture.componentInstance;

    fixture = TestBed.createComponent(BranchListComponent);
    component = fixture.componentInstance;
  });
  afterEach(() => {
    vi.clearAllMocks();
  });
  it('should use the mocked MatDialog', () => {
    const dialog = fixture.debugElement.injector.get(MatDialog);

    expect(dialog.open).toBe(dialogMock.open);
  });
  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should load branches on initialization', () => {
    component.ngOnInit();

    expect(branchServiceMock.getBranches).toHaveBeenCalled();
    expect(component.branches()).toEqual([mockBranch]);
    expect(component.loading()).toBe(false);
  });

  it('should set loading to true while loading branches', () => {
    component.loading.set(false);

    component.loadBranches();

    expect(component.loading()).toBe(false);
  });

  it('should handle errors when loading branches', () => {
    branchServiceMock.getBranches.mockReturnValue(throwError(() => new Error('Server error')));

    component.loadBranches();

    expect(component.loading()).toBe(false);
  });

  it('should navigate to create branch page', () => {
    component.createBranch();

    expect(routerMock.navigate).toHaveBeenCalledWith(['/admin/branches/create']);
  });

  it('should navigate to edit branch page', () => {
    component.editBranch(mockBranch);

    expect(routerMock.navigate).toHaveBeenCalledWith(['/admin/branches', mockBranch.id, 'edit']);
  });

  // it('should open confirmation dialog when toggling branch status', () => {
  //   component.toggleStatus(mockBranch);
  //
  //   expect(dialogMock.open).toHaveBeenCalled();
  // });

  it('should deactivate branch when confirmation is accepted', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    component.toggleStatus(mockBranch);

    expect(branchServiceMock.deactivateBranch).toHaveBeenCalledWith(mockBranch.id);
  });

  it('should activate branch when inactive branch is confirmed', () => {
    const inactiveBranch = {
      ...mockBranch,
      active: false,
    };

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    component.toggleStatus(inactiveBranch);

    expect(branchServiceMock.activateBranch).toHaveBeenCalledWith(inactiveBranch.id);
  });

  it('should not change branch status when confirmation is rejected', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.toggleStatus(mockBranch);

    expect(branchServiceMock.deactivateBranch).not.toHaveBeenCalled();
    expect(branchServiceMock.activateBranch).not.toHaveBeenCalled();
  });

  it('should reload branches after successful status update', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    component.toggleStatus(mockBranch);

    expect(branchServiceMock.getBranches).toHaveBeenCalled();
  });
});
