import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../hooks/useToast.jsx';
import { AuthProvider } from '../hooks/useAuth.jsx';
import AuthPage from '../pages/AuthPage.jsx';
import DashboardPage from '../pages/DashboardPage.jsx';
import IssuesListPage from '../pages/IssuesListPage.jsx';
import CreateIssuePage from '../pages/CreateIssuePage.jsx';
import IssueDetailsPage from '../pages/IssueDetailsPage.jsx';
import EditIssuePage from '../pages/EditIssuePage.jsx';
import UsersPage from '../pages/UsersPage.jsx';
import SettingsPage from '../pages/SettingsPage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';
import * as issueService from '../services/issueService.js';
import * as authService from '../services/authService.js';
import * as userService from '../services/userService.js';

vi.mock('../services/issueService.js', () => ({
  fetchHealth: vi.fn(),
  fetchDashboardStats: vi.fn(),
  fetchIssues: vi.fn(),
  fetchIssueById: vi.fn(),
  createIssue: vi.fn(),
  updateIssue: vi.fn(),
  updateIssueStatus: vi.fn(),
  deleteIssue: vi.fn(),
}));

vi.mock('../services/authService.js', () => ({
  fetchBootstrapStatus: vi.fn(),
  bootstrapAdmin: vi.fn(),
  registerUser: vi.fn(),
  loginUser: vi.fn(),
  fetchCurrentUser: vi.fn(),
}));

vi.mock('../services/userService.js', () => ({
  fetchUsers: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
}));

const ADMIN_AUTH = {
  token: 'test-admin-jwt',
  hasAdmin: true,
  user: {
    _id: '507f1f77bcf86cd799439001',
    name: 'Elena Rostova',
    email: 'elena@friggacloud.dev',
    role: 'Admin',
  },
};

const DEVELOPER_AUTH = {
  token: 'test-dev-jwt',
  hasAdmin: true,
  user: {
    _id: '507f1f77bcf86cd799439002',
    name: 'Marcus Vance',
    email: 'marcus@friggacloud.dev',
    role: 'Developer',
  },
};

function renderWithProviders(
  ui,
  { initialEntry = '/', initialAuth = ADMIN_AUTH } = {}
) {
  return render(
    <ToastProvider>
      <AuthProvider initialAuth={initialAuth}>
        <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

describe('DevTrack Frontend Workflows & Security RBAC', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authService.fetchBootstrapStatus.mockResolvedValue({ hasAdmin: true });
  });

  it('supports initial Admin setup and Sign In workflows on AuthPage', async () => {
    const user = userEvent.setup();
    authService.fetchBootstrapStatus.mockResolvedValueOnce({ hasAdmin: false });
    authService.bootstrapAdmin.mockResolvedValueOnce({
      token: 'new-admin-jwt',
      user: ADMIN_AUTH.user,
    });

    renderWithProviders(<AuthPage />, {
      initialEntry: '/login',
      initialAuth: null,
    });

    expect(
      await screen.findByText(/Create the initial/i)
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Full Name/i), 'Elena Rostova');
    await user.type(
      screen.getByLabelText(/Email Address/i),
      'elena@friggacloud.dev'
    );
    await user.type(screen.getByLabelText(/Password/i), 'Password123');
    await user.click(
      screen.getByRole('button', { name: 'Create Admin & Continue' })
    );

    await waitFor(() => {
      expect(authService.bootstrapAdmin).toHaveBeenCalledWith({
        name: 'Elena Rostova',
        email: 'elena@friggacloud.dev',
        password: 'Password123',
      });
    });
  });

  it('renders Dashboard telemetry from API and shows ConnectionErrorBanner on 503', async () => {
    issueService.fetchDashboardStats.mockResolvedValueOnce({
      summary: {
        totalIssues: 12,
        openIssues: 3,
        inProgressIssues: 2,
        inReviewIssues: 2,
        resolvedIssues: 3,
        closedIssues: 2,
        completedIssues: 5,
        criticalIssues: 2,
        resolutionRate: 42,
      },
      priorityDistribution: [
        { label: 'Critical', count: 2 },
        { label: 'High', count: 4 },
        { label: 'Medium', count: 4 },
        { label: 'Low', count: 2 },
      ],
      statusDistribution: [
        { label: 'Open', count: 3 },
        { label: 'In Progress', count: 2 },
        { label: 'In Review', count: 2 },
        { label: 'Resolved', count: 3 },
        { label: 'Closed', count: 2 },
      ],
      recentIssues: [
        {
          _id: '507f1f77bcf86cd799439011',
          issueKey: 'DT-101',
          title: 'OAuth refresh race condition',
          status: 'Open',
          priority: 'Critical',
          category: 'Security',
          assignee: 'Elena Rostova',
        },
      ],
      recentActivity: [
        {
          _id: 'act1',
          issueKey: 'DT-101',
          actor: 'Marcus Vance',
          summary: 'Created DT-101 with Critical priority',
          createdAt: new Date().toISOString(),
        },
      ],
    });

    renderWithProviders(<DashboardPage />);

    expect(await screen.findByText('42%')).toBeInTheDocument();
    expect(screen.getByText('OAuth refresh race condition')).toBeInTheDocument();
    expect(screen.getByText('Marcus Vance')).toBeInTheDocument();

    issueService.fetchDashboardStats.mockRejectedValueOnce({
      response: {
        status: 503,
        data: {
          code: 'DB_UNAVAILABLE',
          error: 'MongoDB database is not connected.',
        },
      },
    });

    renderWithProviders(<DashboardPage />);
    expect(
      await screen.findByText('MongoDB Connection Required')
    ).toBeInTheDocument();
  });

  it('loads issues list, hides delete for Developer, and deletes as Admin after confirmation', async () => {
    const user = userEvent.setup();
    const mockIssue = {
      _id: '507f1f77bcf86cd799439012',
      issueKey: 'DT-102',
      title: 'Connection pool exhaustion',
      status: 'Open',
      priority: 'Critical',
      category: 'Database',
      assignee: 'Devon Brooks',
      reporter: 'Priya Nair',
      updatedAt: new Date().toISOString(),
    };

    issueService.fetchIssues.mockResolvedValue({
      issues: [mockIssue],
      pagination: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      filters: { assignees: ['Devon Brooks'] },
    });
    issueService.deleteIssue.mockResolvedValue({
      deletedId: mockIssue._id,
      issueKey: 'DT-102',
    });

    // Developer view should NOT show Delete action
    const devView = renderWithProviders(<IssuesListPage />, {
      initialEntry: '/issues',
      initialAuth: DEVELOPER_AUTH,
    });
    expect(
      await screen.findByText('Connection pool exhaustion')
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Delete DT-102')).not.toBeInTheDocument();
    devView.unmount();

    // Admin view CAN filter and delete
    renderWithProviders(<IssuesListPage />, {
      initialEntry: '/issues',
      initialAuth: ADMIN_AUTH,
    });

    expect(
      await screen.findByText('Connection pool exhaustion')
    ).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText('Filter by status'),
      'Open'
    );
    await waitFor(() => {
      expect(issueService.fetchIssues).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'Open', page: 1 })
      );
    });

    await user.click(screen.getByLabelText('Delete DT-102'));
    expect(await screen.findByText('Delete DT-102?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete Issue' }));
    await waitFor(() => {
      expect(issueService.deleteIssue).toHaveBeenCalledWith(mockIssue._id);
    });
  });

  it('filters issues by priority and category and searches on IssuesListPage', async () => {
    const user = userEvent.setup();
    issueService.fetchIssues.mockResolvedValue({
      issues: [],
      pagination: {
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      filters: { assignees: [] },
    });

    renderWithProviders(<IssuesListPage />, {
      initialEntry: '/issues',
      initialAuth: DEVELOPER_AUTH,
    });
    await screen.findByText('No issues in database');

    await user.selectOptions(
      screen.getByLabelText('Filter by priority'),
      'Critical'
    );
    await user.selectOptions(
      screen.getByLabelText('Filter by category'),
      'Security'
    );
    await user.type(screen.getByLabelText('Search issues'), 'oauth');

    await waitFor(() => {
      expect(issueService.fetchIssues).toHaveBeenCalledWith(
        expect.objectContaining({
          priority: 'Critical',
          category: 'Security',
          search: 'oauth',
          page: 1,
        })
      );
    });

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await waitFor(() => {
      expect(issueService.fetchIssues).toHaveBeenLastCalledWith(
        expect.objectContaining({
          priority: 'All',
          category: 'All',
          search: '',
          page: 1,
        })
      );
    });
  });

  it('validates required fields and uses read-only verified reporter in CreateIssuePage', async () => {
    const user = userEvent.setup();
    issueService.createIssue.mockResolvedValue({
      _id: '507f1f77bcf86cd799439013',
      issueKey: 'DT-103',
      title: 'Search bracket regex crash',
    });

    renderWithProviders(
      <Routes>
        <Route path="/issues/new" element={<CreateIssuePage />} />
        <Route path="/issues/:id" element={<div>Created Issue View</div>} />
      </Routes>,
      { initialEntry: '/issues/new', initialAuth: DEVELOPER_AUTH }
    );

    const reporterInput = screen.getByLabelText(/Reporter/i);
    expect(reporterInput).toHaveValue('Marcus Vance');
    expect(reporterInput).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Create Issue' }));
    expect(
      await screen.findByText('Title must be at least 3 characters.')
    ).toBeInTheDocument();
    expect(issueService.createIssue).not.toHaveBeenCalled();

    await user.type(
      screen.getByLabelText(/Issue Title/i),
      'Search bracket regex crash'
    );
    await user.type(
      screen.getByLabelText(/Description/i),
      'Entering unescaped square brackets crashes search query execution.'
    );

    await user.click(screen.getByRole('button', { name: 'Create Issue' }));

    await waitFor(() => {
      expect(issueService.createIssue).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Search bracket regex crash',
          assignee: 'Unassigned',
        })
      );
    });

    expect(await screen.findByText('Created Issue View')).toBeInTheDocument();
  });

  it('renders IssueDetailsPage and updates issue status without sending client actor', async () => {
    const user = userEvent.setup();
    const issueId = '507f1f77bcf86cd799439014';

    issueService.fetchIssueById.mockResolvedValue({
      issue: {
        _id: issueId,
        issueKey: 'DT-104',
        title: 'Rate limiter returns 500 on failover',
        description: 'Redis timeout throws unhandled error.',
        status: 'Open',
        priority: 'High',
        category: 'Backend',
        assignee: 'Marcus Vance',
        reporter: 'Elena Rostova',
        resolutionNotes: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      activities: [
        {
          _id: 'a1',
          actor: 'Elena Rostova',
          summary: 'Created DT-104',
          createdAt: new Date().toISOString(),
          changes: [],
        },
      ],
    });

    issueService.updateIssueStatus.mockResolvedValue({
      issue: {
        _id: issueId,
        issueKey: 'DT-104',
        title: 'Rate limiter returns 500 on failover',
        description: 'Redis timeout throws unhandled error.',
        status: 'Resolved',
        priority: 'High',
        category: 'Backend',
        assignee: 'Marcus Vance',
        reporter: 'Elena Rostova',
        resolutionNotes: 'Added graceful 429 fallback.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        resolvedAt: new Date().toISOString(),
      },
      activities: [
        {
          _id: 'a2',
          actor: 'Marcus Vance',
          summary: 'Transitioned status from Open to Resolved',
          createdAt: new Date().toISOString(),
          changes: [{ field: 'status', from: 'Open', to: 'Resolved' }],
        },
      ],
    });

    renderWithProviders(
      <Routes>
        <Route path="/issues/:id" element={<IssueDetailsPage />} />
      </Routes>,
      { initialEntry: `/issues/${issueId}`, initialAuth: DEVELOPER_AUTH }
    );

    expect(
      await screen.findByText('Rate limiter returns 500 on failover')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Delete' })
    ).not.toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText('Workflow Status'),
      'Resolved'
    );
    await user.type(
      screen.getByLabelText('Resolution Notes'),
      'Added graceful 429 fallback.'
    );
    await user.click(screen.getByRole('button', { name: 'Apply Status' }));

    await waitFor(() => {
      expect(issueService.updateIssueStatus).toHaveBeenCalledWith(issueId, {
        status: 'Resolved',
        resolutionNotes: 'Added graceful 429 fallback.',
      });
    });

    expect(
      await screen.findByText('Transitioned status from Open to Resolved')
    ).toBeInTheDocument();
  });

  it('allows Admin to manage users and roles on UsersPage', async () => {
    const user = userEvent.setup();
    userService.fetchUsers.mockResolvedValue([
      ADMIN_AUTH.user,
      { ...DEVELOPER_AUTH.user, isActive: true },
    ]);
    userService.updateUser.mockResolvedValue({
      ...DEVELOPER_AUTH.user,
      role: 'Admin',
      isActive: true,
    });

    renderWithProviders(<UsersPage />, {
      initialEntry: '/users',
      initialAuth: ADMIN_AUTH,
    });

    expect(await screen.findByText('Marcus Vance')).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText('Role for Marcus Vance'),
      'Admin'
    );

    await waitFor(() => {
      expect(userService.updateUser).toHaveBeenCalledWith(
        DEVELOPER_AUTH.user._id,
        { role: 'Admin' }
      );
    });
  });

  it('edits an existing issue priority and title in EditIssuePage', async () => {
    const user = userEvent.setup();
    const issueId = '507f1f77bcf86cd799439015';

    issueService.fetchIssueById.mockResolvedValue({
      issue: {
        _id: issueId,
        issueKey: 'DT-105',
        title: 'Old bug title',
        description: 'Detailed description for editing test.',
        status: 'Open',
        priority: 'Medium',
        category: 'Backend',
        assignee: 'Elena Rostova',
        reporter: 'Noah Patel',
        resolutionNotes: '',
      },
      activities: [],
    });

    issueService.updateIssue.mockResolvedValue({
      issue: {
        _id: issueId,
        issueKey: 'DT-105',
        title: 'Updated bug title',
        priority: 'Critical',
      },
      activities: [],
    });

    renderWithProviders(
      <Routes>
        <Route path="/issues/:id/edit" element={<EditIssuePage />} />
        <Route path="/issues/:id" element={<div>Updated Details View</div>} />
      </Routes>,
      { initialEntry: `/issues/${issueId}/edit`, initialAuth: ADMIN_AUTH }
    );

    const titleInput = await screen.findByLabelText(/Issue Title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated bug title');
    await user.selectOptions(screen.getByLabelText(/^Priority$/i), 'Critical');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(issueService.updateIssue).toHaveBeenCalledWith(
        issueId,
        expect.objectContaining({
          title: 'Updated bug title',
          priority: 'Critical',
        })
      );
    });

    expect(await screen.findByText('Updated Details View')).toBeInTheDocument();
  });

  it('renders SettingsPage diagnostics and NotFoundPage fallback', async () => {
    issueService.fetchHealth.mockResolvedValue({
      success: true,
      environment: 'development',
      uptimeSeconds: 120,
      database: { connected: true, state: 'connected', dbName: 'devtrack' },
    });

    renderWithProviders(<SettingsPage />, { initialEntry: '/settings' });
    expect(await screen.findByText('Connected')).toBeInTheDocument();
    expect(screen.getByText('devtrack')).toBeInTheDocument();
    expect(screen.getByText('Elena Rostova (Admin)')).toBeInTheDocument();

    renderWithProviders(<NotFoundPage />, { initialEntry: '/does-not-exist' });
    expect(screen.getByText('Page Not Found')).toBeInTheDocument();
  });
});
