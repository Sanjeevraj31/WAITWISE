import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { NurseDashboardPage } from './pages/nurse/NurseDashboardPage';
import { NurseRegisterPage } from './pages/nurse/NurseRegisterPage';
import { NurseQueuePage } from './pages/nurse/NurseQueuePage';
import { NursePatientDetailsPage } from './pages/nurse/NursePatientDetailsPage';
import { NurseRequestsPage } from './pages/nurse/NurseRequestsPage';
import { NurseHistoryPage } from './pages/nurse/NurseHistoryPage';
import { PatientTrackingPage } from './pages/patient/PatientTrackingPage';
import { ToastContainer } from './components/common/Toast';

export const App: React.FC = () => {
  return (
    <>
      <Routes>
        {/* Home / Demo Portal */}
        <Route path="/" element={<HomePage />} />

        {/* Nurse Station Routes */}
        <Route path="/nurse" element={<Navigate to="/nurse/dashboard" replace />} />
        <Route path="/nurse/dashboard" element={<NurseDashboardPage />} />
        <Route path="/nurse/register" element={<NurseRegisterPage />} />
        <Route path="/nurse/queue" element={<NurseQueuePage />} />
        <Route path="/nurse/patients/:id" element={<NursePatientDetailsPage />} />
        <Route path="/nurse/requests" element={<NurseRequestsPage />} />
        <Route path="/nurse/history" element={<NurseHistoryPage />} />

        {/* Patient Remote Tracking Route */}
        <Route path="/track/:trackingId" element={<PatientTrackingPage />} />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Floating In-App Toast System */}
      <ToastContainer />
    </>
  );
};

export default App;

