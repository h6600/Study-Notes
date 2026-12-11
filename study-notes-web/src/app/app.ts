import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AfterViewChecked, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { marked } from 'marked';

interface Note {
  id: string;
  category: string;
  categoryName: string;
  categoryShort: string;
  title: string;
  path: string;
  content: string;
}

interface NoteCategory {
  id: string;
  name: string;
  short: string;
  count: number;
}

interface NoteLibrary {
  categories: NoteCategory[];
  notes: Note[];
}

interface NoteHeading {
  text: string;
  normalized: string;
  id: string;
}

interface TopicTarget {
  note: Note;
  headingId: string;
}

function cleanMarkdownText(value: string): string {
  return value
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .replace(/<[^>]*>/g, '')
    .trim();
}

function normalizeTopic(value: string): string {
  return cleanMarkdownText(value)
    .replace(/^\s*\d+(?:\.\d+)*\.?\s+/, '')
    .replace(/&/g, ' and ')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function slugifyHeading(value: string): string {
  return cleanMarkdownText(value)
    .toLocaleLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'section';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Component({
  imports: [],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App implements AfterViewChecked {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly headingsByNote = new Map<string, NoteHeading[]>();
  private pendingAnchorId = '';

  readonly categories = signal<NoteCategory[]>([]);
  readonly notes = signal<Note[]>([]);
  readonly searchTerm = signal('');
  readonly activeCategory = signal('all');
  readonly selectedId = signal('');
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly sidebarOpen = signal(false);

  readonly filteredNotes = computed(() => {
    const category = this.activeCategory();
    const terms = this.searchTerm().trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);

    return this.notes().filter((note) => {
      if (category !== 'all' && note.category !== category) {
        return false;
      }

      const searchableText = [
        note.title,
        note.categoryName,
        note.path,
        note.content,
      ].join('\n').toLocaleLowerCase();

      return terms.every((term) => searchableText.includes(term));
    });
  });

  readonly selectedNote = computed(
    () => this.notes().find((note) => note.id === this.selectedId()) ?? null,
  );

  readonly renderedMarkdown = computed(() => {
    const note = this.selectedNote();
    if (!note) {
      return '';
    }

    const markdown = this.linkifyTopicTrees(note);
    const rendered = marked.parse(markdown, { async: false });
    return this.addHeadingIds(rendered, note);
  });

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      this.selectedId.set(params.get('note') ?? '');
    });
    this.route.fragment.subscribe((fragment) => {
      if (fragment) {
        this.pendingAnchorId = fragment;
      }
    });

    this.http.get<NoteLibrary>('/notes.json').subscribe({
      next: (library) => {
        this.categories.set(library.categories);
        this.notes.set(library.notes);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('The notes could not be loaded. Try restarting the site so its note index can be generated.');
        this.loading.set(false);
      },
    });
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  selectCategory(category: string): void {
    this.activeCategory.set(category);
    this.sidebarOpen.set(false);
  }

  ngAfterViewChecked(): void {
    if (!this.pendingAnchorId) {
      return;
    }

    const target = this.document.getElementById(this.pendingAnchorId);
    if (target) {
      this.pendingAnchorId = '';
      target.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  }

  selectNote(note: Note, fragment?: string): void {
    this.activeCategory.set(note.category);
    this.selectedId.set(note.id);
    this.sidebarOpen.set(false);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { note: note.id },
      queryParamsHandling: 'merge',
      ...(fragment ? { fragment } : {}),
    });
  }

  navigateTopic(event: MouseEvent): void {
    if (!(event.target instanceof HTMLElement)) {
      return;
    }

    const link = event.target.closest<HTMLAnchorElement>('.topic-tree-link');
    if (!link) {
      return;
    }

    const url = new URL(link.href, this.document.location.href);
    const noteId = url.searchParams.get('note');
    const note = this.notes().find((candidate) => candidate.id === noteId);
    if (!note) {
      return;
    }

    event.preventDefault();
    const fragment = decodeURIComponent(url.hash.slice(1)) || 'top';
    this.pendingAnchorId = fragment;
    this.selectNote(note, fragment);
  }

  showLibraryHome(): void {
    this.activeCategory.set('all');
    this.searchTerm.set('');
    this.selectedId.set('');
    this.sidebarOpen.set(false);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { note: null },
      queryParamsHandling: 'merge',
    });
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  private getHeadings(note: Note): NoteHeading[] {
    const cached = this.headingsByNote.get(note.id);
    if (cached) {
      return cached;
    }

    const headings: NoteHeading[] = [];
    const slugCounts = new Map<string, number>();
    let activeFence = '';

    for (const line of note.content.split(/\r?\n/)) {
      const fence = line.match(/^\s{0,3}(`{3,}|~{3,})/);
      if (fence) {
        const marker = fence[1];
        if (!activeFence) {
          activeFence = marker;
        } else if (marker[0] === activeFence[0] && marker.length >= activeFence.length) {
          activeFence = '';
        }
        continue;
      }

      if (activeFence) {
        continue;
      }

      const match = line.match(/^ {0,3}#{1,6}\s+(.+?)\s*#*\s*$/);
      if (!match) {
        continue;
      }

      const text = cleanMarkdownText(match[1]);
      const baseId = slugifyHeading(text);
      const count = slugCounts.get(baseId) ?? 0;
      slugCounts.set(baseId, count + 1);
      headings.push({
        text,
        normalized: normalizeTopic(text),
        id: count ? `${baseId}-${count}` : baseId,
      });
    }

    this.headingsByNote.set(note.id, headings);
    return headings;
  }

  private resolveTopic(label: string, contextNote: Note): TopicTarget | null {
    const key = normalizeTopic(label);
    const heading = this.getHeadings(contextNote).find((candidate) => candidate.normalized === key);
    if (heading) {
      return { note: contextNote, headingId: heading.id };
    }

    const matchingNotes = this.notes().filter((candidate) => (
      normalizeTopic(candidate.title) === key ||
      normalizeTopic(candidate.path.split('/').pop()?.replace(/\.md$/i, '') ?? '') === key
    ));
    const note = matchingNotes.find((candidate) => candidate.id === contextNote.id)
      ?? matchingNotes.find((candidate) => candidate.category === contextNote.category)
      ?? matchingNotes[0];

    return note ? { note, headingId: 'top' } : null;
  }

  private linkifyTopicTrees(note: Note): string {
    return note.content.replace(
      /^([ \t]*```[^\r\n]*\r?\n)([\s\S]*?)(^[ \t]*```[ \t]*$)/gm,
      (block, _opening: string, code: string) => {
        const rows = code.split(/\r?\n/).map((line: string) => {
          const match = line.match(/^(.*?)(?:├──|└──)\s*(.*?)\s*$/);
          return match
            ? { line, prefix: match[1], label: match[2] }
            : { line, prefix: null, label: null };
        });
        const branchRows = rows.filter((row) => row.prefix !== null);
        if (!branchRows.length) {
          return block;
        }

        const minimumDepth = Math.min(
          ...branchRows.map((row) => (row.prefix?.match(/│/g) ?? []).length),
        );
        const contextByDepth = new Map<number, Note>([[0, note]]);
        let rootHandled = false;
        let linkCount = 0;

        const renderedRows = rows.map((row) => {
          if (row.prefix !== null && row.label !== null) {
            const depth = (row.prefix.match(/│/g) ?? []).length - minimumDepth + 1;
            const parentNote = contextByDepth.get(depth - 1) ?? note;
            const target = this.resolveTopic(row.label, parentNote);
            for (const existingDepth of contextByDepth.keys()) {
              if (existingDepth >= depth) {
                contextByDepth.delete(existingDepth);
              }
            }
            contextByDepth.set(depth, target?.note ?? parentNote);

            if (!target) {
              return `${escapeHtml(row.prefix)}${escapeHtml(row.label)}`;
            }

            linkCount++;
            return `${escapeHtml(row.prefix)}${this.topicLink(row.label, target)}`;
          }

          const text = row.line.trim();
          if (!rootHandled && text && !/^[│\s]+$/.test(text)) {
            rootHandled = true;
            const target = this.resolveTopic(text, note) ?? { note, headingId: 'top' };
            contextByDepth.set(0, target.note);
            linkCount++;
            return this.topicLink(text, target);
          }

          return escapeHtml(row.line);
        });

        if (!linkCount) {
          return block;
        }

        return `<pre class="topic-tree" aria-label="Clickable topic navigation"><code>${renderedRows.join('\n')}</code></pre>`;
      },
    );
  }

  private topicLink(label: string, target: TopicTarget): string {
    const href = `?note=${encodeURIComponent(target.note.id)}#${encodeURIComponent(target.headingId)}`;
    return `<a class="topic-tree-link" href="${href}">${escapeHtml(label)}</a>`;
  }

  private addHeadingIds(html: string, note: Note): string {
    let index = 0;
    const headings = this.getHeadings(note);
    return html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/gi, (_match, level: string, content: string) => {
      const heading = headings[index++];
      return `<h${level}${heading ? ` id="${heading.id}"` : ''}>${content}</h${level}>`;
    });
  }
}
