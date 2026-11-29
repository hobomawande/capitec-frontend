import { TestBed, ComponentFixture } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { ConfirmDialog, ConfirmDialogData } from './confirm-dialog';

describe('ConfirmDialog', () => {
  let component: ConfirmDialog;
  let fixture: ComponentFixture<ConfirmDialog>;
  let dialogRefMock: {
    close: ReturnType<typeof vi.fn>;
  };

  const mockDialogData: ConfirmDialogData = {
    title: 'Delete Branch',
    message: 'Are you sure you want to delete this branch?',
    confirmText: 'Delete',
    cancelText: 'Cancel',
    icon: 'delete',
    color: 'warn',
  };

  beforeEach(async () => {
    dialogRefMock = {
      close: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ConfirmDialog],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: mockDialogData,
        },
        {
          provide: MatDialogRef,
          useValue: dialogRefMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmDialog);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should receive dialog data', () => {
    expect(component.data).toEqual(mockDialogData);

    expect(component.data.title).toBe('Delete Branch');

    expect(component.data.message).toBe('Are you sure you want to delete this branch?');
  });

  it('should initialize loading as false', () => {
    expect(component.loading()).toBe(false);
  });

  it('should close dialog with true when confirmed', () => {
    component.confirm();

    expect(dialogRefMock.close).toHaveBeenCalledOnce();

    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('should close dialog with false when cancelled', () => {
    component.cancel();

    expect(dialogRefMock.close).toHaveBeenCalledOnce();

    expect(dialogRefMock.close).toHaveBeenCalledWith(false);
  });

  it('should set loading to true', () => {
    component.setLoading(true);

    expect(component.loading()).toBe(true);
  });


  it('should set loading to false', () => {
    component.setLoading(true);

    component.setLoading(false);

    expect(component.loading()).toBe(false);
  });

  it('should not close dialog when confirming while loading', () => {
    component.setLoading(true);

    component.confirm();

    expect(dialogRefMock.close).not.toHaveBeenCalled();
  });

  it('should not close dialog when cancelling while loading', () => {
    component.setLoading(true);

    component.cancel();

    expect(dialogRefMock.close).not.toHaveBeenCalled();
  });

  it('should allow confirmation after loading finishes', () => {
    component.setLoading(true);

    component.setLoading(false);

    component.confirm();

    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });


  it('should allow cancellation after loading finishes', () => {
    component.setLoading(true);

    component.setLoading(false);

    component.cancel();

    expect(dialogRefMock.close).toHaveBeenCalledWith(false);
  });


  it('should support optional dialog properties', async () => {
    const minimalData: ConfirmDialogData = {
      title: 'Confirm Action',
      message: 'Are you sure?',
    };

    const dialogRef = {
      close: vi.fn(),
    };

    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({
      imports: [ConfirmDialog],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: minimalData,
        },
        {
          provide: MatDialogRef,
          useValue: dialogRef,
        },
      ],
    }).compileComponents();

    const minimalFixture = TestBed.createComponent(ConfirmDialog);

    expect(minimalFixture.componentInstance.data.title).toBe('Confirm Action');

    expect(minimalFixture.componentInstance.data.confirmText).toBeUndefined();

    minimalFixture.destroy();
  });
});
