import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getApiUrl } from "../utils/api";
import PageHeader from "../components/PageHeader";
import Swal from "sweetalert2";
import { useAuth } from "../context/AuthProvider";
import ChatDrawer from "../components/ChatDrawer";

const JobApplications = () => {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatApp, setActiveChatApp] = useState(null);

  useEffect(() => {
    setLoading(true);
    
    // Fetch Job details
    fetch(getApiUrl(`/all-jobs/${id}`))
      .then((res) => res.json())
      .then((data) => setJob(data))
      .catch((err) => console.error("Error fetching job details:", err));

    // Fetch applications for this job
    fetch(getApiUrl(`/job-applications/${id}`))
      .then((res) => res.json())
      .then((data) => {
        setApplications(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching job applications:", err);
        setLoading(false);
      });
  }, [id]);

  const handleStatusChange = (appId, newStatus) => {
    fetch(getApiUrl(`/application-status/${appId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.modifiedCount > 0) {
          Swal.fire({
            title: "Updated!",
            text: `Application status changed to ${newStatus}.`,
            icon: "success",
            timer: 1500,
            showConfirmButton: false,
          });
          // Update status locally
          setApplications(
            applications.map((app) =>
              app._id === appId ? { ...app, status: newStatus } : app
            )
          );
        } else {
          Swal.fire("Error", "Could not update status. Please try again.", "error");
        }
      })
      .catch((err) => {
        console.error("Error updating status:", err);
        Swal.fire("Error", "Server error. Please try again.", "error");
      });
  };

  return (
    <div className="max-w-screen-2xl container mx-auto xl:px-24 px-4 py-6">
      <PageHeader title={job ? `${job.jobTitle} - Applicants` : "Job Applicants"} path="Recruiter Dashboard" />

      <div className="my-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              Manage Candidates
            </h2>
            {job && <p className="text-sm text-gray-500 mt-1">Company: {job.companyName}</p>}
          </div>
          <button
            onClick={() => navigate("/my-job")}
            className="text-sm bg-gray-100 hover:bg-gray-200 border border-gray-300 font-semibold px-4 py-2 rounded"
          >
            Back to My Jobs
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-10">
            <p className="text-gray-500 font-medium">Loading applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-lg border border-dashed border-gray-300">
            <p className="text-gray-600 mb-2 text-lg">No one has applied for this job listing yet.</p>
            <p className="text-sm text-gray-400">Applications will appear here once candidates submit their profiles.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {applications.map((app) => (
              <div
                key={app._id}
                className="bg-white rounded-lg shadow-md border border-gray-100 p-6 flex flex-col justify-between transition-all hover:shadow-lg"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 flex-wrap">
                        <span>{app.applicantName}</span>
                        {typeof app.matchScore === "number" && (
                          <span
                            className={`inline-flex items-center text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border shadow-sm ${
                              app.matchScore >= 90
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : app.matchScore >= 70
                                ? "bg-teal-50 text-teal-700 border-teal-200"
                                : app.matchScore >= 50
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-orange-50 text-orange-700 border-orange-200"
                            }`}
                          >
                            🤖 {app.matchScore}% - {
                              app.matchScore >= 90
                                ? "Excellent Match"
                                : app.matchScore >= 70
                                ? "Good Match"
                                : app.matchScore >= 50
                                ? "Fair Match"
                                : "Low Match"
                            }
                          </span>
                        )}
                      </h3>
                      <p className="text-sm text-gray-500 mt-0.5">{app.applicantEmail}</p>
                    </div>
                    <span className="text-xs text-gray-400">
                      Applied: {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : "N/A"}
                    </span>
                  </div>

                  <div className="my-4 border-t border-b border-gray-100 py-3">
                    <h4 className="text-xs font-semibold uppercase text-gray-400 tracking-wider mb-1.5">
                      Cover Letter / Notes
                    </h4>
                    <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 p-3 rounded italic">
                      &quot;{app.coverLetter || "No cover letter provided."}&quot;
                    </p>
                  </div>

                  {/* Skills Match Breakdown */}
                  {((app.matchedSkills && app.matchedSkills.length > 0) || 
                    (app.missingSkills && app.missingSkills.length > 0)) && (
                    <div className="mb-4 py-2 border-b border-gray-100">
                      <h4 className="text-[10px] font-bold uppercase text-gray-400 tracking-wider mb-2 flex items-center gap-1">
                        <span>🤖 AI Skills Matching Analysis</span>
                      </h4>
                      <div className="flex flex-wrap gap-1.5 items-center">
                        {app.matchedSkills.map((skill, index) => (
                          <span
                            key={`matched-${index}`}
                            className="bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] px-2.5 py-1 rounded font-semibold flex items-center gap-1"
                          >
                            ✓ {skill}
                          </span>
                        ))}
                        {app.missingSkills.map((skill, index) => (
                          <span
                            key={`missing-${index}`}
                            className="bg-red-50/50 text-red-600 border border-red-100 text-[10px] px-2.5 py-1 rounded font-semibold flex items-center gap-1"
                          >
                            ✗ {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {app.status === "Shortlisted" && (
                    <div className="mb-4 bg-blue/5 border border-blue/10 rounded-xl p-4">
                      <h4 className="text-xs font-bold uppercase text-blue tracking-wider mb-2 flex items-center gap-1.5">
                        <span>🤝 Connect Hub (Candidate Shortlisted)</span>
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {/* Instant Call */}
                        <a
                          href={`https://meet.jit.si/MernJobPortal-Interview-${app._id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-blue hover:bg-blue/90 text-white font-semibold text-xs px-3.5 py-2 rounded-lg flex items-center gap-1 shadow-md shadow-blue/10 active:scale-95 transition-all"
                        >
                          📹 Take Virtual Call
                        </a>

                        {/* Portal Chat */}
                        <button
                          onClick={() => {
                            setActiveChatApp(app);
                            setIsChatOpen(true);
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3.5 py-2 rounded-lg flex items-center gap-1 shadow-md shadow-emerald-600/10 active:scale-95 transition-all"
                        >
                          💬 Chat in Portal
                        </button>

                        {/* Redirect WhatsApp */}
                        <a
                          href={`https://wa.me/?text=Hello%20${encodeURIComponent(app.applicantName)},%20congratulations%20on%20getting%20shortlisted%20for%20${encodeURIComponent(app.jobTitle || job?.jobTitle || "")}!`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-emerald-500/10 hover:bg-emerald-500 hover:text-white border border-emerald-500/20 text-emerald-600 font-semibold text-xs px-3.5 py-2 rounded-lg flex items-center gap-1 active:scale-95 transition-all"
                        >
                          📞 WhatsApp
                        </a>

                        {/* Redirect Email */}
                        <a
                          href={`mailto:${app.applicantEmail}?subject=Interview%20Shortlist%20-%20${encodeURIComponent(app.jobTitle || job?.jobTitle || "")}&body=Hello%20${encodeURIComponent(app.applicantName)},%20you%20have%20been%20shortlisted!`}
                          className="bg-violet-50 hover:bg-violet-600 hover:text-white border border-violet-200 text-violet-700 font-semibold text-xs px-3.5 py-2 rounded-lg flex items-center gap-1 active:scale-95 transition-all"
                        >
                          ✉️ Send Email
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
                  <a
                    href={app.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-blue/5 text-blue text-center border border-blue/20 hover:bg-blue hover:text-white transition-all font-semibold text-sm px-4 py-2 rounded"
                  >
                    View Candidate Resume
                  </a>

                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-gray-500 uppercase">
                      Status:
                    </label>
                    <select
                      value={app.status || "Applied"}
                      onChange={(e) => handleStatusChange(app._id, e.target.value)}
                      className="border border-gray-300 rounded px-2.5 py-1.5 text-sm text-gray-700 focus:outline-none focus:border-blue bg-white"
                    >
                      <option value="Applied">Applied</option>
                      <option value="Reviewing">Reviewing</option>
                      <option value="Shortlisted">Shortlisted</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ChatDrawer
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        applicationId={activeChatApp?._id}
        senderEmail={user?.email}
        senderName={user?.displayName || user?.email?.split("@")[0]}
        chatTitle={activeChatApp ? `Chat with ${activeChatApp.applicantName}` : ""}
      />
    </div>
  );
};

export default JobApplications;
