import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

vi.mock('../services/repository', () => ({
  crmRepo: {
    getTenants: vi.fn().mockResolvedValue([]),
    getActiveTenant: vi.fn().mockResolvedValue({ id: 'ten_test', name: 'Test Tenant' }),
    getUsers: vi.fn().mockResolvedValue([]),
    getActiveUser: vi.fn().mockResolvedValue({ id: 'usr_director', name: 'Director', role: 'director' }),
    getStages: vi.fn().mockResolvedValue([]),
    getDeals: vi.fn().mockResolvedValue([]),
    getAccounts: vi.fn().mockResolvedValue([]),
    getContacts: vi.fn().mockResolvedValue([]),
    getTasks: vi.fn().mockResolvedValue([]),
    getInteractions: vi.fn().mockResolvedValue([]),
    getPlaybooks: vi.fn().mockResolvedValue([]),
    getTemplates: vi.fn().mockResolvedValue([]),
    getProducts: vi.fn().mockResolvedValue([]),
  },
}));

import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { useCrmStore } from '../store/crmStore';

describe('FASE 1b - Rutas y Protección por Rol', () => {
  it('permite acceso a /equipo si el usuario tiene rol director o manager', () => {
    useCrmStore.setState({
      isInitialized: true,
      isLoading: false,
      activeUser: {
        id: 'usr_director',
        tenantId: 'ten_test',
        name: 'Gonzalo Director',
        email: 'gonzalo@test.com',
        avatar: 'GD',
        role: 'director',
        title: 'Director Comercial',
        quotaMonthly: 200000,
        maxActiveDeals: 15,
        availableHoursPerWeek: 40,
      },
    });

    render(
      <MemoryRouter initialEntries={['/equipo']}>
        <Routes>
          <Route
            path="/equipo"
            element={
              <ProtectedRoute allowedRoles={['director', 'manager', 'admin']}>
                <div data-testid="equipo-view">Vista de Capacidad y Metas</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('equipo-view')).toBeDefined();
  });

  it('bloquea acceso a /equipo si el usuario tiene rol rep y muestra advertencia informativa', () => {
    useCrmStore.setState({
      isInitialized: true,
      isLoading: false,
      activeUser: {
        id: 'usr_rep',
        tenantId: 'ten_test',
        name: 'Vendedor Rep',
        email: 'rep@test.com',
        avatar: 'VR',
        role: 'rep',
        title: 'Ejecutivo de Cuentas',
        quotaMonthly: 80000,
        maxActiveDeals: 10,
        availableHoursPerWeek: 40,
      },
    });

    render(
      <MemoryRouter initialEntries={['/equipo']}>
        <Routes>
          <Route
            path="/equipo"
            element={
              <ProtectedRoute allowedRoles={['director', 'manager', 'admin']}>
                <div data-testid="equipo-view">Vista de Capacidad y Metas</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByTestId('equipo-view')).toBeNull();
    expect(screen.getByText(/Sección exclusiva para Gerencia/i)).toBeDefined();
  });
});
