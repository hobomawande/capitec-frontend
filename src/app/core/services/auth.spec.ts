import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AuthService } from './auth';
import { environment } from '../../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiBase}/auth`;

  const mockLoginRequest: any = {
    email: 'john@test.com',
    password: 'Password123',
  };

  const mockAuthResponse: any = {
    accessToken: 'mock-jwt-token',
    tokenType: 'Bearer',
    expiresAt: '2026-12-10T10:00:00Z',
    id: '123',
    fullName: 'John Doe',
    email: 'john@test.com',
    role: 'ADMIN',
  };

  beforeEach(() => {
    sessionStorage.clear();

    TestBed.configureTestingModule({
      providers: [AuthService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  // 1. SERVICE CREATION
  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // 2. LOGIN SUCCESS
  it('should login successfully', () => {
    service.login(mockLoginRequest).subscribe((response) => {
      expect(response).toEqual(mockAuthResponse);
    });

    const req = httpMock.expectOne(`${apiUrl}/login`);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(mockLoginRequest);

    req.flush(mockAuthResponse);

    expect(sessionStorage.getItem('token')).toBe('mock-jwt-token');

    expect(sessionStorage.getItem('user')).toBe(JSON.stringify(mockAuthResponse));
  });

  // 3. INVALID LOGIN RESPONSE
  it('should throw an error when access token is missing', () => {
    let errorMessage = '';

    service.login(mockLoginRequest).subscribe({
      next: () => {
        throw new Error('Expected login to fail');
      },
      error: (error) => {
        errorMessage = error.message;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/login`);

    req.flush({
      accessToken: null,
    });

    expect(errorMessage).toBe('Invalid authentication response.');

    expect(sessionStorage.getItem('token')).toBeNull();
  });

  // 4. LOGIN HTTP ERROR
  it('should handle login HTTP errors', () => {
    let errorStatus = 0;

    service.login(mockLoginRequest).subscribe({
      next: () => {
        throw new Error('Expected login to fail');
      },
      error: (error) => {
        errorStatus = error.status;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/login`);

    req.flush(
      { message: 'Invalid credentials' },
      {
        status: 401,
        statusText: 'Unauthorized',
      },
    );

    expect(errorStatus).toBe(401);
    expect(sessionStorage.getItem('token')).toBeNull();
  });

  // 5. LOGOUT
  it('should remove token and user when logging out', () => {
    sessionStorage.setItem('token', 'mock-jwt-token');
    sessionStorage.setItem('user', JSON.stringify(mockAuthResponse));

    service.logout();

    expect(sessionStorage.getItem('token')).toBeNull();
    expect(sessionStorage.getItem('user')).toBeNull();
  });

  // 6. GET TOKEN
  it('should return the stored token', () => {
    sessionStorage.setItem('token', 'mock-jwt-token');

    expect(service.getToken()).toBe('mock-jwt-token');
  });

  // 7. TOKEN NOT FOUND
  it('should return null when token does not exist', () => {
    expect(service.getToken()).toBeNull();
  });

  // 8. GET CURRENT USER
  it('should return current user from session storage', () => {
    sessionStorage.setItem('user', JSON.stringify(mockAuthResponse));

    const user = service.getCurrentUser();

    expect(user).toEqual(mockAuthResponse);
    expect(user.email).toBe('john@test.com');
  });

  // 9. USER NOT FOUND
  it('should return null when user does not exist', () => {
    expect(service.getCurrentUser()).toBeNull();
  });

  // 10. INVALID USER JSON
  it('should clear session when stored user JSON is invalid', () => {
    sessionStorage.setItem('token', 'mock-jwt-token');
    sessionStorage.setItem('user', '{invalid-json');

    const user = service.getCurrentUser();

    expect(user).toBeNull();
    expect(sessionStorage.getItem('token')).toBeNull();
    expect(sessionStorage.getItem('user')).toBeNull();
  });

  // 11. AUTHENTICATED
  it('should return true when token exists', () => {
    sessionStorage.setItem('token', 'mock-jwt-token');

    expect(service.isAuthenticated()).toBe(true);
  });

  // 12. NOT AUTHENTICATED
  it('should return false when token does not exist', () => {
    expect(service.isAuthenticated()).toBe(false);
  });

  // 13. CHECK SINGLE ROLE
  it('should return true when user has the requested role', () => {
    sessionStorage.setItem('user', JSON.stringify(mockAuthResponse));

    expect(service.hasRole('ADMIN')).toBe(true);
  });

  // 14. ROLE CASE INSENSITIVE
  it('should compare roles without case sensitivity', () => {
    sessionStorage.setItem('user', JSON.stringify(mockAuthResponse));

    expect(service.hasRole('admin')).toBe(true);
    expect(service.hasRole('Admin')).toBe(true);
  });

  // 15. CHECK MULTIPLE ROLES
  it('should return true when user has one of the requested roles', () => {
    sessionStorage.setItem('user', JSON.stringify(mockAuthResponse));

    expect(service.hasRole(['STAFF', 'ADMIN'])).toBe(true);
  });

  // 16. ROLE DOES NOT MATCH
  it('should return false when role does not match', () => {
    sessionStorage.setItem('user', JSON.stringify(mockAuthResponse));

    expect(service.hasRole('CUSTOMER')).toBe(false);
  });

  // 17. USER HAS NO ROLE
  it('should return false when user has no role', () => {
    sessionStorage.setItem(
      'user',
      JSON.stringify({
        email: 'john@test.com',
      }),
    );

    expect(service.hasRole('ADMIN')).toBe(false);
  });

  // 18. NO CURRENT USER
  it('should return false when no user is stored', () => {
    expect(service.hasRole('ADMIN')).toBe(false);
  });
});
