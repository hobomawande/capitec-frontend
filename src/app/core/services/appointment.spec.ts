import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AppointmentService } from './appointment';
import { environment } from '../../../environments/environment';

describe('AppointmentService', () => {
  let service: AppointmentService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiBase}/appointments`;

  const appointmentId = '123';
  const customerId = '456';

  const appointment: any = {
    id: appointmentId,
    customerId,
    customerName: 'John Doe',
    branchId: 'branch-123',
    branchName: 'Johannesburg',
    appointmentDate: '2026-12-10',
    startTime: '10:00',
    serviceName: 'Account Opening',
    status: 'PENDING',
    appointmentReference: 'APT-12345678',
    province: 'Gauteng',
  };

  const createRequest: any = {
    customerId,
    branchId: 'branch-123',
    appointmentDate: '2026-12-10',
    startTime: '10:00',
    serviceName: 'Account Opening',
    province: 'Gauteng',
  };

  const updateRequest: any = {
    appointmentDate: '2026-12-15',
    startTime: '11:00',
    serviceName: 'Account Update',
    userId: customerId,
  };

  const actionRequest: any = {
    appointmentId,
    userId: customerId,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AppointmentService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AppointmentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should get my appointments', () => {
    service.getMyAppointments(customerId).subscribe((result) => {
      expect(result).toEqual([appointment]);
    });

    const req = httpMock.expectOne(`${apiUrl}/my-appointments/${customerId}`);

    expect(req.request.method).toBe('GET');

    req.flush([appointment]);
  });

  it('should get all appointments', () => {
    service.getAllAppointments().subscribe((result) => {
      expect(result).toEqual([appointment]);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush([appointment]);
  });

  it('should get appointment by ID', () => {
    service.getAppointmentById(appointmentId).subscribe((result) => {
      expect(result).toEqual(appointment);
    });

    const req = httpMock.expectOne(`${apiUrl}/${appointmentId}`);

    expect(req.request.method).toBe('GET');

    req.flush(appointment);
  });

  it('should create appointment', () => {
    service.createAppointment(createRequest).subscribe((result) => {
      expect(result).toEqual(appointment);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(createRequest);

    req.flush(appointment);
  });

  it('should update appointment', () => {
    service.updateAppointment(appointmentId, updateRequest).subscribe((result) => {
      expect(result).toEqual(appointment);
    });

    const req = httpMock.expectOne(`${apiUrl}/${appointmentId}`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(updateRequest);

    req.flush(appointment);
  });

  it('should cancel appointment', () => {
    service.cancelAppointment(actionRequest).subscribe((result) => {
      expect(result).toEqual(appointment);
    });

    const req = httpMock.expectOne(`${apiUrl}/cancel`);

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(actionRequest);

    req.flush(appointment);
  });

  it('should delete appointment', () => {
    service.deleteAppointment(actionRequest).subscribe((result) => {
      expect(result).toEqual(appointment);
    });

    const req = httpMock.expectOne(`${apiUrl}/delete`);

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(actionRequest);

    req.flush(appointment);
  });

  it('should confirm appointment', () => {
    service.confirmAppointment(actionRequest).subscribe((result) => {
      expect(result).toEqual(appointment);
    });

    const req = httpMock.expectOne(`${apiUrl}/confirm`);

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(actionRequest);

    req.flush(appointment);
  });

  it('should complete appointment', () => {
    service.completeAppointment(actionRequest).subscribe((result) => {
      expect(result).toEqual(appointment);
    });

    const req = httpMock.expectOne(`${apiUrl}/complete`);

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(actionRequest);

    req.flush(appointment);
  });

  it('should mark appointment as no-show', () => {
    service.noshowAppointment(actionRequest).subscribe((result) => {
      expect(result).toEqual(appointment);
    });

    const req = httpMock.expectOne(`${apiUrl}/noshow`);

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(actionRequest);

    req.flush(appointment);
  });

  it('should handle HTTP errors', () => {
    let errorResponse: any;

    service.getAllAppointments().subscribe({
      next: () => {
      throw new Error('Expected an error but the request succeeded');
    },
      error: (error) => {
        errorResponse = error;
      },
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush(
      { message: 'Server error' },
      {
        status: 500,
        statusText: 'Internal Server Error',
      },
    );

    expect(errorResponse.status).toBe(500);
  });
});
