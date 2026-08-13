import React, { useEffect, useState } from 'react';
import { BookOpen, Clock, MessageCircle, User } from 'lucide-react';
import Navbar from '../components/Navbar';
const Status = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'text-emerald-600 bg-emerald-50 border-emerald-200';
      case 'denied':
        return 'text-rose-600 bg-rose-50 border-rose-200';
      case 'pending':
      default:
        return 'text-amber-600 bg-amber-50 border-amber-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'approved':
        return '✓';
      case 'denied':
        return '×';
      case 'pending':
      default:
        return '⋯';
    }
  };

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const token = localStorage.getItem('token');

        const res = await fetch('http://localhost:5000/api/request/status', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          throw new Error('Failed to fetch request status');
        }

        const data = await res.json();
        setRequests(data.requests);
      } catch (err) {
        console.error(err);
        setError('Failed to load request status.');
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <Navbar username={localStorage.getItem('username') || 'User'} />  
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Request Status</h1>
          <p className="text-gray-600">Track your book request status and updates</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-center">
            <p className="text-rose-600">{error}</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-8 text-center">
            <p className="text-gray-500 text-lg">No requests found in your history.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {requests.map((req, index) => (
              <div
                key={index}
                className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 border border-gray-100 overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-1">{req.bookTitle}</h2>
                      <div className="flex items-center text-gray-600 space-x-4">
                        <div className="flex items-center">
                          <User size={16} className="mr-1" />
                          <span className="text-sm">{req.author}</span>
                        </div>
                        <div className="flex items-center">
                          <Clock size={16} className="mr-1" />
                          <span className="text-sm">{formatDate(req.requestedAt)}</span>
                        </div>
                      </div>
                    </div>
                    <div
                      className={`flex items-center px-4 py-2 rounded-full border ${getStatusColor(
                        req.status
                      )}`}
                    >
                      <span className="text-lg mr-1">{getStatusIcon(req.status)}</span>
                      <span className="font-medium text-sm">{req.status.toUpperCase()}</span>
                    </div>
                  </div>
                  
                  {req.message && (
                    <div className="mt-4 bg-gray-50 rounded-lg p-4">
                      <div className="flex items-start">
                        <MessageCircle size={18} className="text-gray-400 mt-1 mr-2" />
                        <p className="text-gray-700">
                          <span className="font-medium">Message: </span>
                          <span className="italic">{req.message}</span>
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Status;