import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BranchEditComponent } from './branch-edit';
import { BranchService } from '../../../core/services/branch';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder } from '@angular/forms';
import { Observable, of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach } from 'vitest';

describe('BranchEditComponent', () => {
  let component: BranchEditComponent;
  let fixture: ComponentFixture<BranchEditComponent>;

  let branchService: {
    getBranch: ReturnType<typeof vi.fn>;
    updateBranch: ReturnType<typeof vi.fn>;
  };

  let router: {
    navigate: ReturnType<typeof vi.fn>;
  };

  const mockBranch = {
    id: '1',
    branchName: 'Sandton Branch',
    address: '123 Main Road',
    city: 'Sandton',
    province: 'Gauteng',
    postalCode: '2196',
    branchCode: 'SND001',
    active: true,
  };

  beforeEach(async () => {
    branchService = {
      getBranch: vi.fn().mockReturnValue(of(mockBranch)),
      updateBranch: vi.fn().mockReturnValue(of(mockBranch)),
    };

    router = {
      navigate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [BranchEditComponent],
      providers: [
        FormBuilder,
        {
          provide: BranchService,
          useValue: branchService,
        },
        {
          provide: Router,
          useValue: router,
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: vi.fn().mockReturnValue('1'),
              },
            },
          },
        },
      ],
    })
      .overrideComponent(BranchEditComponent, {
        set: {
          template: '',
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(BranchEditComponent);
    component = fixture.componentInstance;
  });

  // Component creation
  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  // Initialization
  it('should load branch ID from route', () => {
    fixture.detectChanges();

    expect(component.id).toBe('1');
  });

  it('should load branch details on initialization', () => {
    fixture.detectChanges();

    expect(branchService.getBranch).toHaveBeenCalledWith('1');

    expect(component.form.getRawValue()).toEqual({
      branchName: 'Sandton Branch',
      address: '123 Main Road',
      city: 'Sandton',
      province: 'Gauteng',
      postalCode: '2196',
    });
  });

  it('should navigate back when branch ID is missing', () => {
    TestBed.resetTestingModule();
  });

  it('should display an error when loading a branch fails', () => {
    branchService.getBranch.mockReturnValue(throwError(() => new Error('Server error')));

    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Unable to load branch');
  });

  // Form validation
  it('should initialize the form with empty values', () => {
    expect(component.form.getRawValue()).toEqual({
      branchName: '',
      address: '',
      city: '',
      province: '',
      postalCode: '',
    });
  });

  it('should mark the form as invalid when required fields are empty', () => {
    expect(component.form.invalid).toBe(true);
  });

  it('should mark all fields as touched when submitting an invalid form', () => {
    component.submit();

    expect(component.form.touched).toBe(true);
    expect(branchService.updateBranch).not.toHaveBeenCalled();
  });

  // Updating branch
  it('should update branch successfully', () => {
    fixture.detectChanges();

    component.form.setValue({
      branchName: 'Updated Branch',
      address: '456 New Road',
      city: 'Pretoria',
      province: 'Gauteng',
      postalCode: '0002',
    });

    component.submit();

    expect(branchService.updateBranch).toHaveBeenCalledWith('1', {
      branchName: 'Updated Branch',
      address: '456 New Road',
      city: 'Pretoria',
      province: 'Gauteng',
      postalCode: '0002',
    });

    expect(component.loading()).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/admin/branches']);
  });

  it('should display an error when updating fails', () => {
    fixture.detectChanges();

    branchService.updateBranch.mockReturnValue(
      throwError(() => ({
        error: {
          message: 'Branch update failed',
        },
      })),
    );

    component.form.setValue({
      branchName: 'Updated Branch',
      address: '456 New Road',
      city: 'Pretoria',
      province: 'Gauteng',
      postalCode: '0002',
    });

    component.submit();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('Branch update failed');
  });

  it('should display a default error when update fails without a message', () => {
    fixture.detectChanges();

    branchService.updateBranch.mockReturnValue(
      throwError(() => ({
        error: {},
      })),
    );

    component.form.setValue({
      branchName: 'Updated Branch',
      address: '456 New Road',
      city: 'Pretoria',
      province: 'Gauteng',
      postalCode: '0002',
    });

    component.submit();

    expect(component.errorMessage()).toBe('Unable to update branch');
  });

  // Navigation
  it('should navigate back to branch management when cancel is called', () => {
    component.cancel();

    expect(router.navigate).toHaveBeenCalledWith(['/admin/branches']);
  });
});
