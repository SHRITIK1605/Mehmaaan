import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { useStore } from "./store";
import { HostShell } from "./pages/HostShell";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { PropertiesPage, PropertyEditorPage } from "./pages/PropertiesPage";
import { BookingFormPage, BookingsPage } from "./pages/BookingsPage";
import { BookingDetailPage } from "./pages/BookingDetailPage";
import { MessagesPage } from "./pages/MessagesPage";
import { FormBuilderPage } from "./pages/FormBuilderPage";
import { GuestCheckinPage } from "./pages/GuestCheckinPage";
import { LandingPage } from "./pages/LandingPage";
import { DemoPage } from "./pages/DemoPage";
import { DataPolicyPage } from "./pages/DataPolicyPage";
import { FaqPage } from "./pages/FaqPage";

import { AccountPage, AuthCallbackPage } from "./pages/AccountPage";
import { WorkspacesPage, JoinWorkspacePage } from "./pages/WorkspacesPage";

function PropertyRoute() {
  const { id } = useParams();
  return <PropertyEditorPage key={id ?? "new"} />;
}

function BookingRoute() {
  const { id } = useParams();
  return <BookingFormPage key={id ?? "new"} />;
}

function Private({ children }: { children: React.ReactNode }) {
  const { loggedIn } = useStore();
  if (!loggedIn) return <Navigate to="/sign-in" replace />;
  return children;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/demo" element={<DemoPage />} />
      <Route path="/early-access" element={<DemoPage />} />
      <Route path="/your-data" element={<DataPolicyPage />} />
      <Route path="/faq" element={<FaqPage />} />
      <Route path="/privacy" element={<Navigate to="/your-data" replace />} />
      <Route path="/account" element={<AccountPage />} />
      <Route path="/account/recover" element={<AccountPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/workspaces" element={<WorkspacesPage />} />
      <Route path="/workspaces/:workspace" element={<WorkspacesPage />} />
      <Route path="/join" element={<JoinWorkspacePage />} />
      <Route path="/sign-in" element={<LoginPage />} />
      <Route path="/checkin/:token" element={<GuestCheckinPage />} />
      <Route
        path="/app"
        element={
          <Private>
            <HostShell />
          </Private>
        }
      >
        <Route index element={<Navigate to="bookings" replace />} />
        <Route path="today" element={<DashboardPage />} />
        <Route path="properties" element={<PropertiesPage />} />
        <Route path="properties/new" element={<PropertyRoute />} />
        <Route path="properties/:id" element={<PropertyRoute />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="bookings/new" element={<BookingRoute />} />
        <Route path="bookings/:id" element={<BookingDetailPage />} />
        <Route path="bookings/:id/edit" element={<BookingRoute />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="form" element={<FormBuilderPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
