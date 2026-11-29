import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { LoginComponent } from './login';
import { AuthService } from '../../../core/services/auth';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;

  let authMock: {
    login: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  let routerMock: {
    navigate: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authMock = {
      login: vi.fn(),
      logout: vi.fn(),
    };

    routerMock = {
      navigate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        FormBuilder,
        { provide: AuthService, useValue: authMock },
        { provide: Router, useValue: routerMock },
      ],
    })
      .overrideComponent(LoginComponent, {
        set: {
          template: '',
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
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
    expect(component.hidePassword).toBe(true);
  });

  it('should initialize the login form', () => {
    expect(component.loginForm).toBeTruthy();
    expect(component.loginForm.controls.email).toBeTruthy();
    expect(component.loginForm.controls.password).toBeTruthy();
  });

  // Form validation

  it('should require an email', () => {
    component.loginForm.controls.email.setValue('');

    expect(component.loginForm.controls.email.hasError('required')).toBe(true);
  });

  it('should validate email format', () => {
    component.loginForm.controls.email.setValue('invalid-email');

    expect(component.loginForm.controls.email.hasError('email')).toBe(true);
  });

  it('should accept a valid email', () => {
    component.loginForm.controls.email.setValue('john@example.com');

    expect(component.loginForm.controls.email.valid).toBe(true);
  });

  it('should require a password', () => {
    component.loginForm.controls.password.setValue('');

    expect(component.loginForm.controls.password.hasError('required')).toBe(true);
  });

  // Submit validation

  it('should not submit an invalid form', () => {
    component.submit();

    expect(authMock.login).not.toHaveBeenCalled();
    expect(component.loginForm.touched).toBe(true);
  });

  it('should not submit when email is invalid', () => {
    component.loginForm.setValue({
      email: 'invalid-email',
      password: 'password123',
    });

    component.submit();

    expect(authMock.login).not.toHaveBeenCalled();
  });

  // Successful login

  it('should login successfully as ADMIN', () => {
    authMock.login.mockReturnValue(of({ role: 'ADMIN' }));

    component.loginForm.setValue({
      email: 'admin@example.com',
      password: 'password123',
    });

    component.submit();

    expect(authMock.login).toHaveBeenCalledWith({
      email: 'admin@example.com',
      password: 'password123',
    });

    expect(routerMock.navigate).toHaveBeenCalledWith(['/admin/dashboard']);

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('');
  });

  it('should login successfully as STAFF', () => {
    authMock.login.mockReturnValue(of({ role: 'STAFF' }));

    component.loginForm.setValue({
      email: 'staff@example.com',
      password: 'password123',
    });

    component.submit();

    expect(routerMock.navigate).toHaveBeenCalledWith(['/admin/dashboard']);
  });

  it('should login successfully as CUSTOMER', () => {
    authMock.login.mockReturnValue(of({ role: 'CUSTOMER' }));

    component.loginForm.setValue({
      email: 'customer@example.com',
      password: 'password123',
    });

    component.submit();

    expect(routerMock.navigate).toHaveBeenCalledWith(['/customer/dashboard']);
  });

  it('should handle lowercase roles', () => {
    authMock.login.mockReturnValue(of({ role: 'admin' }));

    component.loginForm.setValue({
      email: 'admin@example.com',
      password: 'password123',
    });

    component.submit();

    expect(routerMock.navigate).toHaveBeenCalledWith(['/admin/dashboard']);
  });

  it('should handle an invalid login response', () => {
    authMock.login.mockReturnValue(of(null));

    component.loginForm.setValue({
      email: 'john@example.com',
      password: 'password123',
    });

    component.submit();

    expect(component.loading()).toBe(false);

    expect(component.errorMessage()).toBe('Invalid login response. Please contact support.');

    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should handle a response without a role', () => {
    authMock.login.mockReturnValue(of({}));

    component.loginForm.setValue({
      email: 'john@example.com',
      password: 'password123',
    });

    component.submit();

    expect(component.errorMessage()).toBe('Invalid login response. Please contact support.');
  });

  it('should logout when the role is unauthorized', () => {
    authMock.login.mockReturnValue(of({ role: 'UNKNOWN' }));

    component.loginForm.setValue({
      email: 'john@example.com',
      password: 'password123',
    });

    component.submit();

    expect(authMock.logout).toHaveBeenCalled();

    expect(component.errorMessage()).toBe(
      'Your account does not have an authorised role. Please contact support.',
    );

    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  // Login errors

  it('should handle connection errors', () => {
    authMock.login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));

    component.loginForm.setValue({
      email: 'john@example.com',
      password: 'password123',
    });

    component.submit();

    expect(component.loading()).toBe(false);

    expect(component.errorMessage()).toBe('Unable to connect to the server. Please try again.');
  });

  it('should handle unauthorized login errors', () => {
    authMock.login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));

    component.loginForm.setValue({
      email: 'john@example.com',
      password: 'wrongpassword',
    });

    component.submit();

    expect(component.errorMessage()).toBe('Incorrect email or password.');

    expect(component.loading()).toBe(false);
  });

  it('should handle server errors with a message', () => {
    authMock.login.mockReturnValue(
      throwError(() => ({
        status: 500,
        error: {
          message: 'Internal server error',
        },
      })),
    );

    component.loginForm.setValue({
      email: 'john@example.com',
      password: 'password123',
    });

    component.submit();

    expect(component.errorMessage()).toBe('Internal server error');

    expect(component.loading()).toBe(false);
  });

  it('should display a default message when server error has no message', () => {
    authMock.login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));

    component.loginForm.setValue({
      email: 'john@example.com',
      password: 'password123',
    });

    component.submit();

    expect(component.errorMessage()).toBe('Login failed. Please try again.');
  });

  // Loading state

  it('should set loading to true while login is pending', () => {
    authMock.login.mockReturnValue(
      new (class extends Object {
        subscribe = () => {};
      })() as any,
    );

    component.loginForm.setValue({
      email: 'john@example.com',
      password: 'password123',
    });

    component.submit();

    expect(component.loading()).toBe(true);
  });
});
