import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AppShell } from './AppShell';

describe('AppShell', () => {
  it('links to the five sections', () => {
    render(
      <MemoryRouter>
        <AppShell />
      </MemoryRouter>,
    );
    for (const name of ['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline']) {
      expect(screen.getByRole('link', { name })).toBeInTheDocument();
    }
  });
});
