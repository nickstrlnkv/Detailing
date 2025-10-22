import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: string[];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { role } = useAuthStore();

  // Проверяем, имеет ли пользователь доступ к этой странице
  if (!role || !allowedRoles.includes(role)) {
    // Перенаправляем на страницу "Мой профиль" если доступ запрещен
    return <Navigate to="/my-profile" replace />;
  }

  return <>{children}</>;
}
