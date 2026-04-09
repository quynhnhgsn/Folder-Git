import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Gallery from './pages/Gallery';
import Upload from './pages/Upload';
import ArtworkDetail from './pages/ArtworkDetail';
import StyleGuide from './pages/StyleGuide';
import StyleGuideUpload from './pages/StyleGuideUpload';
import GroupReview from './pages/GroupReview';
import Projects from './pages/Projects';
import ProjectSetup from './pages/ProjectSetup';
import ProjectDetail from './pages/ProjectDetail';
import Settings from './pages/Settings';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/projects/new" element={<ProjectSetup />} />
                <Route path="/projects/:id" element={<ProjectDetail />} />
                <Route path="/projects/:id/setup" element={<ProjectSetup />} />
                <Route path="/gallery" element={<Gallery />} />
                <Route path="/upload" element={<Upload />} />
                <Route path="/artwork/:id" element={<ArtworkDetail />} />
                <Route path="/style-guide" element={<StyleGuide />} />
                <Route path="/style-guide/upload" element={<StyleGuideUpload />} />
                <Route path="/review/group/:category" element={<GroupReview />} />
                <Route path="/settings" element={<Settings />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
