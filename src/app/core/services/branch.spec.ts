import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { BranchService } from './branch';
import { environment } from '../../../environments/environment';

describe('BranchService', () => {
  let service: BranchService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiBase}/branches`;

  const mockBranch: any = {
    id: '123',
    branchName: 'Johannesburg Central',
    branchCode: 'JHB001',
    address: '123 Main Street',
    city: 'Johannesburg',
    province: 'Gauteng',
    postalCode: '2000',
    active: true,
  };

  const mockCreateBranchRequest: any = {
    branchName: 'Johannesburg Central',
    branchCode: 'JHB001',
    address: '123 Main Street',
    city: 'Johannesburg',
    province: 'Gauteng',
    postalCode: '2000',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [BranchService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(BranchService);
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
  // 2. GET ALL BRANCHES
  // =========================================

  it('should retrieve all branches', () => {
    const mockBranches = [mockBranch];

    service.getBranches().subscribe((branches) => {
      expect(branches).toEqual(mockBranches);
      expect(branches.length).toBe(1);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush(mockBranches);
  });

  // =========================================
  // 3. GET ACTIVE BRANCHES
  // =========================================

  it('should retrieve active branches', () => {
    const mockBranches = [mockBranch];

    service.getActiveBranches().subscribe((branches) => {
      expect(branches).toEqual(mockBranches);
    });

    const req = httpMock.expectOne(`${apiUrl}/active`);

    expect(req.request.method).toBe('GET');

    req.flush(mockBranches);
  });

  // =========================================
  // 4. GET BRANCH BY ID
  // =========================================

  it('should retrieve a branch by ID', () => {
    const branchId = '123';

    service.getBranch(branchId).subscribe((branch) => {
      expect(branch).toEqual(mockBranch);
      expect(branch.id).toBe(branchId);
    });

    const req = httpMock.expectOne(`${apiUrl}/${branchId}`);

    expect(req.request.method).toBe('GET');

    req.flush(mockBranch);
  });

  // =========================================
  // 5. CREATE BRANCH
  // =========================================

  it('should create a new branch', () => {
    service.createBranch(mockCreateBranchRequest).subscribe((branch) => {
      expect(branch).toEqual(mockBranch);
      expect(branch.branchName).toBe('Johannesburg Central');
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');

    expect(req.request.body).toEqual(mockCreateBranchRequest);

    req.flush(mockBranch);
  });

  // =========================================
  // 6. UPDATE BRANCH
  // =========================================

  it('should update an existing branch', () => {
    const branchId = '123';

    const updateRequest = {
      branchName: 'Pretoria Central',
      city: 'Pretoria',
    };

    service.updateBranch(branchId, updateRequest).subscribe((branch) => {
      expect(branch).toEqual({
        ...mockBranch,
        ...updateRequest,
      });
    });

    const req = httpMock.expectOne(`${apiUrl}/${branchId}`);

    expect(req.request.method).toBe('PUT');

    expect(req.request.body).toEqual(updateRequest);

    req.flush({
      ...mockBranch,
      ...updateRequest,
    });
  });

  // =========================================
  // 7. ACTIVATE BRANCH
  // =========================================

  it('should activate a branch', () => {
    const branchId = '123';

    service.activateBranch(branchId).subscribe((branch) => {
      expect(branch.active).toBe(true);
    });

    const req = httpMock.expectOne(`${apiUrl}/${branchId}/activate`);

    expect(req.request.method).toBe('PATCH');

    expect(req.request.body).toEqual({});

    req.flush({
      ...mockBranch,
      active: true,
    });
  });

  // =========================================
  // 8. DEACTIVATE BRANCH
  // =========================================

  it('should deactivate a branch', () => {
    const branchId = '123';

    service.deactivateBranch(branchId).subscribe((branch) => {
      expect(branch.active).toBe(false);
    });

    const req = httpMock.expectOne(`${apiUrl}/${branchId}/deactivate`);

    expect(req.request.method).toBe('PATCH');

    expect(req.request.body).toEqual({});

    req.flush({
      ...mockBranch,
      active: false,
    });
  });

  // =========================================
  // 9. DELETE BRANCH
  // =========================================

  it('should delete a branch', () => {
    const branchId = '123';

    let completed = false;

    service.deleteBranch(branchId).subscribe(() => {
      completed = true;
    });

    const req = httpMock.expectOne(`${apiUrl}/${branchId}`);

    expect(req.request.method).toBe('DELETE');

    req.flush(null);

    expect(completed).toBe(true);
  });

  // =========================================
  // 10. HANDLE HTTP ERROR
  // =========================================

  it('should handle HTTP errors when retrieving branches', () => {
    let errorStatus = 0;

    service.getBranches().subscribe({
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
  // 11. HANDLE NOT FOUND
  // =========================================

  it('should handle branch not found errors', () => {
    let errorStatus = 0;

    service.getBranch('invalid-id').subscribe({
      next: () => {
        throw new Error('Expected request to fail');
      },
      error: (error) => {
        errorStatus = error.status;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/invalid-id`);

    req.flush(
      { message: 'Branch not found' },
      {
        status: 404,
        statusText: 'Not Found',
      },
    );

    expect(errorStatus).toBe(404);
  });
});
