import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthProvider";
import { getApiUrl } from "../utils/api";

const MyJobs = () => {
  const { user } = useContext(AuthContext);
  const [jobs, setJobs] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [analytics, setAnalytics] = useState(null);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(true);
  const itemsPerPage = 4;

  useEffect(() => {
    if (user?.email) {
      setIsLoading(true);
      fetch(getApiUrl(`/myJobs/${user.email}`))
        .then((res) => res.json())
        .then((data) => {
          setJobs(data);
          setIsLoading(false);
        })
        .catch((err) => {
          console.error("Error loading my jobs:", err);
          setIsLoading(false);
        });
    }
  }, [user, searchText]);

  useEffect(() => {
    if (user?.email) {
      setIsAnalyticsLoading(true);
      fetch(getApiUrl(`/recruiter-analytics/${user.email}`))
        .then((res) => res.json())
        .then((data) => {
          setAnalytics(data);
          setIsAnalyticsLoading(false);
        })
        .catch((err) => {
          console.error("Error loading analytics:", err);
          setIsAnalyticsLoading(false);
        });
    }
  }, [user, jobs]);

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  
  // Apply local filtering by search text
  const filteredJobs = jobs.filter(
    (job) =>
      job.jobTitle?.toLowerCase().includes(searchText.toLowerCase()) ||
      job.companyName?.toLowerCase().includes(searchText.toLowerCase())
  );
  
  const currentJobs = filteredJobs.slice(indexOfFirstItem, indexOfLastItem);

  const handleSearch = () => {
    // We already do reactive filtering on line 29 via filteredJobs
    setCurrentPage(1);
  };

  const nextPage = () => {
    if (indexOfLastItem < filteredJobs.length) {
      setCurrentPage(currentPage + 1);
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleDelete = (id) => {
    fetch(getApiUrl(`/job/${id}`), {
      method: "DELETE",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.acknowledged === true) {
          alert("Job Deleted Successfully!!");
          setJobs(jobs.filter((job) => job._id !== id));
        }
      })
      .catch((err) => {
        console.error("Error deleting job:", err);
      });
  };

  return (
    <div className="max-w-screen-2xl container mx-auto xl:px-24 px-4 py-6">
      <div className="my-jobs-container">
        <h1 className="text-center p-4 text-2xl font-bold text-gray-800">All My Jobs</h1>

        {/* Recruiter Analytics Dashboard */}
        {!isAnalyticsLoading && analytics && (
          <div className="mb-10 bg-white border border-gray-100 rounded-2xl p-6 md:p-8 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              📊 Recruiter Analytics Summary
            </h2>
            
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="p-6 bg-blue/5 rounded-2xl border border-blue/10 flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Total Jobs Posted</p>
                  <p className="text-3xl font-extrabold text-blue mt-1">{analytics.totalJobs}</p>
                </div>
                <div className="text-3xl">💼</div>
              </div>

              <div className="p-6 bg-teal-50 rounded-2xl border border-teal-100 flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Total Applications</p>
                  <p className="text-3xl font-extrabold text-teal-600 mt-1">{analytics.totalApplications}</p>
                </div>
                <div className="text-3xl">👥</div>
              </div>

              <div className="p-6 bg-violet-50 rounded-2xl border border-violet-100 flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Shortlist Rate</p>
                  <p className="text-3xl font-extrabold text-violet-700 mt-1">{analytics.shortlistRate}%</p>
                </div>
                <div className="text-3xl">🔥</div>
              </div>
            </div>

            {/* Application Stage Distribution Chart */}
            {analytics.totalApplications > 0 ? (
              <div className="border-t border-gray-100 pt-6">
                <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-4">
                  Application Stage Distribution
                </h3>
                
                {/* Horizontal Stacked Bar */}
                <div className="w-full bg-gray-100 h-5 rounded-full overflow-hidden flex shadow-inner border border-gray-100 mb-6">
                  {analytics.statusBreakdown.Applied > 0 && (
                    <div
                      style={{ width: `${(analytics.statusBreakdown.Applied / analytics.totalApplications) * 100}%` }}
                      className="bg-blue h-full transition-all flex items-center justify-center text-[10px] text-white font-bold"
                      title={`Applied: ${analytics.statusBreakdown.Applied}`}
                    >
                      {Math.round((analytics.statusBreakdown.Applied / analytics.totalApplications) * 100)}%
                    </div>
                  )}
                  {analytics.statusBreakdown.Reviewing > 0 && (
                    <div
                      style={{ width: `${(analytics.statusBreakdown.Reviewing / analytics.totalApplications) * 100}%` }}
                      className="bg-amber-400 h-full transition-all flex items-center justify-center text-[10px] text-gray-900 font-bold"
                      title={`Reviewing: ${analytics.statusBreakdown.Reviewing}`}
                    >
                      {Math.round((analytics.statusBreakdown.Reviewing / analytics.totalApplications) * 100)}%
                    </div>
                  )}
                  {analytics.statusBreakdown.Shortlisted > 0 && (
                    <div
                      style={{ width: `${(analytics.statusBreakdown.Shortlisted / analytics.totalApplications) * 100}%` }}
                      className="bg-emerald-500 h-full transition-all flex items-center justify-center text-[10px] text-white font-bold"
                      title={`Shortlisted: ${analytics.statusBreakdown.Shortlisted}`}
                    >
                      {Math.round((analytics.statusBreakdown.Shortlisted / analytics.totalApplications) * 100)}%
                    </div>
                  )}
                  {analytics.statusBreakdown.Rejected > 0 && (
                    <div
                      style={{ width: `${(analytics.statusBreakdown.Rejected / analytics.totalApplications) * 100}%` }}
                      className="bg-rose-500 h-full transition-all flex items-center justify-center text-[10px] text-white font-bold"
                      title={`Rejected: ${analytics.statusBreakdown.Rejected}`}
                    >
                      {Math.round((analytics.statusBreakdown.Rejected / analytics.totalApplications) * 100)}%
                    </div>
                  )}
                </div>

                {/* Legend */}
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold">
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded bg-blue" />
                    <span className="text-gray-600">Applied ({analytics.statusBreakdown.Applied})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded bg-amber-400" />
                    <span className="text-gray-600">Reviewing ({analytics.statusBreakdown.Reviewing})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded bg-emerald-500" />
                    <span className="text-gray-600">Shortlisted ({analytics.statusBreakdown.Shortlisted})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded bg-rose-500" />
                    <span className="text-gray-600">Rejected ({analytics.statusBreakdown.Rejected})</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="border-t border-gray-100 pt-6 text-center text-sm text-gray-400 italic">
                No application data available to display distribution chart.
              </div>
            )}
          </div>
        )}
        
        <div className="search-box p-2 text-center mb-6">
          <input
            onChange={(e) => setSearchText(e.target.value)}
            type="text"
            placeholder="Search by job title or company..."
            className="py-2 pl-3 border focus:outline-none lg:w-6/12 mb-4 w-full rounded-l border-r-0"
          />
          <button
            onClick={handleSearch}
            className="bg-blue text-white font-semibold px-8 py-2 rounded-r mb-4 hover:bg-blue/90"
          >
            Search
          </button>
        </div>

        {/* table */}
        <section className="py-1 bg-blueGray-50">
          <div className="w-full xl:w-10/12 mb-12 xl:mb-0 px-4 mx-auto mt-5">
            <div className="relative flex flex-col min-w-0 break-words bg-white w-full mb-6 shadow-lg rounded border border-gray-100">
              <div className="rounded-t mb-0 px-4 py-3 border-0">
                <div className="flex md:flex-row gap-4 flex-col items-center">
                  <div className="relative w-full px-4 max-w-full flex-grow flex-1">
                    <h3 className="font-semibold text-lg text-gray-800">
                      Manage Listings
                    </h3>
                  </div>
                  <div className="relative w-full px-4 max-w-full flex-grow flex-1 text-right">
                    <Link
                      to="/post-job"
                      className="bg-blue text-white active:bg-blue/95 text-xs font-bold uppercase px-4 py-2 rounded shadow outline-none focus:outline-none mr-1 mb-1 ease-linear transition-all duration-150 hover:bg-blue/90"
                    >
                      Post A New Job
                    </Link>
                  </div>
                </div>
              </div>

              <div className="block w-full overflow-x-auto">
                <table className="items-center bg-transparent w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="px-6 py-3 text-xs uppercase font-semibold text-left text-gray-500">
                        No.
                      </th>
                      <th className="px-6 py-3 text-xs uppercase font-semibold text-left text-gray-500">
                        Title
                      </th>
                      <th className="px-6 py-3 text-xs uppercase font-semibold text-left text-gray-500">
                        Company Name
                      </th>
                      <th className="px-6 py-3 text-xs uppercase font-semibold text-left text-gray-500">
                        Salary
                      </th>
                      <th className="px-6 py-3 text-xs uppercase font-semibold text-center text-gray-500">
                        Applicants
                      </th>
                      <th className="px-6 py-3 text-xs uppercase font-semibold text-center text-gray-500">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  {isLoading ? (
                    <tbody>
                      <tr>
                        <td colSpan="6" className="text-center py-10 text-gray-500 font-medium">
                          Loading your job listings...
                        </td>
                      </tr>
                    </tbody>
                  ) : filteredJobs.length === 0 ? (
                    <tbody>
                      <tr>
                        <td colSpan="6" className="text-center py-10 text-gray-500 font-medium">
                          No jobs found.
                        </td>
                      </tr>
                    </tbody>
                  ) : (
                    <tbody className="divide-y divide-gray-100">
                      {currentJobs.map((job, index) => (
                        <tr key={job._id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">
                            {indexOfFirstItem + index + 1}
                          </td>
                          <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                            {job.jobTitle}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {job.companyName}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-700">
                            ${job.minPrice} - ${job.maxPrice}k / {job.salaryType}
                          </td>
                          <td className="px-6 py-4 text-center">
                            {job.applicationCount > 0 ? (
                              <Link
                                to={`/job-applications/${job._id}`}
                                className="bg-blue/10 text-blue font-semibold hover:bg-blue hover:text-white px-3 py-1 rounded text-xs transition-all inline-block"
                              >
                                View ({job.applicationCount})
                              </Link>
                            ) : (
                              <span className="text-xs text-gray-400 font-medium bg-gray-50 px-2.5 py-1 rounded">
                                0 Applicants
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="flex justify-center gap-3">
                              <Link
                                to={`/edit-job/${job._id}`}
                                className="bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border border-indigo-200 px-4 py-1.5 rounded text-xs font-semibold transition-all"
                              >
                                Edit
                              </Link>
                              <button
                                onClick={() => handleDelete(job._id)}
                                className="bg-red-50 text-red-700 hover:bg-red-600 hover:text-white border border-red-200 px-4 py-1.5 rounded text-xs font-semibold transition-all"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  )}
                </table>
              </div>
            </div>
          </div>

          {/* pagination */}
          {filteredJobs.length > itemsPerPage && (
            <div className="flex justify-center items-center mt-6 space-x-6">
              <button
                onClick={prevPage}
                disabled={currentPage === 1}
                className={`text-sm font-medium ${
                  currentPage === 1 ? "text-gray-300 cursor-not-allowed" : "text-blue hover:underline"
                }`}
              >
                Previous
              </button>
              <span className="text-sm text-gray-600 font-semibold">
                Page {currentPage} of {Math.ceil(filteredJobs.length / itemsPerPage)}
              </span>
              <button
                onClick={nextPage}
                disabled={indexOfLastItem >= filteredJobs.length}
                className={`text-sm font-medium ${
                  indexOfLastItem >= filteredJobs.length
                    ? "text-gray-300 cursor-not-allowed"
                    : "text-blue hover:underline"
                }`}
              >
                Next
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default MyJobs;
