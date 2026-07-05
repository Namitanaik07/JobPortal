import React, { useEffect, useState } from "react";
import PageHeader from "../components/PageHeader";
import { useParams, useNavigate } from "react-router-dom";
import { FaBriefcase } from "react-icons/fa6";
import { FiMapPin, FiClock, FiDollarSign, FiCalendar } from "react-icons/fi";
import Swal from "sweetalert2";
import { useAuth } from "../context/AuthProvider";
import { getApiUrl } from "../utils/api";

const JobDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, userRole } = useAuth();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  // Application Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [applicantName, setApplicantName] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [hasApplied, setHasApplied] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(getApiUrl(`/all-jobs/${id}`))
      .then((res) => {
        if (!res.ok) throw new Error("Job not found");
        return res.json();
      })
      .then((data) => {
        setJob(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    if (user) {
      setApplicantName(user.displayName || user.email.split("@")[0]);
    }
  }, [user]);

  useEffect(() => {
    if (user?.email && id) {
      fetch(getApiUrl(`/my-applications/${user.email}`))
        .then((res) => res.json())
        .then((data) => {
          const applied = data.some((app) => app.jobId === id);
          setHasApplied(applied);
        })
        .catch((err) => {
          console.error("Error checking application status:", err);
        });
    } else {
      setHasApplied(false);
    }
  }, [user, id]);

  const handleApplyClick = () => {
    if (!user) {
      Swal.fire({
        title: "Please Log In",
        text: "You must be signed in as a Job Seeker to apply for this job.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#3575E2",
        confirmButtonText: "Go to Login",
      }).then((result) => {
        if (result.isConfirmed) {
          navigate("/login");
        }
      });
      return;
    }

    if (userRole === "Recruiter") {
      Swal.fire("Access Denied", "Recruiters cannot apply for jobs.", "error");
      return;
    }

    setIsModalOpen(true);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();

    const applicationData = {
      jobId: id,
      jobTitle: job.jobTitle,
      companyName: job.companyName,
      companyLogo: job.companyLogo,
      applicantEmail: user.email,
      applicantName,
      resumeUrl,
      coverLetter,
    };

    fetch(getApiUrl("/apply-job"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(applicationData),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.insertedId) {
          Swal.fire("Success!", "Your application has been submitted successfully.", "success");
          setIsModalOpen(false);
          setResumeUrl("");
          setCoverLetter("");
          setHasApplied(true);
        } else {
          Swal.fire("Error", "Something went wrong. Please try again.", "error");
        }
      })
      .catch((err) => {
        console.error(err);
        Swal.fire("Error", "Server error. Please try again later.", "error");
      });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-xl font-medium">Loading Job Details...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="max-w-screen-2xl container mx-auto xl:px-24 px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-red-600">Job Not Found</h2>
        <button
          onClick={() => navigate("/")}
          className="mt-4 bg-blue text-white px-6 py-2 rounded"
        >
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-screen-2xl container mx-auto xl:px-24 px-4 py-6">
      <PageHeader title={job.jobTitle} path={"Job Details"} />

      <div className="mt-10 bg-white shadow-md rounded-lg p-6 md:p-10 border border-gray-100">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-gray-100">
          <div className="flex gap-4 items-center">
            <img src={job.companyLogo} alt={job.companyName} className="w-20 h-20 object-contain" />
            <div>
              <h4 className="text-lg text-primary/80 font-medium">{job.companyName}</h4>
              <h2 className="text-2xl font-bold text-gray-900 mt-1">{job.jobTitle}</h2>
              <p className="text-xs text-primary/50 mt-1">Posted on: {job.postingDate || "N/A"}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            {userRole === "Recruiter" ? (
              <span className="bg-indigo-50 text-indigo-700 px-6 py-2.5 rounded font-semibold text-center border border-indigo-200">
                Logged in as Recruiter
              </span>
            ) : hasApplied ? (
              <button
                className="bg-gray-400 cursor-not-allowed px-8 py-3 text-white font-semibold rounded w-full sm:w-auto shadow-md shadow-gray-400/20"
                disabled
              >
                Applied
              </button>
            ) : job?.isLimitReached ? (
              <button
                className="bg-red-400 cursor-not-allowed px-8 py-3 text-white font-semibold rounded w-full sm:w-auto shadow-md shadow-red-400/20"
                disabled
              >
                Limit Reached
              </button>
            ) : (
              <button
                className="bg-blue hover:bg-blue/90 px-8 py-3 text-white font-semibold rounded transition-all w-full sm:w-auto shadow-md shadow-blue/20"
                onClick={handleApplyClick}
              >
                Apply Now
              </button>
            )}
          </div>
        </div>

        {/* Job Metadata Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-8 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue/5 text-blue rounded-full">
              <FiMapPin className="text-xl" />
            </div>
            <div>
              <p className="text-xs text-primary/60">Location</p>
              <p className="font-semibold text-sm md:text-base text-gray-800">{job.jobLocation}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue/5 text-blue rounded-full">
              <FaBriefcase className="text-xl" />
            </div>
            <div>
              <p className="text-xs text-primary/60">Job Type</p>
              <p className="font-semibold text-sm md:text-base text-gray-800">{job.employmentType}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue/5 text-blue rounded-full">
              <FiDollarSign className="text-xl" />
            </div>
            <div>
              <p className="text-xs text-primary/60">Salary Range</p>
              <p className="font-semibold text-sm md:text-base text-gray-800">
                ${job.minPrice} - ${job.maxPrice}k / {job.salaryType}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue/5 text-blue rounded-full">
              <FiClock className="text-xl" />
            </div>
            <div>
              <p className="text-xs text-primary/60">Experience</p>
              <p className="font-semibold text-sm md:text-base text-gray-800">{job.experienceLevel}</p>
            </div>
          </div>
        </div>

        {/* Description & Detailed Content */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Job Description</h3>
              <p className="text-primary/80 leading-relaxed whitespace-pre-line">
                {job.description || "No description provided by the recruiter."}
              </p>
            </div>

            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Required Skills</h3>
              <div className="flex flex-wrap gap-2">
                {job.skills && job.skills.length > 0 ? (
                  job.skills.map((skill, index) => (
                    <span
                      key={index}
                      className="bg-blue/5 text-blue text-xs font-semibold px-3 py-1.5 rounded"
                    >
                      {skill.label || skill.value || skill}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-primary/60">No specific skill set listed.</span>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar / Additional Info */}
          <div className="bg-[#FAFAFA] p-6 rounded-lg border border-gray-100 h-fit space-y-6">
            <h4 className="text-lg font-bold text-gray-900 border-b border-gray-200 pb-3">
              Application Details
            </h4>
            
            <div className="space-y-4">
              <div>
                <h5 className="font-semibold text-sm text-gray-700">Company Website</h5>
                <p className="text-sm text-blue hover:underline cursor-pointer mt-0.5">
                  https://www.{job.companyName.toLowerCase().replace(/\s+/g, "")}.com
                </p>
              </div>

              <div>
                <h5 className="font-semibold text-sm text-gray-700">Salary Type</h5>
                <p className="text-sm text-primary/80 mt-0.5">{job.salaryType || "Negotiable"}</p>
              </div>

              <div>
                <h5 className="font-semibold text-sm text-gray-700">Industry</h5>
                <p className="text-sm text-primary/80 mt-0.5">Software Engineering / IT</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Application Form Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 p-4 transition-opacity duration-300">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6 md:p-8 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">Apply for this Job</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl font-semibold leading-none focus:outline-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-gray-700 focus:outline-none focus:border-blue"
                  placeholder="John Doe"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={user?.email || ""}
                  className="w-full border border-gray-200 rounded px-3 py-2 text-gray-500 bg-gray-50 cursor-not-allowed focus:outline-none"
                  readOnly
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Resume / CV Link (URL)
                </label>
                <input
                  type="url"
                  value={resumeUrl}
                  onChange={(e) => setResumeUrl(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-gray-700 focus:outline-none focus:border-blue"
                  placeholder="https://myresume.com/cv.pdf"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Cover Letter / Note
                </label>
                <textarea
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-gray-700 focus:outline-none focus:border-blue"
                  rows={4}
                  placeholder="Explain why you are a good fit..."
                  required
                />
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue text-white rounded font-semibold hover:bg-blue/90 shadow-md shadow-blue/10"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobDetails;
