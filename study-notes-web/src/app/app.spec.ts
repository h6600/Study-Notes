import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './app';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    })
      .compileComponents();

    fixture = TestBed.createComponent(App);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/notes.json').flush({
      categories: [{ id: 'Angular', name: 'Angular', short: 'ANG', count: 2 }],
      notes: [
        {
          id: 'Angular/Angular.md',
          category: 'Angular',
          categoryName: 'Angular',
          categoryShort: 'ANG',
          title: 'Angular Overview',
          path: 'Angular/Angular.md',
          content: [
            '# Angular Overview',
            '',
            '```text',
            'Angular Overview',
            '├── Components',
            '│   └── Inputs',
            '└── Testing with Components',
            '```',
            '',
            '## Components',
            '',
            '### Inputs',
            '',
            'A guide to components and templates.',
          ].join('\n'),
        },
        {
          id: 'Angular/Testing.md',
          category: 'Angular',
          categoryName: 'Angular',
          categoryShort: 'ANG',
          title: 'Testing with Components',
          path: 'Angular/Testing.md',
          content: '# Component Testing\n\nLearn component tests and test fixtures.',
        },
      ],
    });
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  it('should create the app', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows the collection and its note counts', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand-copy strong')?.textContent).toContain('Study Notes');
    expect(compiled.querySelectorAll('.category-card')).toHaveLength(1);
    expect(compiled.querySelector('.library-count')?.textContent).toContain('2 notes');
  });

  it('searches note contents and renders a selected Markdown note', async () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const search = compiled.querySelector('.search-box input') as HTMLInputElement;

    search.value = 'component tests';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const result = compiled.querySelector('.note-link') as HTMLButtonElement;
    expect(compiled.querySelectorAll('.note-link')).toHaveLength(1);
    expect(result.textContent).toContain('Testing with Components');

    result.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(compiled.querySelector('.markdown-body h1')?.textContent).toBe('Component Testing');
  });

  it('links outline entries to their matching sections and notes', async () => {
    const app = fixture.componentInstance;
    app.selectNote(app.notes()[0]);
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const inputsLink = compiled.querySelector<HTMLAnchorElement>('.topic-tree-link[href$="#inputs"]');
    const testingLink = [...compiled.querySelectorAll<HTMLAnchorElement>('.topic-tree-link')]
      .find((link) => link.textContent === 'Testing with Components');

    expect(inputsLink).not.toBeNull();
    expect(inputsLink?.getAttribute('href')).toBe('?note=Angular%2FAngular.md#inputs');
    expect(testingLink?.getAttribute('href')).toBe('?note=Angular%2FTesting.md#top');

    testingLink?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(app.selectedId()).toBe('Angular/Testing.md');
    expect(compiled.querySelector('.markdown-body h1')?.textContent).toBe('Component Testing');
  });
});
