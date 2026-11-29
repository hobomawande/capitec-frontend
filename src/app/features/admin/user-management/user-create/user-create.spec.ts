import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { UserCreate } from './user-create';
import { AuthService } from '../../../../core/services/auth';
import { StaffService } from '../../../../core/services/staff';

describe('UserCreate', () => {
  let component: UserCreate;
  let fixture: ComponentFixture<UserCreate>;

  let staffService: {
    register: ReturnType<typeof vi.fn>;
  };

  let authService: {
    [key: string]: ReturnType<typeof vi.fn>;
  };

  let router: {
    navigate: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    staffService = {
      register: vi.fn(),
    };

    authService = {};

    router = {
      navigate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [UserCreate],
      providers: [
        FormBuilder,
        { provide: StaffService, useValue: staffService },
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
      ],
    })
      .overrideComponent(UserCreate, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(UserCreate);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  // Component initialization

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the registration form', () => {
    expect(component.userForm).toBeTruthy();
    expect(component.userForm.get('fullName')).toBeTruthy();
    expect(component.userForm.get('email')).toBeTruthy();
    expect(component.userForm.get('password')).toBeTruthy();
    expect(component.userForm.get('role')).toBeTruthy();
  });

  it('should have CUSTOMER as the default role', () => {
    expect(component.userForm.get('role')?.value).toBe('CUSTOMER');
  });

  it('should contain the available roles', () => {
    expect(component.roles).toEqual(['ADMIN', 'STAFF', 'CUSTOMER']);
  });

  // Form validation

  it('should reject an empty form', () => {
    expect(component.userForm.invalid).toBe(true);
  });

  it('should require a full name', () => {
    component.userForm.controls.fullName.setValue('');
    expect(component.userForm.controls.fullName.hasError('required')).toBe(true);
  });

  it('should require an email', () => {
    component.userForm.controls.email.setValue('');
    expect(component.userForm.controls.email.hasError('required')).toBe(true);
  });

  it('should reject an invalid email', () => {
    component.userForm.controls.email.setValue('invalid-email');
    expect(component.userForm.controls.email.hasError('email')).toBe(true);
  });

  it('should require a password', () => {
    component.userForm.controls.password.setValue('');
    expect(component.userForm.controls.password.hasError('required')).toBe(true);
  });

  it('should reject passwords shorter than eight characters', () => {
    component.userForm.controls.password.setValue('1234567');
    expect(component.userForm.controls.password.hasError('minlength')).toBe(true);
  });

  it('should accept a valid registration form', () => {
    component.userForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      password: 'Password123',
      role: 'STAFF',
    });

    expect(component.userForm.valid).toBe(true);
  });

  // Submission validation

  it('should not register when the form is invalid', () => {
    component.submit();

    expect(staffService.register).not.toHaveBeenCalled();
    expect(component.loading()).toBe(false);
  });

  it('should mark all controls as touched when submitting an invalid form', () => {
    component.submit();

    expect(component.userForm.controls.fullName.touched).toBe(true);
    expect(component.userForm.controls.email.touched).toBe(true);
    expect(component.userForm.controls.password.touched).toBe(true);
    expect(component.userForm.controls.role.touched).toBe(true);
  });

  it('should not submit when already loading', () => {
    component.userForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      password: 'Password123',
      role: 'STAFF',
    });

    component.loading.set(true);

    component.submit();

    expect(staffService.register).not.toHaveBeenCalled();
  });

  // Successful registration

  it('should register a user successfully', () => {
    component.userForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      password: 'Password123',
      role: 'STAFF',
    });

    staffService.register.mockReturnValue(of({}));

    component.submit();

    expect(staffService.register).toHaveBeenCalledWith({
      fullName: 'John Smith',
      email: 'john@example.com',
      password: 'Password123',
      role: 'STAFF',
    });

    expect(component.loading()).toBe(false);
    expect(component.successMessage()).toBe('User registered successfully.');
    expect(component.errorMessage()).toBe('');
  });
  it('should navigate to users page after successful registration', () => {
    vi.useFakeTimers();

    component.userForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      password: 'Password123',
      role: 'ADMIN',
    });

    staffService.register.mockReturnValue(of({}));

    component.submit();

    expect(router.navigate).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);

    expect(router.navigate).toHaveBeenCalledWith(['/admin/users']);

    vi.useRealTimers();
  });

  it('should handle registration errors', () => {
    component.userForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      password: 'Password123',
      role: 'STAFF',
    });

    staffService.register.mockReturnValue(
      throwError(() => ({
        error: { message: 'Email already exists' },
      })),
    );

    component.submit();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Email already exists');
    expect(component.successMessage()).toBe('');
  });

  it('should display a default error when registration fails without a message', () => {
    component.userForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      password: 'Password123',
      role: 'CUSTOMER',
    });

    staffService.register.mockReturnValue(throwError(() => ({})));

    component.submit();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Unable to register user.');
  });

  it('should clear previous messages before submitting', () => {
    component.userForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      password: 'Password123',
      role: 'STAFF',
    });

    component.errorMessage.set('Previous error');
    component.successMessage.set('Previous success');

    staffService.register.mockReturnValue(of({}));

    component.submit();

    expect(component.errorMessage()).toBe('');
    expect(component.successMessage()).toBe('User registered successfully.');
  });
});
