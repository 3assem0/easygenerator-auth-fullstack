import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockFetch, renderApp } from './test/render';

const user = {
  id: '1',
  email: 'jane@example.com',
  name: 'Jane Doe',
  createdAt: '2026-01-01',
};
const signedOut = {
  'GET /api/users/me': { status: 401, body: { message: 'Not authenticated' } },
};

describe('routing and session', () => {
  it('sends a signed-out visitor from the app page to sign in', async () => {
    mockFetch(signedOut);
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('shows the welcome message to a signed-in user', async () => {
    mockFetch({ 'GET /api/users/me': { status: 200, body: user } });
    renderApp('/');
    expect(
      await screen.findByRole('heading', {
        name: 'Welcome to the application.',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
  });

  it('logs out and returns to sign in', async () => {
    mockFetch({
      'GET /api/users/me': { status: 200, body: user },
      'POST /api/auth/logout': { status: 204 },
    });
    renderApp('/');
    await userEvent.click(await screen.findByRole('button', { name: /log out/i }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });
});

describe('sign up page', () => {
  it('validates fields on the client before calling the API', async () => {
    const fetchMock = mockFetch(signedOut);
    renderApp('/signup');

    await userEvent.type(await screen.findByLabelText('Email'), 'not-an-email');
    await userEvent.type(screen.getByLabelText('Name'), 'Jo');
    await userEvent.type(screen.getByLabelText('Password'), 'weak');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Name must be at least 3 characters')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true');
    // Only the session check ran — no sign-up request with invalid data.
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('ticks password rules live as the user types', async () => {
    mockFetch(signedOut);
    renderApp('/signup');

    const checklist = await screen.findByRole('list', {
      name: 'Password requirements',
    });
    const rule = (name: RegExp) => within(checklist).getByText(name).closest('li');

    expect(rule(/one number/)).toHaveAttribute('data-met', 'false');
    await userEvent.type(screen.getByLabelText('Password'), 'abc1');
    expect(rule(/one number/)).toHaveAttribute('data-met', 'true');
    expect(rule(/special character/)).toHaveAttribute('data-met', 'false');
  });

  it('signs up and lands on the app page', async () => {
    mockFetch({
      ...signedOut,
      'POST /api/auth/signup': { status: 201, body: user },
    });
    renderApp('/signup');

    await userEvent.type(await screen.findByLabelText('Email'), user.email);
    await userEvent.type(screen.getByLabelText('Name'), user.name);
    await userEvent.type(screen.getByLabelText('Password'), 'Str0ng!Pass');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByRole('heading', {
        name: 'Welcome to the application.',
      }),
    ).toBeInTheDocument();
  });

  it('shows a server-side field error on the matching input', async () => {
    mockFetch({
      ...signedOut,
      'POST /api/auth/signup': {
        status: 400,
        body: {
          message: 'Validation failed',
          errors: { email: ['Email already in use'] },
        },
      },
    });
    renderApp('/signup');

    await userEvent.type(await screen.findByLabelText('Email'), user.email);
    await userEvent.type(screen.getByLabelText('Name'), user.name);
    await userEvent.type(screen.getByLabelText('Password'), 'Str0ng!Pass');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() =>
      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Email already in use'),
    );
  });
});

describe('sign in page', () => {
  it('shows the API error when credentials are wrong', async () => {
    mockFetch({
      ...signedOut,
      'POST /api/auth/signin': {
        status: 401,
        body: { message: 'Invalid email or password' },
      },
    });
    renderApp('/signin');

    await userEvent.type(await screen.findByLabelText('Email'), user.email);
    await userEvent.type(screen.getByLabelText('Password'), 'Wr0ng!Pass');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});
