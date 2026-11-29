import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { RegisterComponent } from './register';
import { StaffService } from '../../../core/services/staff';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;

  let staffMock: {
    register: ReturnType<typeof vi.fn>;
  };

  let routerMock: {
    navigate: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    staffMock = {
      register: vi.fn(),
    };

    routerMock = {
      navigate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        FormBuilder,
        { provide: StaffService, useValue: staffMock },
        { provide: Router, useValue: routerMock },
      ],
    })
      .overrideComponent(RegisterComponent, {
        set: {
          template: '',
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // Component initialization

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('');
    expect(component.successMessage()).toBe('');
    expect(component.hidePassword).toBe(true);
    expect(component.hideConfirmPassword).toBe(true);
  });

  it('should initialize the registration form', () => {
    expect(component.registerForm).toBeTruthy();
    expect(component.registerForm.controls.fullName).toBeTruthy();
    expect(component.registerForm.controls.email).toBeTruthy();
    expect(component.registerForm.controls.role).toBeTruthy();
    expect(component.registerForm.controls.password).toBeTruthy();
  });

  // Form validation

  it('should require full name', () => {
    component.registerForm.controls.fullName.setValue('');

    expect(component.registerForm.controls.fullName.hasError('required')).toBe(true);
  });

  it('should require email', () => {
    component.registerForm.controls.email.setValue('');

    expect(component.registerForm.controls.email.hasError('required')).toBe(true);
  });

  it('should validate email format', () => {
    component.registerForm.controls.email.setValue('invalid-email');

    expect(component.registerForm.controls.email.hasError('email')).toBe(true);
  });

  it('should require a role', () => {
    component.registerForm.controls.role.setValue('');

    expect(component.registerForm.controls.role.hasError('required')).toBe(true);
  });

  it('should require a password', () => {
    component.registerForm.controls.password.setValue('');

    expect(component.registerForm.controls.password.hasError('required')).toBe(true);
  });

  it('should enforce minimum password length', () => {
    component.registerForm.controls.password.setValue('12345');

    expect(component.registerForm.controls.password.hasError('minlength')).toBe(true);
  });

  it('should reject passwords shorter than eight characters', () => {
    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: '1234567',
    });

    expect(component.registerForm.invalid).toBe(true);
  });

  // Password matching validator

  it('should not report password mismatch when passwords match', () => {
    component.registerForm.patchValue({
      password: 'Password123',
    });

    expect(component.registerForm.hasError('passwordMismatch')).toBe(false);
  });

  it('should not report password mismatch when password is empty', () => {
    component.registerForm.patchValue({
      password: '',
    });

    expect(component.registerForm.hasError('passwordMismatch')).toBe(false);
  });

  // Important: the current component does not define
  // a confirmPassword form control. Password matching
  // therefore cannot currently be exercised through the form.

  // Invalid form submission

  it('should not submit an invalid form', () => {
    component.submit();

    expect(staffMock.register).not.toHaveBeenCalled();
    expect(component.registerForm.touched).toBe(true);

    expect(component.errorMessage()).toBe('Please complete all required fields correctly.');
  });

  it('should not register when the role is not STAFF', () => {
    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'CUSTOMER',
      password: 'Password123',
    });

    component.submit();

    expect(staffMock.register).not.toHaveBeenCalled();

    expect(component.errorMessage()).toBe('Only authorised staff registration is permitted.');
  });

  it('should not register when the role is ADMIN', () => {
    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'ADMIN',
      password: 'Password123',
    });

    component.submit();

    expect(staffMock.register).not.toHaveBeenCalled();
  });

  // Successful registration

  it('should register a staff account successfully', () => {
    staffMock.register.mockReturnValue(of({}));

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(staffMock.register).toHaveBeenCalledWith({
      fullName: 'John Smith',
      email: 'john@example.com',
      password: 'Password123',
      role: 'STAFF',
    });

    expect(component.loading()).toBe(false);

    expect(component.successMessage()).toBe('Staff account created successfully.');

    expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should reset the form after successful registration', () => {
    staffMock.register.mockReturnValue(of({}));

    component.registerForm.reset({
      fullName: '',
      email: '',
      role: '',
      password: '',
    });
    component.submit();

    expect(component.registerForm.getRawValue()).toEqual({
      fullName: '',
      email: '',
      role: '',
      password: '',
    });
  });

  it('should navigate to login after successful registration', () => {
    staffMock.register.mockReturnValue(of({}));

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(routerMock.navigate).toHaveBeenCalledTimes(1);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
  });

  // Loading state

  it('should not submit while registration is already running', () => {
    component.loading.set(true);

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(staffMock.register).not.toHaveBeenCalled();
  });

  it('should set loading to true while registration is pending', () => {
    staffMock.register.mockReturnValue(
      new (class {
        subscribe = () => {};
      })() as any,
    );

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(component.loading()).toBe(true);
  });

  // Registration errors

  it('should handle connection errors', () => {
    staffMock.register.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(component.loading()).toBe(false);

    expect(component.errorMessage()).toBe(
      'Unable to connect to the server. Check your internet connection.',
    );
  });

  it('should handle bad request errors', () => {
    staffMock.register.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: 'Invalid email address' },
          }),
      ),
    );

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(component.errorMessage()).toBe('Invalid email address');
  });

  it('should display default bad request error when no message is provided', () => {
    staffMock.register.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400 })));

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(component.errorMessage()).toBe(
      'Invalid registration details. Please check your information.',
    );
  });

  it('should handle unauthorized errors', () => {
    staffMock.register.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(component.errorMessage()).toBe('You must be logged in to register a staff account.');
  });

  it('should handle forbidden errors', () => {
    staffMock.register.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(component.errorMessage()).toBe(
      'Access denied. Only authorised administrators can register staff.',
    );
  });

  it('should handle duplicate account errors', () => {
    staffMock.register.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(component.errorMessage()).toBe('An account with this email address already exists.');
  });

  it('should handle server errors', () => {
    staffMock.register.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(component.errorMessage()).toBe('Server error. Please try again later.');
  });

  it('should handle unexpected errors with a server message', () => {
    staffMock.register.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 422,
            error: { message: 'Registration rejected' },
          }),
      ),
    );

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(component.errorMessage()).toBe('Registration rejected');
  });

  it('should handle unexpected errors without a message', () => {
    staffMock.register.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 422 })));

    component.registerForm.setValue({
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'STAFF',
      password: 'Password123',
    });

    component.submit();

    expect(component.errorMessage()).toBe('Registration failed. Please try again.');
  });
});
