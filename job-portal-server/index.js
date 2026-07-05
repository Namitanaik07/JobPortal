const express = require('express');
const app = express();
const cors = require('cors');
const path = require('path');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

const port = process.env.PORT || 5000;

app.use(express.json());
app.use(
  cors({
    origin: "*",
    credentials: true,
  })
);

//  USE MONGO_URL FROM .env
const uri = process.env.MONGO_URL;

//  NEW MongoClient (Correct configuration)
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: false,
    deprecationErrors: false,
  },
});

async function run() {
  try {
    //  Connect to MongoDB
    await client.connect();
    console.log("Connected to MongoDB successfully!");

    const db = client.db("jobportal");
    const jobsCollection = db.collection("demoJobs");
    const userProfilesCollection = db.collection("userProfiles");
    const applicationsCollection = db.collection("applications");
    const messagesCollection = db.collection("messages");

    // Create Index
    await jobsCollection.createIndex(
      { title: 1, category: 1 },
      { name: "titleCategory" }
    );

    // Route: Post Job
    app.post("/post-job", async (req, res) => {
      const body = req.body;
      body.createdAt = new Date();
      const result = await jobsCollection.insertOne(body);
      res.send(result);
    });

    //  Route: Get All Jobs (filtering out those that reached application limit)
    app.get("/all-jobs", async (req, res) => {
      const jobs = await jobsCollection
        .find({})
        .sort({ createdAt: -1 })
        .toArray();

      const activeJobs = [];
      for (const job of jobs) {
        const limit = parseInt(job.applicationLimit);
        if (!isNaN(limit) && limit > 0) {
          const count = await applicationsCollection.countDocuments({
            $or: [
              { jobId: job._id.toString() },
              { jobId: job._id }
            ]
          });
          if (count >= limit) {
            continue; // Skip this job post since limit is reached
          }
        }
        activeJobs.push(job);
      }
      res.send(activeJobs);
    });

    //  Route: Get Single Job By ID
    app.get("/all-jobs/:id", async (req, res) => {
      try {
        const job = await jobsCollection.findOne({
          _id: new ObjectId(req.params.id),
        });
        if (!job) {
          return res.status(404).send({ error: "Job not found" });
        }
        const limit = parseInt(job.applicationLimit);
        let isLimitReached = false;
        let count = 0;
        if (!isNaN(limit) && limit > 0) {
          count = await applicationsCollection.countDocuments({
            $or: [
              { jobId: job._id.toString() },
              { jobId: job._id }
            ]
          });
          if (count >= limit) {
            isLimitReached = true;
          }
        }
        res.send({ ...job, applicationCount: count, isLimitReached });
      } catch (err) {
        res.status(400).send({ error: "Invalid Job ID format" });
      }
    });

    //  Route: Get Jobs of Specific User with application counts
    app.get("/myJobs/:email", async (req, res) => {
      const jobs = await jobsCollection
        .find({ postedBy: req.params.email })
        .toArray();

      const jobsWithCounts = await Promise.all(
        jobs.map(async (job) => {
          const count = await applicationsCollection.countDocuments({
            $or: [
              { jobId: job._id.toString() },
              { jobId: job._id }
            ]
          });
          return { ...job, applicationCount: count };
        })
      );
      res.send(jobsWithCounts);
    });

    //  Route: Delete Job
    app.delete("/job/:id", async (req, res) => {
      try {
        const filter = { _id: new ObjectId(req.params.id) };
        const result = await jobsCollection.deleteOne(filter);
        res.send(result);
      } catch (err) {
        res.status(400).send({ error: "Invalid Job ID format" });
      }
    });

    //  Route: Update Job
    app.patch("/update-job/:id", async (req, res) => {
      try {
        const jobData = req.body;
        const filter = { _id: new ObjectId(req.params.id) };
        const updateDoc = {
          $set: { ...jobData },
        };
        const result = await jobsCollection.updateOne(
          filter,
          updateDoc,
          { upsert: true }
        );
        res.send(result);
      } catch (err) {
        res.status(400).send({ error: "Invalid Job ID format" });
      }
    });

    // --- User Profile Endpoints ---
    app.post("/user-profile", async (req, res) => {
      const { email, role, name } = req.body;
      if (!email || !role) {
        return res.status(400).send({ error: "Email and role are required" });
      }
      const filter = { email };
      const updateDoc = {
        $set: { email, role, name, updatedAt: new Date() },
      };
      const result = await userProfilesCollection.updateOne(
        filter,
        updateDoc,
        { upsert: true }
      );
      res.send(result);
    });

    app.get("/user-profile/:email", async (req, res) => {
      const email = req.params.email;
      const profile = await userProfilesCollection.findOne({ email });
      res.send(profile || {});
    });

    // --- Job Application Endpoints ---
    app.post("/apply-job", async (req, res) => {
      const application = req.body;
      application.appliedAt = new Date();
      application.status = "Applied"; // default status
      const result = await applicationsCollection.insertOne(application);
      res.send(result);
    });

    app.get("/my-applications/:email", async (req, res) => {
      const email = req.params.email;
      const applications = await applicationsCollection
        .find({ applicantEmail: email })
        .sort({ appliedAt: -1 })
        .toArray();
      res.send(applications);
    });

    app.get("/job-applications/:jobId", async (req, res) => {
      const jobId = req.params.jobId;
      const query = {
        $or: [
          { jobId: jobId },
          { jobId: ObjectId.isValid(jobId) ? new ObjectId(jobId) : null }
        ].filter(Boolean)
      };

      try {
        const applications = await applicationsCollection
          .find(query)
          .sort({ appliedAt: -1 })
          .toArray();

        // Fetch job details to get required skills
        const job = await jobsCollection.findOne({
          _id: ObjectId.isValid(jobId) ? new ObjectId(jobId) : null
        });

        // Extract skills
        const requiredSkills = [];
        if (job && job.skills && Array.isArray(job.skills)) {
          job.skills.forEach(skill => {
            const val = skill.value || skill.label || (typeof skill === 'string' ? skill : null);
            if (val) requiredSkills.push(val);
          });
        }

        const skillSynonyms = {
          "css": ["css3", "stylesheet", "style", "styling", "bootstrap", "tailwind", "sass", "less", "responsive", "flexbox", "grid"],
          "html": ["html5", "markup", "xml", "xhtml", "jsx", "dom", "structure"],
          "javascript": ["js", "es6", "es5", "typescript", "ts", "ecmascript", "script"],
          "react": ["reactjs", "nextjs", "next.js", "jsx", "component", "spa", "redux", "state management"],
          "node": ["nodejs", "node.js", "express", "backend", "server", "npm", "rest api", "api"],
          "mongodb": ["mongo", "database", "nosql", "db", "mongoose", "document store", "query"],
          "mern": ["react", "node", "express", "mongodb", "fullstack", "full-stack", "mern stack"],
          "cloud": ["aws", "azure", "gcp", "hosting", "serverless", "s3", "ec2", "heroku", "docker", "kubernetes"],
          "deployment": ["deploy", "cicd", "ci/cd", "vercel", "netlify", "github actions", "pipeline", "docker"]
        };

        const analyzedApplications = applications.map(app => {
          const coverLetter = (app.coverLetter || "").toLowerCase();
          const matchedSkills = [];
          const missingSkills = [];

          if (requiredSkills.length > 0) {
            requiredSkills.forEach(skill => {
              const normalizedSkill = skill.toLowerCase();
              let isMatched = coverLetter.includes(normalizedSkill);

              // Check synonyms
              if (!isMatched && skillSynonyms[normalizedSkill]) {
                isMatched = skillSynonyms[normalizedSkill].some(syn => coverLetter.includes(syn));
              }

              if (isMatched) {
                matchedSkills.push(skill);
              } else {
                missingSkills.push(skill);
              }
            });
          }

          // Calculate matching percentage
          let matchScore = 0;
          // Count general professional keywords for a baseline score
          const generalKeywords = ["develop", "engineer", "experience", "work", "build", "project", "code", "design", "software", "web", "application", "create", "support", "learn", "program", "team", "client", "service", "system"];
          let generalMatchCount = 0;
          generalKeywords.forEach(kw => {
            if (coverLetter.includes(kw)) generalMatchCount++;
          });
          const baseBonus = Math.min(25, generalMatchCount * 3);

          if (requiredSkills.length > 0) {
            const skillScore = (matchedSkills.length / requiredSkills.length) * 75;
            matchScore = Math.round(skillScore + baseBonus);
          } else {
            // Default matching score based on cover letter length if no skills required
            const words = coverLetter.split(/\s+/).filter(Boolean).length;
            matchScore = Math.min(85, Math.max(40, 40 + Math.round(words / 5)));
          }

          // Add a minor deterministic variance (for realism, e.g. based on length of cover letter)
          // and enforce a minimum score of 35% so it never shows below 30% for poor cover letters
          const variance = (coverLetter.length % 7) - 3; // -3% to +3%
          matchScore = Math.min(98, Math.max(35, matchScore + variance));

          return {
            ...app,
            matchScore,
            matchedSkills,
            missingSkills
          };
        });

        res.send(analyzedApplications);
      } catch (err) {
        console.error(err);
        res.status(500).send({ error: "Server error fetching job applications" });
      }
    });

    app.patch("/application-status/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const { status } = req.body;
        const filter = { _id: new ObjectId(id) };
        const updateDoc = {
          $set: { status, updatedAt: new Date() },
        };
        const result = await applicationsCollection.updateOne(filter, updateDoc);
        res.send(result);
      } catch (err) {
        res.status(400).send({ error: "Invalid Application ID format" });
      }
    });

    // --- Message Chat Endpoints ---
    app.post("/messages", async (req, res) => {
      const message = req.body;
      message.createdAt = new Date();
      const result = await messagesCollection.insertOne(message);
      res.send(result);
    });

    app.get("/messages/:applicationId", async (req, res) => {
      const applicationId = req.params.applicationId;
      const messages = await messagesCollection
        .find({ applicationId })
        .sort({ createdAt: 1 })
        .toArray();
      res.send(messages);
    });

    // --- Analytics Endpoints ---
    app.get("/recruiter-analytics/:email", async (req, res) => {
      try {
        const email = req.params.email;
        
        // Find all jobs posted by the recruiter
        const jobs = await jobsCollection.find({ postedBy: email }).toArray();
        const totalJobs = jobs.length;
        
        const jobIds = jobs.map(job => job._id.toString());
        
        // Find applications for these jobs
        const applications = await applicationsCollection.find({
          jobId: { $in: jobIds }
        }).toArray();
        
        const totalApplications = applications.length;
        let shortlistedCount = 0;
        
        const statusBreakdown = {
          Applied: 0,
          Reviewing: 0,
          Shortlisted: 0,
          Rejected: 0
        };
        
        applications.forEach(app => {
          const status = app.status || "Applied";
          if (statusBreakdown[status] !== undefined) {
            statusBreakdown[status]++;
          }
          if (status === "Shortlisted") {
            shortlistedCount++;
          }
        });
        
        const shortlistRate = totalApplications > 0 
          ? Math.round((shortlistedCount / totalApplications) * 100) 
          : 0;
          
        res.send({
          totalJobs,
          totalApplications,
          shortlistedCount,
          shortlistRate,
          statusBreakdown
        });
      } catch (err) {
        console.error("Error fetching recruiter analytics:", err);
        res.status(500).send({ error: "Server error fetching recruiter analytics" });
      }
    });

    app.get("/candidate-analytics/:email", async (req, res) => {
      try {
        const email = req.params.email;
        
        const applications = await applicationsCollection.find({ applicantEmail: email }).toArray();
        
        const totalApplications = applications.length;
        let shortlistedCount = 0;
        
        const statusBreakdown = {
          Applied: 0,
          Reviewing: 0,
          Shortlisted: 0,
          Rejected: 0
        };
        
        applications.forEach(app => {
          const status = app.status || "Applied";
          if (statusBreakdown[status] !== undefined) {
            statusBreakdown[status]++;
          }
          if (status === "Shortlisted") {
            shortlistedCount++;
          }
        });
        
        res.send({
          totalApplications,
          shortlistedCount, // Active Interviews
          statusBreakdown
        });
      } catch (err) {
        console.error("Error fetching candidate analytics:", err);
        res.status(500).send({ error: "Server error fetching candidate analytics" });
      }
    });

    console.log("Backend is ready!");
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error);
  }
}

run().catch(console.error);

// Graceful Shutdown
process.on("SIGINT", async () => {
  await client.close();
  console.log("MongoDB connection closed");
  process.exit(0);
});

// Default Route
app.get("/", (req, res) => {
  res.send("Hello developer! Your Job Portal backend is running!");
});

// Start Server
app.listen(port, () => {
  console.log(`app is listening on port ${port}`);
});
