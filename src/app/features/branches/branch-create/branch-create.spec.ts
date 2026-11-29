import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { BranchCreateComponent } from './branch-create';
import { BranchService } from '../../../core/services/branch';

describe('BranchCreateComponent', () => {
  let component: BranchCreateComponent;
  let fixture: ComponentFixture<BranchCreateComponent>;

  let branchServiceMock: {
    createBranch: ReturnType<typeof vi.fn>;
  };

  let routerMock: {
    navigate: ReturnType<typeof vi.fn>;
  };

  const validBranch = {
    branchName: 'Sandton Branch',
    branchCode: 'SND001',
    address: '123 Main Road',
    city: 'Sandton',
    province: 'Gauteng',
    postalCode: '2196',
  };

  beforeEach(async () => {
    branchServiceMock = {
      createBranch: vi.fn(),
    };

    routerMock = {
      navigate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [BranchCreateComponent],
      providers: [
        FormBuilder,
        { provide: BranchService, useValue: branchServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    })
      .overrideComponent(BranchCreateComponent, {
        set: {
          template: '',
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(BranchCreateComponent);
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
  });

  it('should initialize the branch form', () => {
    expect(component.branchForm).toBeTruthy();

    expect(component.branchForm.controls.branchName).toBeTruthy();
    expect(component.branchForm.controls.branchCode).toBeTruthy();
    expect(component.branchForm.controls.address).toBeTruthy();
    expect(component.branchForm.controls.city).toBeTruthy();
    expect(component.branchForm.controls.province).toBeTruthy();
    expect(component.branchForm.controls.postalCode).toBeTruthy();
  });

  it('should contain all nine South African provinces', () => {
    expect(component.provinces).toHaveLength(9);

    expect(component.provinces).toContain('Gauteng');
    expect(component.provinces).toContain('Western Cape');
    expect(component.provinces).toContain('Eastern Cape');
    expect(component.provinces).toContain('KwaZulu-Natal');
    expect(component.provinces).toContain('Free State');
    expect(component.provinces).toContain('Limpopo');
    expect(component.provinces).toContain('Mpumalanga');
    expect(component.provinces).toContain('North West');
    expect(component.provinces).toContain('Northern Cape');
  });

  // Form validation

  it('should require branch name', () => {
    component.branchForm.controls.branchName.setValue('');

    expect(component.branchForm.controls.branchName.hasError('required')).toBe(true);
  });

  it('should require branch code', () => {
    component.branchForm.controls.branchCode.setValue('');

    expect(component.branchForm.controls.branchCode.hasError('required')).toBe(true);
  });

  it('should require address', () => {
    component.branchForm.controls.address.setValue('');

    expect(component.branchForm.controls.address.hasError('required')).toBe(true);
  });

  it('should require city', () => {
    component.branchForm.controls.city.setValue('');

    expect(component.branchForm.controls.city.hasError('required')).toBe(true);
  });

  it('should require province', () => {
    component.branchForm.controls.province.setValue('');

    expect(component.branchForm.controls.province.hasError('required')).toBe(true);
  });

  it('should require postal code', () => {
    component.branchForm.controls.postalCode.setValue('');

    expect(component.branchForm.controls.postalCode.hasError('required')).toBe(true);
  });

  it('should accept valid branch details', () => {
    component.branchForm.setValue(validBranch);

    expect(component.branchForm.valid).toBe(true);
  });

  // Invalid submission

  it('should not create a branch when the form is invalid', () => {
    component.submit();

    expect(branchServiceMock.createBranch).not.toHaveBeenCalled();
    expect(component.branchForm.touched).toBe(true);
    expect(component.loading()).toBe(false);
  });

  it('should mark all fields as touched when submitting an invalid form', () => {
    component.submit();

    Object.values(component.branchForm.controls).forEach((control) => {
      expect(control.touched).toBe(true);
    });
  });

  // Successful branch creation

  it('should create a branch successfully', () => {
    branchServiceMock.createBranch.mockReturnValue(of({}));

    component.branchForm.setValue(validBranch);

    component.submit();

    expect(branchServiceMock.createBranch).toHaveBeenCalledWith(validBranch);
    expect(component.loading()).toBe(false);

    expect(routerMock.navigate).toHaveBeenCalledWith(['/admin/branches']);
  });

  it('should navigate to branches after successful creation', () => {
    branchServiceMock.createBranch.mockReturnValue(of({}));

    component.branchForm.setValue(validBranch);

    component.submit();

    expect(routerMock.navigate).toHaveBeenCalledTimes(1);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/admin/branches']);
  });

  it('should pass all branch form values to the service', () => {
    branchServiceMock.createBranch.mockReturnValue(of({}));

    component.branchForm.setValue(validBranch);

    component.submit();

    expect(branchServiceMock.createBranch).toHaveBeenCalledWith({
      branchName: 'Sandton Branch',
      branchCode: 'SND001',
      address: '123 Main Road',
      city: 'Sandton',
      province: 'Gauteng',
      postalCode: '2196',
    });
  });

  // Loading state

  it('should set loading to true while branch creation is pending', () => {
    branchServiceMock.createBranch.mockReturnValue(
      new (class {
        subscribe = () => {};
      })() as any,
    );

    component.branchForm.setValue(validBranch);

    component.submit();

    expect(component.loading()).toBe(true);
  });

  it('should set loading to false after successful creation', () => {
    branchServiceMock.createBranch.mockReturnValue(of({}));

    component.branchForm.setValue(validBranch);

    component.submit();

    expect(component.loading()).toBe(false);
  });

  // Error handling

  it('should handle branch creation errors', () => {
    branchServiceMock.createBranch.mockReturnValue(
      throwError(() => ({
        error: {
          message: 'Branch code already exists',
        },
      })),
    );

    component.branchForm.setValue(validBranch);

    component.submit();

    expect(component.loading()).toBe(false);
  });

  // Cancellation

  it('should navigate to branches when cancel is called', () => {
    component.cancel();

    expect(routerMock.navigate).toHaveBeenCalledWith(['/admin/branches']);
  });

  it('should not call the branch service when cancel is called', () => {
    component.cancel();

    expect(branchServiceMock.createBranch).not.toHaveBeenCalled();
  });
});
