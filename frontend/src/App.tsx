import { Route, Routes } from 'react-router';
import { GuestRoute, ProtectedRoute } from './auth/route-guards';
import { AppPage } from './pages/AppPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';

export function App() {
  return (
    <Routes>
      <Route element={<ProtectedRoute />}>
        <Route index element={<AppPage />} />
      </Route>
      <Route element={<GuestRoute />}>
        <Route path="signin" element={<SignInPage />} />
        <Route path="signup" element={<SignUpPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
