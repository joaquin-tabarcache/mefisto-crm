import React from 'react';
import { Navigate } from 'react-router-dom';
import { useCrmStore } from '../../store/crmStore';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: ('director' | 'manager' | 'admin' | 'rep')[];
  fallbackPath?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  fallbackPath = '/ventas',
}) => {
  const navigate = useNavigate();
  const { activeUser, isInitialized, isLoading } = useCrmStore();

  if (!isInitialized && isLoading) {
    return null;
  }

  if (!activeUser) {
    return <Navigate to={fallbackPath} replace />;
  }

  const hasAccess = allowedRoles.includes(activeUser.role);

  if (!hasAccess) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-[var(--paper)] text-[var(--ink)]">
        <div className="max-w-md w-full bg-[var(--card)] border border-[var(--line)] rounded-xl p-6 shadow-sm text-center">
          <div className="w-12 h-12 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={24} />
          </div>
          <h2 className="text-lg font-bold font-display text-[var(--ink)] mb-2">
            Sección exclusiva para Gerencia
          </h2>
          <p className="text-sm text-[var(--muted)] mb-5">
            Esta vista de capacidad y cuotas de equipo está configurada para roles de Dirección o Gerencia. Tu usuario actual ({activeUser.name}) tiene rol de <span className="font-semibold text-[var(--ink)]">Ventas</span>.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <button
              onClick={() => navigate('/ventas')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[var(--blue)] hover:bg-[var(--blue)]/90 text-white text-sm font-semibold transition"
            >
              <span>Ir a mis ventas</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
