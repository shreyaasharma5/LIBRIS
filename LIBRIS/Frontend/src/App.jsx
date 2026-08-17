import "./App.css";

import {
  BrowserRouter as Router,
  Routes,
  Route,
} from "react-router-dom";

import Login from "./pages/login";
import Signup from "./pages/signup";
import Home from "./pages/home";
import LibraryDashboard from "./pages/library-dashboard";
import AdminDashboard from "./pages/admin-dashboard";
import LibraryDetails from "./pages/library-details";
import BookDetails from "./pages/book-details";
import Books from "./pages/book";
import Wishlist from "./pages/wishlist";
import History from "./pages/history";
import Status from "./pages/status";
import Profile from "./pages/profile";

function App() {
  return (
    <div>
      <Router>
        <Routes>

          <Route
            path="/"
            element={<Login />}
          />

          <Route
            path="/signup"
            element={<Signup />}
          />

          <Route
            path="/home"
            element={<Home />}
          />

          <Route
            path="/wishlist"
            element={<Wishlist />}
          />

          <Route
            path="/books"
            element={<Books />}
          />

          <Route
            path="/library-dashboard"
            element={<LibraryDashboard />}
          />

          <Route
            path="/admin-dashboard"
            element={<AdminDashboard />}
          />

          <Route
            path="/library/:id"
            element={<LibraryDetails />}
          />

          <Route
            path="/book/:id"
            element={<BookDetails />}
          />

          <Route
            path="/history"
            element={<History />}
          />

          <Route
            path="/status"
            element={<Status />}
          />

          <Route
            path="/profile"
            element={<Profile />}
          />

        </Routes>
      </Router>
    </div>
  );
}

export default App;