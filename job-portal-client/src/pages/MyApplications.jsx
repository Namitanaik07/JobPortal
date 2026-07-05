import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { getApiUrl } from "../utils/api";
import PageHeader from "../components/PageHeader";
import ChatDrawer from "../components/ChatDrawer";

const MyApplications = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatApp, setActiveChatApp] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(true);

  useEffect(() => {
    if (user?.email) {
      setLoading(true);
      fetch(getApiUrl(`/my-applications/${user.email}`))
        .then((res) => res.json())
        .then((data) => {
          setApplications(data);
          setLoading(false);
        })
        .catch((err) => {
          console.error("Error fetching applications:", err);
          setLoading(false);
        });
    }
  }, [user]);

  useEffect(() => {
    if (user?.email) {
      setIsAnalyticsLoading(true);
      fetch(getApiUrl(`/candidate-analytics/${user.email}`))
        .then((res) => res.json())
        .then((data) => {
          setAnalytics(data);
          setIsAnalyticsLoading(false);
        })
        .catch((err) => {
          console.error("Error loading candidate analytics:", err);
          setIsAnalyticsLoading(false);
        });
    }
  }, [user, applications]);

  const getStatusBadge = (status) => {
    switch (status) {
      case "Shortlisted":
        return (
          <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 border border-green-200">
            Shortlisted
          </span>
        );
      case "Rejected":
        return (
          <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800 border border-red-200">
            Rejected
          </span>
        );
      case "Reviewing":
        return (
          <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue/10 text-blue border border-blue/20">
            Reviewing
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800 border border-gray-200">
            Applied
          </span>
        );
    }
  };

  return (
    <div className="max-w-screen-2xl container mx-auto xl:px-24 px-4 py-6">
      <PageHeader title="My Applications" path="Dashboard" />

      {/* Candidate Analytics Dashboard */}
      {!isAnalyticsLoading && analytics && (
        <div className="my-8 bg-white border border-gray-100 rounded-2xl p-6 md:p-8 shadow-sm">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            📈 Your Job Search Dashboard
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {/* Stat Card 1 */}
            <div className="p-5 bg-blue/5 rounded-2xl border border-blue/10 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Total Applications</p>
                <p className="text-2xl font-extrabold text-blue mt-0.5">{analytics.totalApplications}</p>
              </div>
              <div className="text-2xl">📝</div>
            </div>

            {/* Stat Card 2 */}
            <div className="p-5 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Active Interviews</p>
                <p className="text-2xl font-extrabold text-emerald-600 mt-0.5">{analytics.shortlistedCount}</p>
              </div>
              <div className="text-2xl">📹</div>
            </div>

            {/* Stat Card 3 */}
            <div className="p-5 bg-amber-50 rounded-2xl border border-amber-100 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Under Review</p>
                <p className="text-2xl font-extrabold text-amber-600 mt-0.5">{analytics.statusBreakdown.Reviewing}</p>
              </div>
              <div className="text-2xl">⏳</div>
            </div>

            {/* Stat Card 4 */}
            <div className="p-5 bg-rose-50 rounded-2xl border border-rose-100 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Rejected</p>
                <p className="text-2xl font-extrabold text-rose-600 mt-0.5">{analytics.statusBreakdown.Rejected}</p>
              </div>
              <div className="text-2xl">⚠️</div>
            </div>
          </div>
        </div>
      )}

      <div className="my-8">
        <h2 className="text-xl font-bold text-gray-800 mb-6">
          Track Your Job Applications
        </h2>

        {loading ? (
          <div className="flex justify-center items-center py-10">
            <p className="text-gray-500 font-medium">Loading applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-lg border border-dashed border-gray-300">
            <p className="text-gray-600 mb-4 text-lg">You haven&apos;t applied for any jobs yet.</p>
            <Link
              to="/"
              className="bg-blue text-white font-semibold px-6 py-2.5 rounded shadow hover:bg-blue/90"
            >
              Start Searching Jobs
            </Link>
          </div>
        ) : (
          <div className="bg-white shadow-md rounded-lg overflow-hidden border border-gray-100">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Company & Job Title
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Applied Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Resume Link
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {applications.map((app) => (
                    <tr key={app._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <img
                            src={app.companyLogo}
                            alt={app.companyName}
                            className="w-10 h-10 object-contain rounded"
                          />
                          <div>
                            <div className="text-sm font-semibold text-gray-900">
                              {app.jobTitle}
                            </div>
                            <div className="text-xs text-gray-500">
                              {app.companyName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-700">
                          {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : "N/A"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <a
                          href={app.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue hover:underline font-medium"
                        >
                          View Resume
                        </a>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(app.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {app.status === "Shortlisted" ? (
                          <div className="flex gap-2">
                            <a
                              href={`https://meet.jit.si/MernJobPortal-Interview-${app._id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-blue hover:bg-blue/90 text-white font-semibold text-xs px-3 py-1.5 rounded flex items-center gap-1 shadow-md shadow-blue/10 active:scale-95 transition-all"
                            >
                              📹 Join Call
                            </a>
                            <button
                              onClick={() => {
                                setActiveChatApp(app);
                                setIsChatOpen(true);
                              }}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3 py-1.5 rounded flex items-center gap-1 shadow-md shadow-emerald-600/10 active:scale-95 transition-all"
                            >
                              💬 Chat
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs">No actions available</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ChatDrawer
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        applicationId={activeChatApp?._id}
        senderEmail={user?.email}
        senderName={user?.displayName || user?.email?.split("@")[0]}
        chatTitle={activeChatApp ? `Chat with Recruiter` : ""}
      />
    </div>
  );
};

export default MyApplications;
