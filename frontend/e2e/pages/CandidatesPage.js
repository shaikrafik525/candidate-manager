import { expect } from '@playwright/test';

/** Page object: hides selectors so the tests read like user stories. */
export class CandidatesPage {
  constructor(page) {
    this.page = page;
    this.searchBox = page.getByLabel('Search candidates');
    this.toast = page.getByRole('status');
    this.dialog = page.getByRole('dialog');
    this.errorBanner = page.getByRole('alert');
    this.filters = page.getByRole('complementary', { name: 'Filters' });
  }

  async open() {
    await this.page.goto('/');
    await expect(this.page.getByRole('heading', { name: 'Candidate Manager' })).toBeVisible();
  }

  async search(text) {
    await this.searchBox.fill(text);
  }

  row(text) {
    return this.page.getByRole('row').filter({ hasText: text });
  }

  /** The candidate rows currently shown (header row excluded). */
  get rows() {
    return this.page.locator('tbody tr');
  }

  async rowNames() {
    return this.rows.locator('.name').allTextContents();
  }

  // ----- add / edit form -----
  async openAddForm() {
    await this.page.getByRole('button', { name: /add candidate/i }).click();
    await expect(this.dialog).toBeVisible();
  }

  async fillForm(values) {
    const labels = {
      firstName: /first name/i,
      lastName: /last name/i,
      email: /^email/i,
      phone: /phone/i,
      currentTitle: /current title/i,
      currentCompany: /current company/i,
      location: /^location/i,
      yearsOfExperience: /years of experience/i,
      expectedSalary: /expected salary/i,
      skills: /skills/i,
      notes: /notes/i,
    };
    for (const [field, value] of Object.entries(values)) {
      if (field === 'status') {
        await this.dialog.getByLabel('Status').selectOption(value);
      } else {
        await this.dialog.getByLabel(labels[field]).fill(String(value));
      }
    }
  }

  async submitForm(buttonName) {
    await this.dialog.getByRole('button', { name: buttonName }).click();
  }

  // ----- row actions -----
  async openDetails(fullName) {
    await this.page.getByRole('button', { name: fullName, exact: true }).click();
    await expect(this.dialog).toBeVisible();
  }

  async clickEdit(fullName) {
    await this.page.getByRole('button', { name: `Edit ${fullName}` }).click();
    await expect(this.dialog).toBeVisible();
  }

  async clickDelete(fullName) {
    await this.page.getByRole('button', { name: `Delete ${fullName}` }).click();
    await expect(this.dialog).toBeVisible();
  }

  // ----- filters -----
  statusChip(name) {
    return this.filters.getByRole('button', { name, exact: true });
  }

  async setSkills(skills, mode) {
    await this.filters.getByLabel(/skills/i).fill(skills);
    if (mode) await this.filters.getByRole('radio', { name: `Match ${mode.toLowerCase()}` }).click();
  }

  async clearFilters() {
    await this.filters.getByRole('button', { name: 'Clear all' }).click();
  }
}
