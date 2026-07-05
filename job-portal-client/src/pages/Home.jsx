import React, { useEffect, useState } from "react";
import Banner from "../components/Banner";
import Sidebar from "../Sidebar/Sidebar";
import Jobs from "./Jobs";
import Card from "../components/Card";
import Newsletter from "../components/Newsletter";
import { getApiUrl } from "../utils/api";

const Home = () => {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);

    fetch(getApiUrl("/all-jobs"))
      .then((res) => res.json())
      .then((data) => {
        setJobs(data);
        setIsLoading(false);
      });
  }, []);

  // ----------- Search Filter -----------
  const [query, setQuery] = useState("");

  const handleInputChange = (event) => {
    setQuery(event.target.value);
  };

  // SAFE filter — avoids "toLowerCase undefined" error
  const filteredItems = jobs.filter((job) => {
    const title = job?.title?.toLowerCase() || "";
    const jobTitle = job?.jobTitle?.toLowerCase() || "";
    const company = job?.company?.toLowerCase() || "";

    const searchText = query.toLowerCase();

    return (
      title.includes(searchText) ||
      jobTitle.includes(searchText) ||
      company.includes(searchText)
    );
  });

  // ----------- Radio Filtering -----------
  const handleChange = (event) => {
    setSelectedCategory(event.target.value);
  };

  // ------------ Button Filtering -----------
  const handleClick = (event) => {
    setSelectedCategory(event.target.value);
  };

  const calculatePageRange = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return { startIndex, endIndex };
  };

  const nextPage = () => {
    if (currentPage < Math.ceil(filteredItems.length / itemsPerPage)) {
      setCurrentPage(currentPage + 1);
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  // MAIN FILTER FUNCTION — now safe
  const filteredData = (jobs, selected, query) => {
    let filteredJobs = filteredItems;

    // Applying selected filter
    if (selected) {
      filteredJobs = filteredJobs.filter((job) => {
        const loc = job?.jobLocation?.toLowerCase() || "";
        const type = job?.employmentType?.toLowerCase() || "";
        const level = job?.experienceLevel?.toLowerCase() || "";
        const salaryType = job?.salaryType?.toLowerCase() || "";
        const date = job?.postingDate;
        const maxPrice = parseInt(job?.maxPrice) || 0;

        const category = selected.toLowerCase();

        return (
          loc === category ||
          type === category ||
          level === category ||
          salaryType === category ||
          date === selected ||
          maxPrice <= parseInt(selected)
        );
      });
    }

    const { startIndex, endIndex } = calculatePageRange();
    return filteredJobs.slice(startIndex, endIndex).map((data, i) => (
      <Card key={i} data={data} />
    ));
  };

  const result = filteredData(jobs, selectedCategory, query);

  return (
    <div>
      <Banner query={query} handleInputChange={handleInputChange} />

      <div className="bg-[#FAFAFA] md:grid grid-cols-4 gap-8 lg:px-24 px-4 py-12">
        <div className="bg-white p-4 rounded">
          <Sidebar handleChange={handleChange} handleClick={handleClick} />
        </div>

        <div className="col-span-2 bg-white p-4 rounded">
          {isLoading ? (
            <p className="font-medium">Loading...</p>
          ) : result.length > 0 ? (
            <Jobs result={result} />
          ) : (
            <>
              <h3 className="text-lg font-bold mb-2">{result.length} Jobs</h3>
              <p>No data found</p>
            </>
          )}

          {result.length > 0 && (
            <div className="flex justify-center mt-4 space-x-8">
              <button
                onClick={prevPage}
                disabled={currentPage === 1}
                className="hover:underline"
              >
                Previous
              </button>

              <span className="mx-2">
                Page {currentPage} of{" "}
                {Math.ceil(filteredItems.length / itemsPerPage)}
              </span>

              <button
                onClick={nextPage}
                disabled={
                  currentPage === Math.ceil(filteredItems.length / itemsPerPage)
                }
                className="hover:underline"
              >
                Next
              </button>
            </div>
          )}
        </div>

        <div className="bg-white p-4 rounded">
          <Newsletter />
        </div>
      </div>
    </div>
  );
};

export default Home;
