import { CandidatesPage } from './pages/CandidatesPage.js';
import { expect, test } from './support/testData.js';

let candidatesPage;

test.beforeEach(async ({ page }) => {
  candidatesPage = new CandidatesPage(page);
  await candidatesPage.open();
});

test.describe('create', () => {
  test('a recruiter can add a candidate and then find it in the list', async ({ tag }) => {
    await candidatesPage.openAddForm();
    await candidatesPage.fillForm({
      firstName: 'Grace',
      lastName: tag,
      email: `Grace.${tag}@e2e.test`,
      phone: '+91 98765 43210',
      currentTitle: 'Staff Engineer',
      currentCompany: 'Navy Labs',
      location: 'Mumbai',
      yearsOfExperience: 12,
      expectedSalary: 4500000,
      status: 'INTERVIEW',
      skills: 'COBOL, Java',
    });
    await candidatesPage.submitForm('Create candidate');

    await expect(candidatesPage.toast).toHaveText('Candidate created');
    await expect(candidatesPage.dialog).toBeHidden();

    await candidatesPage.search(tag);
    const row = candidatesPage.row(`Grace ${tag}`);
    await expect(row).toContainText('Staff Engineer');
    await expect(row).toContainText('Navy Labs');
    await expect(row).toContainText('12 yrs');
    await expect(row).toContainText('Interview');
    await expect(row).toContainText('cobol'); // skills are stored lower-case
    await expect(row).toContainText(`grace.${tag}@e2e.test`); // email is stored lower-case
  });

  test('shows validation messages and keeps the form open when required fields are missing', async () => {
    await candidatesPage.openAddForm();
    await candidatesPage.fillForm({ email: 'not-an-email', yearsOfExperience: 99 });
    await candidatesPage.submitForm('Create candidate');

    await expect(candidatesPage.dialog.getByText('First name is required')).toBeVisible();
    await expect(candidatesPage.dialog.getByText('Last name is required')).toBeVisible();
    await expect(candidatesPage.dialog.getByText('Enter a valid email address')).toBeVisible();
    await expect(candidatesPage.dialog.getByText('Whole number between 0 and 60')).toBeVisible();
    await expect(candidatesPage.dialog).toBeVisible();
  });

  test('rejects an email that already exists, even with different capitalisation', async ({ tag, createCandidate }) => {
    const existing = await createCandidate('Ada');

    await candidatesPage.openAddForm();
    await candidatesPage.fillForm({
      firstName: 'Other',
      lastName: tag,
      email: existing.email.toUpperCase(),
    });
    await candidatesPage.submitForm('Create candidate');

    await expect(candidatesPage.dialog.getByText('already in use')).toBeVisible();
    await expect(candidatesPage.dialog).toBeVisible();
  });

  test('closes the form without saving when cancelled or Escape is pressed', async ({ page }) => {
    await candidatesPage.openAddForm();
    await candidatesPage.dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(candidatesPage.dialog).toBeHidden();

    await candidatesPage.openAddForm();
    await page.keyboard.press('Escape');
    await expect(candidatesPage.dialog).toBeHidden();
  });
});

test.describe('view', () => {
  test('shows every detail of a candidate', async ({ tag, createCandidate }) => {
    await createCandidate('Linus', {
      phone: '+1 555 123 4567',
      currentTitle: 'Kernel Developer',
      notes: 'Prefers email.',
      skills: ['c', 'linux'],
    });
    await candidatesPage.search(tag);
    await candidatesPage.openDetails(`Linus ${tag}`);

    const dialog = candidatesPage.dialog;
    await expect(dialog).toContainText(`linus.${tag}@e2e.test`);
    await expect(dialog).toContainText('+1 555 123 4567');
    await expect(dialog).toContainText('Kernel Developer');
    await expect(dialog).toContainText('Prefers email.');
    await expect(dialog).toContainText('linux');

    await dialog.getByRole('button', { name: 'Close' }).first().click();
    await expect(dialog).toBeHidden();
  });
});

test.describe('update', () => {
  test('edits a candidate and shows the new values', async ({ tag, createCandidate }) => {
    await createCandidate('Edith', { currentTitle: 'Junior Engineer', status: 'NEW' });
    await candidatesPage.search(tag);

    await candidatesPage.clickEdit(`Edith ${tag}`);
    await candidatesPage.fillForm({ currentTitle: 'Principal Engineer', yearsOfExperience: 15, status: 'OFFER' });
    await candidatesPage.submitForm('Save changes');

    await expect(candidatesPage.toast).toHaveText('Candidate updated');
    const row = candidatesPage.row(`Edith ${tag}`);
    await expect(row).toContainText('Principal Engineer');
    await expect(row).toContainText('15 yrs');
    await expect(row).toContainText('Offer');
  });

  test('can start editing from the details dialog', async ({ tag, createCandidate }) => {
    await createCandidate('Hedy');
    await candidatesPage.search(tag);
    await candidatesPage.openDetails(`Hedy ${tag}`);
    await candidatesPage.dialog.getByRole('button', { name: 'Edit' }).click();

    await expect(candidatesPage.dialog.getByRole('heading', { name: 'Edit candidate' })).toBeVisible();
    await expect(candidatesPage.dialog.getByLabel(/first name/i)).toHaveValue('Hedy');
  });

  test('refuses to overwrite changes made by someone else in the meantime', async ({ tag, request, createCandidate }) => {
    const candidate = await createCandidate('Alan');
    await candidatesPage.search(tag);
    await candidatesPage.clickEdit(`Alan ${tag}`);

    // another user saves the same candidate while this form is open
    const { id, version, createdAt, updatedAt, ...current } = candidate;
    const otherUsersEdit = await request.put(`/api/v1/candidates/${id}`, {
      data: { ...current, currentTitle: 'Changed by someone else', version },
    });
    expect(otherUsersEdit.ok()).toBeTruthy();

    await candidatesPage.fillForm({ currentTitle: 'My late change' });
    await candidatesPage.submitForm('Save changes');

    await expect(candidatesPage.dialog.getByRole('alert')).toContainText('modified by someone else');
  });
});

test.describe('delete', () => {
  test('keeps the candidate when the confirmation is cancelled', async ({ tag, createCandidate }) => {
    await createCandidate('Keep');
    await candidatesPage.search(tag);

    await candidatesPage.clickDelete(`Keep ${tag}`);
    await candidatesPage.dialog.getByRole('button', { name: 'Cancel' }).click();

    await expect(candidatesPage.row(`Keep ${tag}`)).toBeVisible();
  });

  test('removes the candidate after confirmation', async ({ tag, createCandidate }) => {
    await createCandidate('Remove');
    await candidatesPage.search(tag);

    await candidatesPage.clickDelete(`Remove ${tag}`);
    await expect(candidatesPage.dialog).toContainText(`Remove ${tag}`);
    await candidatesPage.dialog.getByRole('button', { name: 'Delete' }).click();

    await expect(candidatesPage.toast).toHaveText('Candidate deleted');
    await expect(candidatesPage.row(`Remove ${tag}`)).toHaveCount(0);
  });
});

test.describe('search', () => {
  test.beforeEach(async ({ tag, createCandidate }) => {
    await createCandidate('Alice', { currentCompany: 'Globex', location: 'Bangalore', skills: ['rust'] });
    await createCandidate('Bob', { currentCompany: 'Initech', location: 'Chennai', skills: ['python'] });
  });

  test('matches name, company, location and skill, ignoring case', async ({ tag }) => {
    await candidatesPage.search(`ALICE ${tag}`);
    await expect(candidatesPage.rows).toHaveCount(1);

    await candidatesPage.search(`${tag} initech`);
    await expect.poll(() => candidatesPage.rowNames()).toEqual([`Bob ${tag}`]);

    await candidatesPage.search(`${tag} chennai`);
    await expect(candidatesPage.rows).toHaveCount(1);
    await expect(candidatesPage.row(`Bob ${tag}`)).toBeVisible();

    await candidatesPage.search(`${tag} RUST`);
    await expect(candidatesPage.row(`Alice ${tag}`)).toBeVisible();
    await expect(candidatesPage.rows).toHaveCount(1);
  });

  test('requires every word to match', async ({ tag }) => {
    await candidatesPage.search(`${tag} globex chennai`);
    await expect(candidatesPage.page.getByText('No candidates found.')).toBeVisible();
  });

  test('shows the empty state and lets the user reset the search', async ({ tag }) => {
    await candidatesPage.search('zzz-nobody-has-this-name');
    await expect(candidatesPage.page.getByText('No candidates found.')).toBeVisible();

    await candidatesPage.page.getByRole('button', { name: /reset search/i }).click();
    await expect(candidatesPage.searchBox).toHaveValue('');
    await expect(candidatesPage.rows.first()).toBeVisible();
  });
});

test.describe('filters', () => {
  test.beforeEach(async ({ createCandidate }) => {
    await createCandidate('Anna', { status: 'NEW', yearsOfExperience: 2, location: 'Pune', currentCompany: 'Acme', skills: ['java', 'react'] });
    await createCandidate('Ben', { status: 'INTERVIEW', yearsOfExperience: 6, location: 'Pune', currentCompany: 'Globex', skills: ['java'] });
    await createCandidate('Cara', { status: 'OFFER', yearsOfExperience: 11, location: 'Delhi', currentCompany: 'Acme', skills: ['react'] });
  });

  test('by status (one or several)', async ({ tag }) => {
    await candidatesPage.search(tag);
    await expect(candidatesPage.rows).toHaveCount(3);

    await candidatesPage.statusChip('Interview').click();
    await expect(candidatesPage.rows).toHaveCount(1);
    await expect(candidatesPage.row(`Ben ${tag}`)).toBeVisible();

    await candidatesPage.statusChip('Offer').click();
    await expect(candidatesPage.rows).toHaveCount(2);
  });

  test('by skills: "all" is stricter than "any"', async ({ tag }) => {
    await candidatesPage.search(tag);

    await candidatesPage.setSkills('java, react', 'ALL');
    await expect.poll(() => candidatesPage.rowNames()).toEqual([`Anna ${tag}`]);

    await candidatesPage.setSkills('java, react', 'ANY');
    await expect(candidatesPage.rows).toHaveCount(3);
  });

  test('by experience range', async ({ tag }) => {
    await candidatesPage.search(tag);
    await candidatesPage.filters.getByLabel('Min exp (yrs)').fill('5');
    await candidatesPage.filters.getByLabel('Max exp (yrs)').fill('11');

    await expect(candidatesPage.rows).toHaveCount(2);
    await expect(candidatesPage.row(`Anna ${tag}`)).toHaveCount(0);
  });

  test('by location and company together', async ({ tag }) => {
    await candidatesPage.search(tag);
    await candidatesPage.filters.getByLabel('Location').fill('pune');
    await candidatesPage.filters.getByLabel('Company').fill('acme');

    await expect.poll(() => candidatesPage.rowNames()).toEqual([`Anna ${tag}`]);
  });

  test('search text and filters work together, and "Clear all" removes the filters only', async ({ tag }) => {
    await candidatesPage.search(`${tag} acme`);
    await candidatesPage.statusChip('Offer').click();
    await expect.poll(() => candidatesPage.rowNames()).toEqual([`Cara ${tag}`]);

    await candidatesPage.clearFilters();
    await expect(candidatesPage.searchBox).toHaveValue(`${tag} acme`);
    await expect(candidatesPage.rows).toHaveCount(2); // Anna and Cara work at Acme
  });
});

test.describe('sorting and paging', () => {
  test('sorts by experience in both directions', async ({ tag, createCandidate }) => {
    await createCandidate('Low', { yearsOfExperience: 1 });
    await createCandidate('Mid', { yearsOfExperience: 5 });
    await createCandidate('High', { yearsOfExperience: 9 });
    await candidatesPage.search(tag);

    await candidatesPage.page.getByRole('button', { name: 'Experience' }).click();
    await expect.poll(() => candidatesPage.rowNames()).toEqual([`Low ${tag}`, `Mid ${tag}`, `High ${tag}`]);

    await candidatesPage.page.getByRole('button', { name: /Experience/ }).click();
    await expect.poll(() => candidatesPage.rowNames()).toEqual([`High ${tag}`, `Mid ${tag}`, `Low ${tag}`]);
  });

  test('splits many results over pages', async ({ tag, createCandidate }) => {
    for (let i = 1; i <= 12; i++) {
      await createCandidate(`Person${String(i).padStart(2, '0')}`, { yearsOfExperience: i });
    }
    await candidatesPage.search(tag);
    await candidatesPage.page.getByLabel('Rows').selectOption('10');

    await expect(candidatesPage.rows).toHaveCount(10);
    await expect(candidatesPage.page.getByText('1–10 of 12')).toBeVisible();

    await candidatesPage.page.getByRole('button', { name: /next/i }).click();
    await expect(candidatesPage.rows).toHaveCount(2);
    await expect(candidatesPage.page.getByText('11–12 of 12')).toBeVisible();
    await expect(candidatesPage.page.getByRole('button', { name: /next/i })).toBeDisabled();

    await candidatesPage.page.getByRole('button', { name: /prev/i }).click();
    await expect(candidatesPage.rows).toHaveCount(10);
  });
});

test.describe('pipeline overview', () => {
  const stageCard = (page, name) => page.getByRole('region', { name: 'Pipeline overview' }).getByRole('button', { name });
  const countIn = async (card) => Number((await card.locator('strong').textContent()).trim());

  test('stage counts update after adding and deleting a candidate', async ({ page, createCandidate, tag }) => {
    const card = stageCard(page, /^\d+\s*Hired$/);
    const before = await countIn(card);

    await createCandidate('Hanna', { status: 'HIRED' });
    await page.reload();
    await expect.poll(() => countIn(card)).toBe(before + 1);

    await candidatesPage.search(tag);
    await candidatesPage.clickDelete(`Hanna ${tag}`);
    await candidatesPage.dialog.getByRole('button', { name: 'Delete' }).click();
    await expect.poll(() => countIn(card)).toBe(before);
  });

  test('clicking a stage card filters the list by that status', async ({ page, tag, createCandidate }) => {
    await createCandidate('Ivy', { status: 'OFFER' });
    await createCandidate('Jon', { status: 'NEW' });
    await candidatesPage.search(tag);
    await expect(candidatesPage.rows).toHaveCount(2);

    await stageCard(page, /Offer$/).click();
    await expect(candidatesPage.rows).toHaveCount(1);
    await expect(candidatesPage.row(`Ivy ${tag}`)).toBeVisible();
    await expect(candidatesPage.statusChip('Offer')).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('errors', () => {
  test('tells the user when the server cannot be reached and recovers on retry', async ({ page }) => {
    await page.route('**/api/v1/candidates?*', (route) => route.abort());
    await candidatesPage.search('anything'); // triggers a request that will fail

    await expect(candidatesPage.errorBanner).toContainText('Cannot reach the server');

    await page.unroute('**/api/v1/candidates?*');
    await candidatesPage.errorBanner.getByRole('button', { name: 'Retry' }).click();
    await expect(candidatesPage.errorBanner).toBeHidden();
  });
});
