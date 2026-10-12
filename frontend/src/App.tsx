import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import Overview from './pages/Overview';
import Login from './pages/Login';
import Register from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';

import MyFiles from './pages/MyFiles';
import Recent from './pages/Recent';
import Favorites from './pages/Favorites';
import Shared from './pages/Shared';
import Trash from './pages/Trash';
import Search from './pages/Search';
import Storage from './pages/Storage';
import Settings from './pages/Settings';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<DashboardLayout />}>
            <Route index element={<Overview />} />
            <Route path="files" element={<MyFiles />} />
            <Route path="recent" element={<Recent />} />
            <Route path="favorites" element={<Favorites />} />
            <Route path="shared" element={<Shared />} />
            <Route path="trash" element={<Trash />} />
            <Route path="search" element={<Search />} />
            <Route path="storage" element={<Storage />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
