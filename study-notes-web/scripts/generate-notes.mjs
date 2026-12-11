import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(scriptDirectory, '..');
const repositoryDirectory = path.resolve(projectDirectory, '..');
const publicDirectory = path.join(projectDirectory, 'public');

const categoryDefinitions = [
  { id: 'AIandML', name: 'AI & Machine Learning', short: 'AI' },
  { id: 'Angular', name: 'Angular', short: 'ANG' },
  { id: 'Azure', name: 'Azure Cloud', short: 'AZ' },
  { id: 'C#', name: 'C# & .NET', short: 'C#' },
  { id: 'Cypressandselenium', name: 'Cypress & Selenium', short: 'QA' },
  { id: 'dotNETFamily', name: '.NET Family', short: '.NET' },
  { id: 'MicroservicesMonolotic', name: 'Architecture & Microservices', short: 'ARC' },
  { id: 'NOSQL', name: 'NoSQL Databases', short: 'DB' },
  { id: 'Oops', name: 'Object-Oriented Programming', short: 'OOP' },
  { id: 'React', name: 'React', short: 'RE' },
  { id: 'SQL', name: 'SQL', short: 'SQL' },
  { id: 'Toolsused', name: 'Developer Tools', short: 'DEV' },
];

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const notes = [];

async function collectMarkdown(category, relativeDirectory = '') {
  const absoluteDirectory = path.join(repositoryDirectory, category.id, relativeDirectory);
  const entries = await readdir(absoluteDirectory, { withFileTypes: true });

  entries.sort((left, right) => collator.compare(left.name, right.name));

  for (const entry of entries) {
    const relativePath = path.join(relativeDirectory, entry.name);

    if (entry.isDirectory()) {
      await collectMarkdown(category, relativePath);
      continue;
    }

    if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.md')) {
      continue;
    }

    const markdownPath = path.join(category.id, relativePath);
    const isCategoryIndex = path.dirname(relativePath) === '.' &&
      path.basename(relativePath, path.extname(relativePath)).toLowerCase() === category.id.toLowerCase();
    const content = (await readFile(path.join(repositoryDirectory, markdownPath), 'utf8')).replace(/^\uFEFF/, '');

    notes.push({
      id: markdownPath.split(path.sep).join('/'),
      category: category.id,
      categoryName: category.name,
      categoryShort: category.short,
      title: isCategoryIndex ? `${category.name} Overview` : path.basename(entry.name, path.extname(entry.name)),
      path: markdownPath.split(path.sep).join('/'),
      content,
    });
  }
}

for (const category of categoryDefinitions) {
  await collectMarkdown(category);
}

const categories = categoryDefinitions.map((category) => ({
  ...category,
  count: notes.filter((note) => note.category === category.id).length,
}));

await writeFile(
  path.join(publicDirectory, 'notes.json'),
  JSON.stringify({ categories, notes }),
  'utf8',
);

console.log(`Generated the study library with ${notes.length} Markdown notes across ${categories.length} subjects.`);
