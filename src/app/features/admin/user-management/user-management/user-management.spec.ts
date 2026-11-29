import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { UserManagement } from './user-management';
import { StaffService } from '../../../../core/services/staff';
import { ConfirmDialog } from '../../../../core/confirm-dialog/confirm-dialog';
import { StaffResponse } from '../../../../Models/user/StaffResponse';

describe('UserManagement', () => {
  let component: UserManagement;
  let fixture: ComponentFixture<UserManagement>;

  let staffService: any;
  let dialogMock: any;

  const mockUsers: StaffResponse[] = [
    {
      id: '1',
      firstName: 'John',
      lastName: 'Smith',
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'ADMIN',
      enabled: true,
    } as StaffResponse,
    {
      id: '2',
      firstName: 'Jane',
      lastName: 'Doe',
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      role: 'STAFF',
      enabled: false,
    } as StaffResponse,
    {
      id: '3',
      firstName: 'Peter',
      lastName: 'Jones',
      fullName: 'Peter Jones',
      email: 'peter@example.com',
      role: 'CUSTOMER',
      enabled: true,
    } as StaffResponse,
  ];

  beforeEach(async () => {
    staffService = {
      getAllStaff: vi.fn(),
      updateRole: vi.fn(),
      updateStatus: vi.fn(),
    };

    dialogMock = {
      open: vi.fn(),
    };

    staffService.getAllStaff.mockReturnValue(of(mockUsers));

    await TestBed.configureTestingModule({
      imports: [UserManagement],
      providers: [
        { provide: StaffService, useValue: staffService },
        { provide: MatDialog, useValue: dialogMock },
      ],
    })
      .overrideComponent(UserManagement, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(UserManagement);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // Initialization

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with empty users', () => {
    expect(component.users()).toEqual([]);
  });

  it('should initialize loading as false', () => {
    expect(component.loading()).toBe(false);
  });

  it('should initialize with default filters', () => {
    expect(component.searchTerm()).toBe('');
    expect(component.selectedRole()).toBe('ALL');
    expect(component.selectedStatus()).toBe('ALL');
  });

  it('should initialize available roles', () => {
    expect(component.roles).toEqual(['ADMIN', 'STAFF', 'CUSTOMER']);
  });

  it('should initialize displayed columns', () => {
    expect(component.displayedColumns).toEqual(['name', 'email', 'role', 'status', 'actions']);
  });

  it('should load users on initialization', () => {
    fixture.detectChanges();

    expect(staffService.getAllStaff).toHaveBeenCalled();
    expect(component.users()).toEqual(mockUsers);
    expect(component.loading()).toBe(false);
  });

  // Loading users

  it('should load all staff successfully', () => {
    component.loadUsers();

    expect(component.users()).toEqual(mockUsers);
    expect(component.loading()).toBe(false);
  });

  it('should clear previous errors when loading users', () => {
    component.errorMessage.set('Previous error');

    component.loadUsers();

    expect(component.errorMessage()).toBe('');
  });

  it('should handle loading errors', () => {
    staffService.getAllStaff.mockReturnValue(
      throwError(() => ({
        error: { message: 'Server unavailable' },
      })),
    );

    component.loadUsers();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Server unavailable');
  });

  it('should display default error when loading fails without a message', () => {
    staffService.getAllStaff.mockReturnValue(throwError(() => ({})));

    component.loadUsers();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Unable to load staff accounts.');
  });

  // Search

  it('should search users by first and last name', () => {
    component.users.set(mockUsers);

    component.searchChanged('john');

    expect(component.filteredUsers()).toHaveLength(1);
    expect(component.filteredUsers()[0].firstName).toBe('John');
  });

  it('should search users by email', () => {
    component.users.set(mockUsers);

    component.searchChanged('jane@example.com');

    expect(component.filteredUsers()).toHaveLength(1);
    expect(component.filteredUsers()[0].email).toBe('jane@example.com');
  });

  it('should search without case sensitivity', () => {
    component.users.set(mockUsers);

    component.searchChanged('JOHN');

    expect(component.filteredUsers()).toHaveLength(1);
  });

  it('should return all users when search is empty', () => {
    component.users.set(mockUsers);
    component.searchChanged('');

    expect(component.filteredUsers()).toHaveLength(3);
  });

  // Role filtering

  it('should filter users by ADMIN role', () => {
    component.users.set(mockUsers);

    component.roleChanged('ADMIN');

    expect(component.filteredUsers()).toHaveLength(1);
    expect(component.filteredUsers()[0].role).toBe('ADMIN');
  });

  it('should filter users by STAFF role', () => {
    component.users.set(mockUsers);

    component.roleChanged('STAFF');

    expect(component.filteredUsers()).toHaveLength(1);
  });

  it('should filter users by CUSTOMER role', () => {
    component.users.set(mockUsers);

    component.roleChanged('CUSTOMER');

    expect(component.filteredUsers()).toHaveLength(1);
  });

  it('should return all roles when ALL is selected', () => {
    component.users.set(mockUsers);

    component.roleChanged('ALL');

    expect(component.filteredUsers()).toHaveLength(3);
  });

  // Status filtering

  it('should filter active users', () => {
    component.users.set(mockUsers);

    component.statusChanged('ACTIVE');

    expect(component.filteredUsers()).toHaveLength(2);
    expect(component.filteredUsers().every((user) => user.enabled)).toBe(true);
  });

  it('should filter inactive users', () => {
    component.users.set(mockUsers);

    component.statusChanged('INACTIVE');

    expect(component.filteredUsers()).toHaveLength(1);
    expect(component.filteredUsers()[0].enabled).toBe(false);
  });

  it('should return all users when ALL status is selected', () => {
    component.users.set(mockUsers);

    component.statusChanged('ALL');

    expect(component.filteredUsers()).toHaveLength(3);
  });

  it('should combine search, role and status filters', () => {
    component.users.set(mockUsers);

    component.searchChanged('john');
    component.roleChanged('ADMIN');
    component.statusChanged('ACTIVE');

    expect(component.filteredUsers()).toHaveLength(1);
    expect(component.filteredUsers()[0].id).toBe('1');
  });

  // Inline editing

  it('should start editing a user', () => {
    component.editUser(mockUsers[0]);

    expect(component.editingUserId()).toBe('1');
    expect(component.editingRole).toBe('ADMIN');
  });

  it('should clear previous messages when editing a user', () => {
    component.errorMessage.set('Previous error');
    component.successMessage.set('Previous success');

    component.editUser(mockUsers[0]);

    expect(component.errorMessage()).toBe('');
    expect(component.successMessage()).toBe('');
  });

  it('should cancel editing', () => {
    component.editUser(mockUsers[0]);

    component.cancelEdit();

    expect(component.editingUserId()).toBe(null);
    expect(component.editingRole).toBe('');
  });

  // Role updates

  it('should not save role when another update is running', () => {
    component.updating.set(true);
    component.editingRole = 'STAFF';

    component.saveRole(mockUsers[0]);

    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should reject an empty role', () => {
    component.editingRole = '';

    component.saveRole(mockUsers[0]);

    expect(component.errorMessage()).toBe('Please select a role.');
    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should cancel editing when role has not changed', () => {
    component.editUser(mockUsers[0]);

    component.saveRole(mockUsers[0]);

    expect(component.editingUserId()).toBe(null);
    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should open confirmation dialog when changing role', () => {
    component.editingRole = 'STAFF';

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.saveRole(mockUsers[0]);

    expect(dialogMock.open).toHaveBeenCalledWith(
      ConfirmDialog,
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'Update role',
        }),
      }),
    );
  });

  it('should not update role when confirmation is cancelled', () => {
    component.editingRole = 'STAFF';

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.saveRole(mockUsers[0]);

    expect(staffService.updateRole).not.toHaveBeenCalled();
  });

  it('should update role successfully', () => {
    component.users.set(mockUsers);
    component.editingRole = 'STAFF';

    const updatedUser = {
      ...mockUsers[0],
      role: 'STAFF',
    } as StaffResponse;

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    staffService.updateRole.mockReturnValue(of(updatedUser));

    component.saveRole(mockUsers[0]);

    expect(staffService.updateRole).toHaveBeenCalledWith('1', 'STAFF');
    expect(component.users()[0]).toEqual(updatedUser);
    expect(component.updating()).toBe(false);
    expect(component.editingUserId()).toBe(null);
    expect(component.successMessage()).toBe('User role updated successfully.');
  });

  it('should handle role update errors', () => {
    component.editingRole = 'STAFF';

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    staffService.updateRole.mockReturnValue(
      throwError(() => ({
        error: { message: 'Role update failed' },
      })),
    );

    component.saveRole(mockUsers[0]);

    expect(component.updating()).toBe(false);
    expect(component.errorMessage()).toBe('Role update failed');
  });

  it('should display default error when role update fails', () => {
    component.editingRole = 'STAFF';

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    staffService.updateRole.mockReturnValue(throwError(() => ({})));

    component.saveRole(mockUsers[0]);

    expect(component.errorMessage()).toBe('Unable to update user role.');
  });

  // Account status updates

  it('should not toggle status while another update is running', () => {
    component.updating.set(true);

    component.toggleStatus(mockUsers[0]);

    expect(dialogMock.open).not.toHaveBeenCalled();
  });

  it('should open confirmation dialog when activating account', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.toggleStatus(mockUsers[1]);

    expect(dialogMock.open).toHaveBeenCalledWith(
      ConfirmDialog,
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'Update status',
        }),
      }),
    );
  });

  it('should not update status when confirmation is cancelled', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(false),
    });

    component.toggleStatus(mockUsers[0]);

    expect(staffService.updateStatus).not.toHaveBeenCalled();
  });

  it('should activate an inactive account successfully', () => {
    component.users.set(mockUsers);

    const updatedUser = {
      ...mockUsers[1],
      enabled: true,
    } as StaffResponse;

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    staffService.updateStatus.mockReturnValue(of(updatedUser));

    component.toggleStatus(mockUsers[1]);

    expect(staffService.updateStatus).toHaveBeenCalledWith('2', true);
    expect(component.users()[1]).toEqual(updatedUser);
    expect(component.updating()).toBe(false);
    expect(component.successMessage()).toBe('Account activated successfully.');
  });

  it('should deactivate an active account successfully', () => {
    component.users.set(mockUsers);

    const updatedUser = {
      ...mockUsers[0],
      enabled: false,
    } as StaffResponse;

    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    staffService.updateStatus.mockReturnValue(of(updatedUser));

    component.toggleStatus(mockUsers[0]);

    expect(staffService.updateStatus).toHaveBeenCalledWith('1', false);
    expect(component.users()[0]).toEqual(updatedUser);
    expect(component.updating()).toBe(false);
    expect(component.successMessage()).toBe('Account deactivated successfully.');
  });

  it('should handle status update errors', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    staffService.updateStatus.mockReturnValue(
      throwError(() => ({
        error: { message: 'Status update failed' },
      })),
    );

    component.toggleStatus(mockUsers[0]);

    expect(component.updating()).toBe(false);
    expect(component.errorMessage()).toBe('Status update failed');
  });

  it('should display default error when status update fails', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: () => of(true),
    });

    staffService.updateStatus.mockReturnValue(throwError(() => ({})));

    component.toggleStatus(mockUsers[0]);

    expect(component.errorMessage()).toBe('Unable to update account status.');
  });
});
