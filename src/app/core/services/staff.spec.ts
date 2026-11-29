import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { StaffService } from './staff';
import { environment } from '../../../environments/environment';

describe('StaffService', () => {
  let service: StaffService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiBase}/Staff`;

  const mockStaff: any = {
    id: '123',
    fullName: 'John Doe',
    email: 'john@test.com',
    role: 'STAFF',
    enabled: true,
  };

  const mockRegisterRequest: any = {
    fullName: 'John Doe',
    email: 'john@test.com',
    password: 'Password123',
    role: 'STAFF',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [StaffService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(StaffService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // =========================================
  // 1. SERVICE CREATION
  // =========================================

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // =========================================
  // 2. GET ALL STAFF
  // =========================================

  it('should retrieve all staff members', () => {
    const mockStaffList = [mockStaff];

    service.getAllStaff().subscribe((staff) => {
      expect(staff).toEqual(mockStaffList);
      expect(staff.length).toBe(1);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush(mockStaffList);
  });

  // =========================================
  // 3. GET STAFF BY ID
  // =========================================

  it('should retrieve a staff member by ID', () => {
    const staffId = '123';

    service.getStaffById(staffId).subscribe((staff) => {
      expect(staff).toEqual(mockStaff);
      expect(staff.id).toBe(staffId);
    });

    const req = httpMock.expectOne(`${apiUrl}/${staffId}`);

    expect(req.request.method).toBe('GET');

    req.flush(mockStaff);
  });

  // =========================================
  // 4. UPDATE STAFF ROLE
  // =========================================

  it('should update a staff member role', () => {
    const staffId = '123';
    const newRole = 'ADMIN';

    service.updateRole(staffId, newRole).subscribe((staff) => {
      expect(staff.role).toBe('ADMIN');
    });

    const req = httpMock.expectOne((request) => request.url === `${apiUrl}/role/${staffId}`);

    expect(req.request.method).toBe('PATCH');

    expect(req.request.params.get('role')).toBe('ADMIN');

    expect(req.request.body).toEqual({});

    req.flush({
      ...mockStaff,
      role: 'ADMIN',
    });
  });

  // =========================================
  // 5. UPDATE STAFF STATUS
  // =========================================

  it('should update staff status to disabled', () => {
    const staffId = '123';

    service.updateStatus(staffId, false).subscribe((staff) => {
      expect(staff.enabled).toBe(false);
    });

    const req = httpMock.expectOne((request) => request.url === `${apiUrl}/status/${staffId}`);

    expect(req.request.method).toBe('PATCH');

    expect(req.request.params.get('enabled')).toBe('false');

    expect(req.request.body).toEqual({});

    req.flush({
      ...mockStaff,
      enabled: false,
    });
  });

  // =========================================
  // 6. UPDATE STAFF STATUS TO ENABLED
  // =========================================

  it('should enable a staff member', () => {
    const staffId = '123';

    service.updateStatus(staffId, true).subscribe((staff) => {
      expect(staff.enabled).toBe(true);
    });

    const req = httpMock.expectOne((request) => request.url === `${apiUrl}/status/${staffId}`);

    expect(req.request.method).toBe('PATCH');

    expect(req.request.params.get('enabled')).toBe('true');

    req.flush({
      ...mockStaff,
      enabled: true,
    });
  });

  // =========================================
  // 7. REGISTER STAFF
  // =========================================

  it('should register a new staff member', () => {
    service.register(mockRegisterRequest).subscribe((response) => {
      expect(response).toEqual(mockStaff);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');

    expect(req.request.body).toEqual(mockRegisterRequest);

    req.flush(mockStaff);
  });

  // =========================================
  // 8. HANDLE HTTP SERVER ERROR
  // =========================================

  it('should handle HTTP 500 errors', () => {
    let errorStatus = 0;

    service.getAllStaff().subscribe({
      next: () => {
        throw new Error('Expected request to fail');
      },
      error: (error) => {
        errorStatus = error.status;
      },
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush(
      { message: 'Internal server error' },
      {
        status: 500,
        statusText: 'Internal Server Error',
      },
    );

    expect(errorStatus).toBe(500);
  });

  // =========================================
  // 9. HANDLE STAFF NOT FOUND
  // =========================================

  it('should handle staff member not found', () => {
    let errorStatus = 0;

    service.getStaffById('invalid-id').subscribe({
      next: () => {
        throw new Error('Expected request to fail');
      },
      error: (error) => {
        errorStatus = error.status;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/invalid-id`);

    req.flush(
      { message: 'Staff member not found' },
      {
        status: 404,
        statusText: 'Not Found',
      },
    );

    expect(errorStatus).toBe(404);
  });
});
