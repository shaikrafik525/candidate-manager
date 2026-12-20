import { test as base, expect } from '@playwright/test';

const CANDIDATES_URL = '/api/v1/candidates';

/** A short random value so parallel tests never see each other's candidates. */
export function uniqueTag() {
  return `e2e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Builds a candidate request body. The tag goes into the last name and the email, so a test can
 * search for it and see only its own data.
 */
export function buildCandidate(tag, firstName, overrides = {}) {
  return {
    firstName,
    lastName: tag,
    email: `${firstName.toLowerCase()}.${tag}@e2e.test`,
    currentTitle: 'Engineer',
    currentCompany: 'Acme',
    location: 'Pune',
    yearsOfExperience: 3,
    status: 'NEW',
    skills: ['java'],
    ...overrides,
  };
}

/**
 * Extends Playwright's `test` with:
 *  - tag:             unique value for this test
 *  - createCandidate: creates a candidate through the API (fast set-up)
 *  - deleteTagged:    runs automatically after EVERY test and deletes all candidates carrying the tag,
 *                     whether they were made through the API or through the UI
 */
export const test = base.extend({
  tag: async ({}, use) => {
    await use(uniqueTag());
  },

  createCandidate: async ({ request, tag }, use) => {
    const create = async (firstName, overrides) => {
      const response = await request.post(CANDIDATES_URL, { data: buildCandidate(tag, firstName, overrides) });
      expect(response.status(), await response.text()).toBe(201);
      return response.json();
    };
    await use(create);
  },

  deleteTagged: [
    async ({ request, tag }, use) => {
      await use();
      const found = await request.get(`${CANDIDATES_URL}?q=${tag}&size=100`);
      for (const candidate of (await found.json()).content) {
        await request.delete(`${CANDIDATES_URL}/${candidate.id}`);
      }
    },
    { auto: true },
  ],
});

export { expect };
