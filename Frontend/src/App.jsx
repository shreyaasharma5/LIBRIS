import "./App.css";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/login";
import Signup from "./pages/signup";
import Onboarding from "./pages/onboarding";
import Home from "./pages/home";
import LibraryDashboard from "./pages/library-dashboard";
import AdminDashboard from "./pages/admin-dashboard";
import LibraryDetails from "./pages/library-details";
import BookDetails from "./pages/book-details";
import Books from "./pages/book";
import Profile from "./pages/profile";
import Reader from "./pages/reader";
import BookUnavailable from "./pages/book-unavailable";
import Explore from "./pages/explore";
import SmartReading from "./pages/smart-reading";
import LearningPaths from "./pages/learning-paths";
import Journey from "./pages/journey";
import MyLibrary from "./pages/my-library";
import NotFound from "./pages/not-found";

function App() {
  return (
    <div>
      <Router>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Student onboarding */}
          <Route path="/onboarding" element={<Onboarding />} />

          <Route path="/home" element={<Home />} />
          <Route path="/explore" element={<Explore />} />

          <Route
            path="/wishlist"
            element={<Navigate to="/my-library?tab=saved" replace />}
          />

          <Route path="/books" element={<Books />} />
          <Route path="/library-dashboard" element={<LibraryDashboard />} />
          <Route path="/admin-dashboard" element={<AdminDashboard />} />

          <Route path="/library/:id" element={<LibraryDetails />} />
          <Route path="/book/:id" element={<BookDetails />} />
          <Route path="/reader/:id" element={<Reader />} />
          <Route path="/smart-reading" element={<Navigate to="/journey#smart-reading" replace />} />
          <Route path="/smart-reading/:id" element={<SmartReading />} />

          <Route path="/learning-paths" element={<LearningPaths />} />
          <Route path="/journey" element={<Journey />} />
          <Route path="/my-library" element={<MyLibrary />} />

          <Route path="/book-unavailable" element={<BookUnavailable />} />

          <Route
            path="/history"
            element={<Navigate to="/my-library?tab=history" replace />}
          />

          <Route
            path="/status"
            element={<Navigate to="/my-library?tab=borrowing" replace />}
          />

          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </div>
  );
}

export default App;
