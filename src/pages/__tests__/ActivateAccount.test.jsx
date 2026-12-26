import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ActivateAccount from '../ActivateAccount.jsx';
import { apiRequest } from '../../services/api';

vi.mock('../../services/api', () => ({
  apiRequest: vi.fn(),
}));

function renderActivate(url = '/activate-account?token=valid-token-123') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/activate-account" element={<ActivateAccount />} />
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ActivateAccount component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows an error alert and disables submission when the token is missing', () => {
    renderActivate('/activate-account');

    expect(screen.getByRole('alert')).toHaveTextContent(
      /activation link is invalid or missing its token/i,
    );
    expect(screen.getByRole('button', { name: /set password & activate/i })).toBeDisabled();
    expect(apiRequest).not.toHaveBeenCalled();
  });

  it('enforces required password length and confirmation constraints', () => {
    renderActivate();

    const passwordInput = screen.getByLabelText(/^new password$/i);
    const confirmInput = screen.getByLabelText(/^confirm password$/i);

    expect(passwordInput).toBeRequired();
    expect(passwordInput).toHaveAttribute('minlength', '8');
    expect(passwordInput).toHaveAttribute('maxlength', '72');
    expect(confirmInput).toBeRequired();
    expect(confirmInput).toHaveAttribute('minlength', '8');
    expect(confirmInput).toHaveAttribute('maxlength', '72');

    fireEvent.change(passwordInput, { target: { value: 'short' } });
    fireEvent.change(confirmInput, { target: { value: 'short' } });
    fireEvent.submit(passwordInput.closest('form'));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Password must contain between 8 and 72 characters.',
    );
    expect(apiRequest).not.toHaveBeenCalled();
  });

  it('rejects mismatched password and confirm password without calling the API', () => {
    renderActivate();

    const passwordInput = screen.getByLabelText(/^new password$/i);
    const confirmInput = screen.getByLabelText(/^confirm password$/i);

    fireEvent.change(passwordInput, { target: { value: 'StrongPass123!' } });
    fireEvent.change(confirmInput, { target: { value: 'DifferentPass456!' } });
    fireEvent.submit(passwordInput.closest('form'));

    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match.');
    expect(apiRequest).not.toHaveBeenCalled();
  });

  it('toggles visibility independently for password and confirm password fields', () => {
    renderActivate();

    const passwordInput = screen.getByLabelText(/^new password$/i);
    const confirmInput = screen.getByLabelText(/^confirm password$/i);
    const showPassword = screen.getByRole('button', { name: /^show password$/i });
    const showConfirm = screen.getByRole('button', { name: /^show confirm password$/i });

    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(confirmInput).toHaveAttribute('type', 'password');

    fireEvent.click(showPassword);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(confirmInput).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: /^hide password$/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(showConfirm);
    expect(confirmInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /^hide confirm password$/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('activates the account, shows loading state, and navigates to login on button click', async () => {
    let resolveRequest;
    apiRequest.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    renderActivate('/activate-account?token=tok-xyz');

    const passwordInput = screen.getByLabelText(/^new password$/i);
    const confirmInput = screen.getByLabelText(/^confirm password$/i);

    fireEvent.change(passwordInput, { target: { value: 'FreshPass123!' } });
    fireEvent.change(confirmInput, { target: { value: 'FreshPass123!' } });
    fireEvent.submit(passwordInput.closest('form'));

    expect(screen.getByRole('button', { name: /activating account/i })).toBeDisabled();

    resolveRequest({ message: 'Your teacher account is now active.' });

    await waitFor(() => {
      expect(screen.getByText('Account Activated')).toBeInTheDocument();
    });
    expect(screen.getByText('Your teacher account is now active.')).toBeInTheDocument();
    expect(apiRequest).toHaveBeenCalledWith('/api/auth/activate', {
      method: 'POST',
      body: JSON.stringify({ token: 'tok-xyz', password: 'FreshPass123!' }),
    });

    fireEvent.click(screen.getByRole('button', { name: /go to login/i }));
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('displays API error when activation link is invalid or expired', async () => {
    const err = new Error('Activation link is invalid or has expired.');
    err.status = 400;
    err.code = 'INVALID_ACTIVATION_TOKEN';
    apiRequest.mockRejectedValue(err);

    renderActivate('/activate-account?token=expired-token');

    const passwordInput = screen.getByLabelText(/^new password$/i);
    const confirmInput = screen.getByLabelText(/^confirm password$/i);

    fireEvent.change(passwordInput, { target: { value: 'FreshPass123!' } });
    fireEvent.change(confirmInput, { target: { value: 'FreshPass123!' } });
    fireEvent.submit(passwordInput.closest('form'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Activation link is invalid or has expired.',
    );
    expect(screen.queryByText('Account Activated')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /set password & activate/i })).toBeEnabled();
  });
});
