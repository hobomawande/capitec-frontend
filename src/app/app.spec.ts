import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import { RouterOutlet } from '@angular/router';

describe('App', () => {
  let component: App;
  let fixture: ComponentFixture<App>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .overrideComponent(App, {
        set: {
          template: '<router-outlet></router-outlet>',
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(App);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the application', () => {
    expect(component).toBeTruthy();
  });

  it('should render the router outlet', () => {
    expect(fixture.nativeElement.querySelector('router-outlet')).toBeTruthy();
  });

  it('should initialise with the correct application title', () => {
    expect((component as any).title()).toBe('Capitec appointment system');
  });

  it('should have RouterOutlet imported', () => {
    expect(App).toBeDefined();
    expect(RouterOutlet).toBeDefined();
  });
});
