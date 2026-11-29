import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { UserEdit } from './user-edit';
import { StaffService } from '../../../../core/services/staff';
import { ConfirmDialog } from '../../../../core/confirm-dialog/confirm-dialog';
import { StaffResponse } from '../../../../Models/user/StaffResponse';

describe('UserEdit', () => {
  let component: UserEdit;
  let fixture: ComponentFixture<UserEdit>;

  let staffService: any;
  let router: any;
  let dialogMock: any;
  let route: any;

  const mockUser = {
    id: 'staff-123',
    firstName: 'John',
    lastName: 'Smith',
    email: 'john@example.com',
    role: 'STAFF',
    enabled: true,
  } as StaffResponse;

  const updatedUser = {
    ...mockUser,
    role: 'ADMIN',
  } as StaffResponse;

  beforeEach(async () => {
    staffService = {
      getStaffById: vi.fn(),
      updateRole: vi.fn(),
      updateStatus: vi.fn(),
    };

    router = {
      navigate: vi.fn(),
    };

    route = {
      snapshot: {
        paramMap: {
          get: vi.fn().mockReturnValue('staff-123'),
        },
      },
    };

    dialogMock = {
      open: vi.fn(),
    };

    staffService.getStaffById.mockReturnValue(of(mockUser));

    await TestBed.configureTestingModule({
      imports: [UserEdit],
      providers: [
        FormBuilder,
        { provide: StaffService, useValue: staffService },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: route },
        { provide: MatDialog, useValue: dialogMock },
      ],
    })
      .overrideComponent(UserEdit, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(UserEdit);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // Initialization

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the form', () => {
    expect(component.userForm).toBeTruthy();
    expect(component.userForm.controls.firstName).toBeTruthy();
    expect(component.userForm.controls.lastName).toBeTruthy();
    expect(component.userForm.controls.email).toBeTruthy();
    expect(component.userForm.controls.role).toBeTruthy();
    expect(component.userForm.controls.enabled).toBeTruthy();
  });

  it('should have ADMIN and STAFF as available roles', () => {
    expect(component.roles).toEqual(['ADMIN', 'STAFF']);
  });

  it('should load user on initialization', () => {
    fixture.detectChanges();

    expect(staffService.getStaffById).toHaveBeenCalledWith('staff-123');
    expect(component.user()).toEqual(mockUser);
    expect(component.loading()).toBe(false);
  });

  it('should display an error when user ID is missing', () => {
    route.snapshot.paramMap.get.mockReturnValue(null);

    component.ngOnInit();

    expect(component.errorMessage()).toBe('User ID was not provided.');
    expect(staffService.getStaffById).not.toHaveBeenCalled();
  });

  // Loading user

  it('should load user details successfully', () => {
    component.loadUser('staff-123');

    expect(component.user()).toEqual(mockUser);
    expect(component.userForm.getRawValue()).toEqual({
      firstName: 'John',
      lastName: 'Smith',
      email: 'john@example.com',
      role: 'STAFF',
      enabled: true,
    });
    expect(component.loading()).toBe(false);
  });

  it('should handle user loading errors', () => {
    staffService.getStaffById.mockReturnValue(
      throwError(() => ({
        error: { message: 'User not found' },
      })),
    );

    component.loadUser('invalid-id');

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('User not found');
  });

  it('should display default error when user loading fails', () => {
    staffService.getStaffById.mockReturnValue(throwError(() => ({})));

    component.loadUser('staff-123');

    expect(component.errorMessage()).toBe('Unable to load user details.');
  });

  // Form validation

  it('should reject an invalid form', () => {
    component.user.set(mockUser);
    component.userForm.patchValue({
      firstName: '',
      lastName: '',
      email: '',
      role: '',
    });

    component.saveChanges();

    expect(component.userForm.invalid).toBe(true);
    expect(component.userForm.controls.firstName.touched).toBe(true);
    expect(component.userForm.controls.lastName.touched).toBe(true);
    expect(component.saving()).toBe(false);
    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should reject an invalid email', () => {
    component.userForm.controls.email.setValue('invalid-email');

    expect(component.userForm.controls.email.hasError('email')).toBe(true);
  });

  // Save validation

  it('should not save when there is no current user', () => {
    component.user.set(null);

    component.saveChanges();

    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should not save while another save is running', () => {
    component.user.set(mockUser);
    component.saving.set(true);

    component.saveChanges();

    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  // Dialog helpers

  function mockDialogConfirmation(confirmed: boolean): void {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(confirmed),
    });
  }

  function setValidForm(role = 'STAFF', enabled = true): void {
    component.user.set(mockUser);

    component.userForm.setValue({
      firstName: 'John',
      lastName: 'Smith',
      email: 'john@example.com',
      role,
      enabled,
    });
  }

  // Role updates

  it('should open role confirmation dialog', () => {
    setValidForm();
    mockDialogConfirmation(false);

    component.saveChanges();

    expect(dialogMock.open).toHaveBeenCalledWith(
      ConfirmDialog,
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'Update Role',
        }),
      }),
    );
  });

  it('should not update role when dialog is cancelled', () => {
    setValidForm('ADMIN');
    mockDialogConfirmation(false);

    component.saveChanges();

    expect(staffService.updateRole).not.toHaveBeenCalled();
  });

  it('should update role successfully', () => {
    setValidForm('ADMIN');
    mockDialogConfirmation(true);

    staffService.updateRole.mockReturnValue(of(updatedUser));

    // The second dialog is also required to finish the save flow.
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    staffService.updateStatus.mockReturnValue(of(updatedUser));
    staffService.getStaffById.mockReturnValue(of(updatedUser));

    component.saveChanges();

    expect(staffService.updateRole).toHaveBeenCalledWith('staff-123', 'ADMIN');

    expect(component.saving()).toBe(false);
    expect(component.successMessage()).toBe('User account updated successfully.');
  });

  it('should handle role update errors', () => {
    setValidForm('ADMIN');
    mockDialogConfirmation(true);

    staffService.updateRole.mockReturnValue(
      throwError(() => ({
        error: { message: 'Role update failed' },
      })),
    );

    component.saveChanges();

    expect(component.saving()).toBe(false);
    expect(component.errorMessage()).toBe('Role update failed');
  });

  // Status updates

  it('should not update status when confirmation is cancelled', () => {
    setValidForm('STAFF', false);
    mockDialogConfirmation(false);

    component.saveChanges();

    expect(staffService.updateStatus).not.toHaveBeenCalled();
  });

  it('should update account status successfully', () => {
    setValidForm('STAFF', false);
    mockDialogConfirmation(true);

    staffService.updateStatus.mockReturnValue(
      of({
        ...mockUser,
        enabled: false,
      }),
    );

    staffService.getStaffById.mockReturnValue(
      of({
        ...mockUser,
        enabled: false,
      }),
    );

    component.saveChanges();

    expect(staffService.updateStatus).toHaveBeenCalledWith('staff-123', false);

    expect(component.saving()).toBe(false);
    expect(component.successMessage()).toBe('User account updated successfully.');
  });

  it('should handle account status update errors', () => {
    setValidForm('STAFF', false);
    mockDialogConfirmation(true);

    staffService.updateStatus.mockReturnValue(
      throwError(() => ({
        error: { message: 'Status update failed' },
      })),
    );

    component.saveChanges();

    expect(component.saving()).toBe(false);
    expect(component.errorMessage()).toBe('Status update failed');
  });

  // Navigation

  it('should navigate back to users page', () => {
    component.goBack();

    expect(router.navigate).toHaveBeenCalledWith(['/admin/users']);
  });
});
