import React, { useState, useEffect } from "react";
import axios from "axios";
import { PlusCircle, BookOpen, UserPlus, CheckCircle, AlertTriangle, LogOut, LayoutDashboard } from "lucide-react";
import { useNavigate } from "react-router-dom";

const AdminDashboard = () => {
  const [section, setSection] = useState("dashboard");
  const [libraries, setLibraries] = useState([]);
  const [formData, setFormData] = useState({
    name: "",
    location: "",
    contactNumber: "",
    librarianName: "",
    librarianEmail: "",
    password: "",
  });

  const [alert, setAlert] = useState({ type: "", message: "" });
  const navigate = useNavigate();

  
  const fetchLibraries = async () => {
    try {
      const response = await axios.get("http://localhost:5000/api/libraries");
  
      
      if (response.data.success && response.data.libraries) {
        setLibraries(response.data.libraries);
      } else {
        setLibraries([]);
      }
    } catch (error) {
      console.error("Error fetching libraries:", error.message);
      setLibraries([]);
    }
  };

  useEffect(() => {
    fetchLibraries();
  }, []);

  
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token= localStorage.getItem("token");
      if (!token) {
        setAlert({ type: "error", message: "Unauthorized! Please login again." });
        return;
      }
      const response = await axios.post("http://localhost:5000/api/admin/add-library", {
        name: formData.name,
        location: formData.location,
        contactNumber: formData.contactNumber,
        librarian: {
          name: formData.librarianName,
          email: formData.librarianEmail,
          password: formData.password,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`, 
        },  
      }
    );
      setAlert({ type: "success", message: response.data.message });
      fetchLibraries();
      setFormData({
        name: "",
        location: "",
        contactNumber: "",
        librarianName: "",
        librarianEmail: "",
        password: "",
      });
    } catch (error) {
      setAlert({
        type: "error",
        message: error.response?.data?.message || "Failed to add library",
      });
    }
  };

  
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  return (
    <div className="h-screen w-full flex bg-gray-100">
      <aside className="w-64 bg-white shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Admin Panel</h2>
        <nav className="space-y-4">
          <button
            onClick={() => setSection("dashboard")}
            className={`flex items-center space-x-2 text-sm ${
              section === "dashboard" ? "text-blue-600 font-bold" : "text-gray-700"
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Dashboard</span>
          </button>
          <button
            onClick={() => setSection("addLibrary")}
            className={`flex items-center space-x-2 text-sm ${
              section === "addLibrary" ? "text-blue-600 font-bold" : "text-gray-700"
            }`}
          >
            <PlusCircle className="w-5 h-5" />
            <span>Add Library</span>
          </button>
          <button
            onClick={() => setSection("manageLibraries")}
            className={`flex items-center space-x-2 text-sm ${
              section === "manageLibraries" ? "text-blue-600 font-bold" : "text-gray-700"
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span>Manage Libraries</span>
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center space-x-2 text-sm text-red-600"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </nav>
      </aside>

  
      <div className="flex-1 p-8 overflow-y-auto">
        {alert.message && (
          <div
            className={`p-4 mb-4 text-sm rounded-lg ${
              alert.type === "success"
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {alert.type === "success" ? (
              <CheckCircle className="inline w-5 h-5 mr-2" />
            ) : (
              <AlertTriangle className="inline w-5 h-5 mr-2" />
            )}
            {alert.message}
          </div>
        )}

        
        {section === "dashboard" && (
          <>
            <h1 className="text-3xl font-bold text-gray-900 mb-6">Dashboard</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {libraries.length > 0 ? (
                libraries.map((library) => (
                  <div
                    key={library._id}
                    className="bg-white shadow-lg rounded-lg p-6 space-y-4"
                  >
                    <h3 className="text-lg font-bold">{library.name}</h3>
                    <p className="text-sm text-gray-600">
                      Location: {library.location}
                    </p>
                    <p className="text-sm text-gray-600">
                      Contact: {library.contactNumber}
                    </p>
                    {library.librarian?.length > 0 ? (
                      <p className="text-sm text-green-600">
                        Assigned Librarian: {library.librarian[0].name} (
                        {library.librarian[0].email})
                      </p>
                    ) : (
                      <p className="text-sm text-red-600">No librarian assigned</p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-gray-500">No libraries found.</p>
              )}
            </div>
          </>
        )}

        {section === "addLibrary" && (
          <>
            <h1 className="text-3xl font-bold text-gray-900 mb-6">
              Add Library & Assign Librarian
            </h1>
            <form
              onSubmit={handleSubmit}
              className="bg-white shadow-lg rounded-lg p-6 space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Library Name"
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Location"
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
                <input
                  type="text"
                  name="contactNumber"
                  value={formData.contactNumber}
                  onChange={handleChange}
                  placeholder="Contact Number"
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
                <input
                  type="text"
                  name="librarianName"
                  value={formData.librarianName}
                  onChange={handleChange}
                  placeholder="Librarian Name"
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
                <input
                  type="email"
                  name="librarianEmail"
                  value={formData.librarianEmail}
                  onChange={handleChange}
                  placeholder="Librarian Email"
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Librarian Password"
                  className="w-full px-4 py-2 border rounded-lg"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700"
              >
                Add Library
              </button>
            </form>
          </>
        )}

        {section === "manageLibraries" && (
          <>
            <h1 className="text-3xl font-bold text-gray-900 mb-6">
              Manage Libraries
            </h1>
            {libraries.length > 0 ? (
              <ul className="space-y-4">
                {libraries.map((library) => (
                  <li
                    key={library._id}
                    className="bg-white shadow-lg rounded-lg p-6 space-y-2"
                  >
                    <h3 className="text-lg font-bold">{library.name}</h3>
                    <p className="text-sm text-gray-600">
                      Location: {library.location}
                    </p>
                    <p className="text-sm text-gray-600">
                      Contact: {library.contactNumber}
                    </p>
                    {library.librarian?.length > 0 ? (
                      <p className="text-sm text-green-600">
                        Assigned Librarian: {library.librarian[0].name} (
                        {library.librarian[0].email})
                      </p>
                    ) : (
                      <p className="text-sm text-red-600">No librarian assigned</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500">No libraries found.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
