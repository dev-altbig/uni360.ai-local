const express = require("express");
const path = require("path");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const axios = require("axios");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Registration = require("./models/Registration");
const ProvisionDraft = require("./models/provisionDraft");
const Invention = require("./models/Invention");
const InnoCheck = require("./models/InnoCheck");
const Comment = require("./models/Comment");
const DraftMaster = require("./models/DraftMaster");
const QForms = require("./models/QForm");
const IDS = require("./models/IDS");
const { loginUser } = require("./models/login");
const IDFVersion = require("./models/IDFVersion"); // Add this import
const { performance } = require("perf_hooks");
const { error } = require("console");
const { v4: uuidv4 } = require("uuid");
const { GoogleGenerativeAI } = require("@google/generative-ai");
// In-memory job queue (would use Redis in production)
const jobQueue = new Map();
const PizZip = require("pizzip"); // For docxtemplater
const Docxtemplater = require("docxtemplater");
const JSZip = require("jszip");

require("dotenv").config();


// ============= ADMIN PANEL MODELS =============
const Department = require("./models/Department");
const Professor = require("./models/Professor");
const Counter = require("./models/Counter");
const authMiddleware = require('./middleware/authMiddleware');
const authRoutes = require('./routes/auth');



const app = express();
const PORT = process.env.PORT || 5000;


// Updated multer configuration with 50MB limit
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit (50 * 1024 * 1024 bytes)
});

const missingVars = [];

if (!process.env.SERPAPI_KEY) {
  missingVars.push("SERPAPI_KEY");
}

if (!process.env.GEMINI_API_KEY) {
  missingVars.push("GEMINI_API_KEY");
}

if (missingVars.length > 0) {
  console.error(
    `Missing required environment variables: ${missingVars.join(", ")}`
  );
  process.exit(1);
}

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("MongoDB Connected Successfully"))
  .catch((err) => console.log("MongoDB Connection error:", err));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use(cors());
// Add these two lines
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
// Existing line
app.use(express.static(path.join(__dirname, "public")));

// ******************Google Patent Code Starts**************

const apikey = process.env.SERPAPI_KEY;

const getPatentResults = async (query) => {
  try {
    const url = "https://serpapi.com/search";
    const params = {
      api_key: apikey,
      engine: "google_patents",
      q: query,
      tbm: "patents",
    };

    console.log("Query params:", { query, ...params });

    const response = await axios.get(url, { params });

    console.log("SerpApi Response:", response.data);

    if (
      response.data &&
      response.data.organic_results &&
      response.data.organic_results.length > 0
    ) {
      return response.data.organic_results;
    } else {
      return { error: "No patents found for this query." };
    }
  } catch (error) {
    console.error("Error fetching patent results:", error.message);

    if (error.response) {
      console.error("Error from SerpApi:", error.response.data);
    } else {
      console.error("Error Details:", error);
    }

    return { error: "Error fetching patent results. Please try again later." };
  }
};

app.get("/patents", async (req, res) => {
  const query = req.query.query || "artificial intelligence";
  const patentResults = await getPatentResults(query);

  if (patentResults.error) {
    res.status(500).json({ error: patentResults.error });
  } else {
    res.status(200).json({ patents: patentResults });
  }
});


// Comments API endpoints
app.post("/api/comments", async (req, res) => {
  try {
    const { project_id, u_id, module, content, parent_comment_id } = req.body;
    
    if (!project_id || !u_id || !module || !content) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    
    // Verify user has access to this project
    const project = await Invention.findOne({
      project_id: Number(project_id),
      $or: [
        { u_id: Number(u_id) },
        { 'members.u_id': Number(u_id) }
      ]
    });
    
    if (!project) {
      return res.status(403).json({ error: "Access denied to this project" });
    }
    
    // Get user details
    const user = await Registration.findOne({ u_id: Number(u_id) });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    
    // Create comment
    const newComment = new Comment({
      project_id: Number(project_id),
      u_id: Number(u_id),
      user_name: user.name,
      module,
      content,
      parent_comment_id: parent_comment_id || null,
      is_reply: !!parent_comment_id
    });
    
    await newComment.save();
    res.status(201).json(newComment);
    
  } catch (error) {
    console.error("Error creating comment:", error);
    res.status(500).json({ error: "Failed to create comment" });
  }
});

app.get("/api/comments/:projectId/:module", async (req, res) => {
  try {
    const { projectId, module } = req.params;
    const { u_id } = req.query;
    
    if (!u_id) {
      return res.status(400).json({ error: "User ID is required" });
    }
    
    // Verify user has access
    const project = await Invention.findOne({
      project_id: Number(projectId),
      $or: [
        { u_id: Number(u_id) },
        { 'members.u_id': Number(u_id) }
      ]
    });
    
    if (!project) {
      return res.status(403).json({ error: "Access denied" });
    }
    
    // Fetch comments with replies
    const comments = await Comment.find({
      project_id: Number(projectId),
      module,
      parent_comment_id: null
    }).sort({ createdAt: -1 });
    
    // Fetch replies for each comment
    const commentsWithReplies = await Promise.all(
      comments.map(async (comment) => {
        const replies = await Comment.find({
          parent_comment_id: comment._id
        }).sort({ createdAt: 1 });
        
        return {
          ...comment.toObject(),
          replies
        };
      })
    );
    
    res.json(commentsWithReplies);
    
  } catch (error) {
    console.error("Error fetching comments:", error);
    res.status(500).json({ error: "Failed to fetch comments" });
  }
});

// Check project access
app.get("/api/project-access/:projectId", async (req, res) => {
  try {
    const { projectId } = req.params;
    const { u_id } = req.query;
    
    if (!u_id) {
      return res.status(400).json({ error: "User ID is required" });
    }
    
    const project = await Invention.findOne({
      project_id: Number(projectId)
    });
    
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    
    const isOwner = project.u_id === Number(u_id);
    const isMember = project.members.some(m => m.u_id === Number(u_id));
    
    if (!isOwner && !isMember) {
      return res.status(403).json({ error: "Access denied" });
    }
    
    res.json({
      hasAccess: true,
      isOwner,
      isMember,
      canEdit: isOwner,
      project: {
        project_id: project.project_id,
        project_title: project.project_title,
        status: project.status,
        owner: project.u_id,
        members: project.members
      }
    });
    
  } catch (error) {
    console.error("Error checking project access:", error);
    res.status(500).json({ error: "Failed to check project access" });
  }
});

// NEW ENDPOINT: Get details for a SINGLE invention by its project_id.
// This is more secure and efficient for the admin view.
app.get("/invention/:project_id/details", async (req, res) => {
  const projectIdNum = Number(req.params.project_id);
  const projectIdStr = String(req.params.project_id);

  if (!projectIdNum) {
    return res.status(400).json({ error: "A valid Project ID is required" });
  }

  try {
    // Step 1: Find the specific invention, which contains the pdf_text
    const invention = await Invention.findOne({ project_id: projectIdNum }).lean();

    if (!invention) {
      return res.status(404).json({ error: "Invention not found" });
    }

    // Step 2: Enhance this single invention with its last worked module info
    const latestInnoCheck = await InnoCheck.findOne({ project_id: projectIdStr })
      .sort({ updatedAt: -1 }).select("updatedAt createdAt").lean();
      
    const latestProvisio = await ProvisionDraft.findOne({ project_id: projectIdStr })
      .sort({ updatedAt: -1 }).select("updatedAt createdAt").lean();
      
    const latestDraftMaster = await DraftMaster.findOne({ project_id: projectIdNum })
      .sort({ updated_at: -1 }).select("updated_at created_at").lean();

    let lastUpdates = [];
    if (latestInnoCheck) lastUpdates.push({ module: "InnoCheck", timestamp: new Date(latestInnoCheck.updatedAt || latestInnoCheck.createdAt).getTime() });
    if (latestProvisio) lastUpdates.push({ module: "ProvisioDraft", timestamp: new Date(latestProvisio.updatedAt || latestProvisio.createdAt).getTime() });
    if (latestDraftMaster) lastUpdates.push({ module: "DraftMaster", timestamp: new Date(latestDraftMaster.updated_at || latestDraftMaster.created_at).getTime() });

    let lastWorkedModule = null;
    let lastWorkedTimestamp = null;

    if (lastUpdates.length > 0) {
      lastUpdates.sort((a, b) => b.timestamp - a.timestamp);
      lastWorkedModule = lastUpdates[0].module;
      lastWorkedTimestamp = new Date(lastUpdates[0].timestamp).toISOString();
    }

    // Step 3: Combine the data and send the single object as a response
    const enhancedInventionDetails = {
      ...invention,
      lastWorkedModule,
      lastWorkedTimestamp,
    };

    res.json(enhancedInventionDetails);

  } catch (error) {
    console.error(`Error fetching details for invention ${projectIdNum}:`, error);
    res.status(500).json({ error: "Something went wrong while fetching invention details" });
  }
});



// API to get user's projects (both owned and member)
app.get("/inventions", async (req, res) => {
  const u_id = req.query.u_id;

  if (!u_id) {
    return res.status(400).json({ error: "User ID is required" });
  }

  try {
    // Fetch projects where user is owner
    const ownedProjects = await Invention.find({ u_id })
      .sort({ createdAt: -1 })
      .lean();

    // Fetch projects where user is a member
    const memberProjects = await Invention.find({ 
      'members.u_id': Number(u_id),
      u_id: { $ne: Number(u_id) } // Exclude owned projects
    })
    .sort({ createdAt: -1 })
    .lean();

    // Mark project categories
    const categorizedProjects = [
      ...ownedProjects.map(p => ({ ...p, category: 'owned' })),
      ...memberProjects.map(p => ({ ...p, category: 'member' }))
    ];

    // Enhance each project with last worked module info (existing logic)
    const enhancedInventions = await Promise.all(
      categorizedProjects.map(async (invention) => {
        const projectId = invention.project_id;
        const projectIdStr = String(projectId);
        const projectIdNum = Number(projectId);

        try {
          // Find the latest updated document for each module type
          const latestInnoCheck = await InnoCheck.findOne({
            project_id: projectIdStr,
          })
            .sort({ updatedAt: -1 })
            .select("updatedAt createdAt")
            .lean();

          const latestProvisio = await ProvisionDraft.findOne({
            project_id: projectIdStr,
          })
            .sort({ updatedAt: -1 })
            .select("updatedAt createdAt")
            .lean();

          const latestDraftMaster = await DraftMaster.findOne({
            project_id: projectIdNum,
          })
            .sort({ updated_at: -1 })
            .select("updated_at created_at")
            .lean();

          // Store potential last updates with module name and timestamp
          let lastUpdates = [];
          if (latestInnoCheck) {
            lastUpdates.push({
              module: "InnoCheck",
              timestamp: new Date(
                latestInnoCheck.updatedAt || latestInnoCheck.createdAt
              ).getTime(),
            });
          }
          if (latestProvisio) {
            lastUpdates.push({
              module: "ProvisioDraft",
              timestamp: new Date(
                latestProvisio.updatedAt || latestProvisio.createdAt
              ).getTime(),
            });
          }
          if (latestDraftMaster) {
            lastUpdates.push({
              module: "DraftMaster",
              timestamp: new Date(
                latestDraftMaster.updated_at || latestDraftMaster.created_at
              ).getTime(),
            });
          }

          // Find the overall latest update among the modules for this project
          let lastWorkedModule = null;
          let lastWorkedTimestamp = null;

          if (lastUpdates.length > 0) {
            lastUpdates.sort((a, b) => b.timestamp - a.timestamp);
            lastWorkedModule = lastUpdates[0].module;
            lastWorkedTimestamp = new Date(
              lastUpdates[0].timestamp
            ).toISOString();
          }

          // Add the new fields to the invention object
          return {
            ...invention,
            lastWorkedModule,
            lastWorkedTimestamp,
          };
        } catch (err) {
          console.error(
            `Error fetching module data for project ${projectId}:`,
            err
          );
          return {
            ...invention,
            lastWorkedModule: null,
            lastWorkedTimestamp: null,
            errorFetchingModules: true,
          };
        }
      })
    );

    res.json(enhancedInventions);
  } catch (error) {
    console.error("Error fetching inventions:", error);
    res
      .status(500)
      .json({ error: "Something went wrong while fetching inventions" });
  }
});
// *********************************** */ Fetch ProjectData Endpoint
app.get("/getProjectData", async (req, res) => {
  try {
    const { u_id, project_id } = req.query; // Get both u_id and project_id from the query

    // Check if u_id is provided
    if (!u_id) {
      return res.status(400).send({ error: "User ID (u_id) is required." });
    }

    // Check if project_id is provided
    if (!project_id) {
      return res.status(400).send({ error: "Project ID (project_id) is required." });
    }

    // Find the project where user is either owner or member
    const invention = await Invention.findOne({
      project_id: project_id,
      $or: [
        { u_id: Number(u_id) },              // User is the owner
        { 'members.u_id': Number(u_id) }     // User is a member
      ]
    });

    if (!invention) {
      // Try with string project_id if number didn't work
      const inventionAlt = await Invention.findOne({
        project_id: String(project_id),
        $or: [
          { u_id: Number(u_id) },
          { 'members.u_id': Number(u_id) }
        ]
      });
      
      if (!inventionAlt) {
        console.log(`Project ${project_id} not found for user ${u_id} (neither owner nor member)`);
        return res.status(404).send({ error: "No project found for this user." });
      }
      
      return res.status(200).send(inventionAlt);
    }

    // Add a flag to indicate if user is owner or member
    const responseData = invention.toObject();
    responseData.userRole = invention.u_id === Number(u_id) ? 'owner' : 'member';

    // Return the full invention data
    res.status(200).send(responseData);
  } catch (error) {
    console.error("Error fetching project data:", error);
    res.status(500).send({ error: "Failed to fetch project data" });
  }
});
// *********************************** */ Fetch DraftMaster data Endpoint

app.get("/api/getDraftMaster", async (req, res) => {
  const project_id = String(req.query.project_id); // Convert to string if not already

  console.log("Received project_id:", project_id); // Log received project_id
  try {
    const draftmaster = await DraftMaster.findOne({ project_id });
    console.log("DraftMaster fetched:", draftmaster); // Log fetched data
    res.json(draftmaster);
  } catch (error) {
    console.error("Error fetching draft master data:", error);
    res.status(500).json({ message: "Error fetching draft master data" });
  }
});

// ************************************ */ Save or update draftMaster

app.post("/api/saveDraftMaster", async (req, res) => {
  const {
    title_of_invention,
    background_of_invention,
    summary_of_invention,
    fields_of_invention,
    brief_description,
    detailed_description,
    claims,
    abstract,
    drawings,
    sequence_diagram,
    block_diagram,
    ambodiments,
    sequence_listing,
    industrial_applicability,
    custom_paragraphs,
    project_id,
    u_id,
  } = req.body;

  // Debugging log to check what data is being received
  console.log("Request body:", req.body);

  try {
    // Check if required fields are present
    if (!project_id || !u_id) {
      return res
        .status(400)
        .json({ message: "Missing required fields: project_id or u_id" });
    }

    // Step 1: Check if a draft already exists for the given project_id
    const existingDraftMaster = await DraftMaster.findOne({ project_id });

    if (existingDraftMaster) {
      // Update the existing draft
      existingDraftMaster.title_of_invention =
        title_of_invention || existingDraftMaster.title_of_invention;
      existingDraftMaster.background_of_invention =
        background_of_invention || existingDraftMaster.background_of_invention;
      existingDraftMaster.summary_of_invention =
        summary_of_invention || existingDraftMaster.summary_of_invention;
      existingDraftMaster.fields_of_invention =
        fields_of_invention || existingDraftMaster.fields_of_invention;
      existingDraftMaster.brief_description =
        brief_description || existingDraftMaster.existingDraftMaster;
      existingDraftMaster.detailed_description =
        detailed_description || existingDraftMaster.detailed_description;
      existingDraftMaster.claims = claims || existingDraftMaster.claims;
      existingDraftMaster.abstract = abstract || existingDraftMaster.abstract;
      existingDraftMaster.drawings = drawings || existingDraftMaster.drawings;
      existingDraftMaster.sequence_diagram =
        sequence_diagram || existingDraftMaster.sequence_diagram;
      existingDraftMaster.block_diagram = block_diagram || existingDraftMaster.block_diagram;
      existingDraftMaster.ambodiments =
        ambodiments || existingDraftMaster.ambodiments;
      existingDraftMaster.sequence_listing =
        sequence_listing || existingDraftMaster.sequence_listing;
      existingDraftMaster.industrial_applicability =
        industrial_applicability ||
        existingDraftMaster.industrial_applicability;
      existingDraftMaster.custom_paragraphs =
        custom_paragraphs || existingDraftMaster.custom_paragraphs;

      const updatedDraftMaster = await existingDraftMaster.save();
      return res
        .status(200)
        .json({ message: "Data updated successfully", updatedDraftMaster });
    } else {
      // Step 2: Create a new draft if it doesn't exist
      const newDraftMaster = new DraftMaster({
        title_of_invention,
        background_of_invention,
        summary_of_invention,
        fields_of_invention,
        brief_description,
        detailed_description,
        claims,
        abstract,
        drawings,
        sequence_diagram,
        block_diagram,
        ambodiments,
        sequence_listing,
        industrial_applicability,
        custom_paragraphs,
        project_id,
        u_id,
      });

      const savedDraftMaster = await newDraftMaster.save();
      return res
        .status(201)
        .json({ message: "Data saved successfully", savedDraftMaster });
    }
  } catch (error) {
    console.error("Error saving or updating draft:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

//************************************* */ Fetch  ProvisionDraft  data EndPoint
app.get("/api/getProvisionDraft", async (req, res) => {
  const { project_id } = req.query;

  try {
    const drafts = await ProvisionDraft.find({ project_id }); // Find drafts by project_id
    res.json(drafts); // Send back the drafts
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching provision drafts" });
  }
});

//************************************** */ Save or update provision draft
app.post("/api/saveProvisionDraft", async (req, res) => {
  const {
    title_of_invention,
    background_of_invention,
    summery_of_invention,
    fields_of_invention,
    detailed_description,
    advantages_of_invention,
    add_embodiments,
    add_few_claims,
    add_key_features,
    add_abstract,
    add_custom_paragraph,
    project_id,
    u_id,
  } = req.body;

  // Validate required fields
  if (!project_id || !u_id) {
    return res
      .status(400)
      .json({ message: "project_id and u_id are required" });
  }

  try {
    console.log("Received data:", req.body); // Debug incoming data

    const existingDraft = await ProvisionDraft.findOne({ project_id });

    if (existingDraft) {
      existingDraft.title_of_invention =
        title_of_invention || existingDraft.title_of_invention || "";
      existingDraft.background_of_invention =
        background_of_invention || existingDraft.background_of_invention || "";
      existingDraft.summery_of_invention =
        summery_of_invention || existingDraft.summery_of_invention || "";
      existingDraft.fields_of_invention =
        fields_of_invention || existingDraft.fields_of_invention || "";
      existingDraft.detailed_description =
        detailed_description || existingDraft.detailed_description || "";
      existingDraft.advantages_of_invention =
        advantages_of_invention || existingDraft.advantages_of_invention || "";
      existingDraft.add_embodiments =
        add_embodiments || existingDraft.add_embodiments || "";
      existingDraft.add_few_claims =
        add_few_claims || existingDraft.add_few_claims || "";
      existingDraft.add_key_features =
        add_key_features || existingDraft.add_key_features || "";
      existingDraft.add_abstract =
        add_abstract || existingDraft.add_abstract || "";
      existingDraft.add_custom_paragraph =
        add_custom_paragraph || existingDraft.add_custom_paragraph || "";

      const updatedDraft = await existingDraft.save();
      return res
        .status(200)
        .json({ message: "Data updated successfully", updatedDraft });
    } else {
      const newDraft = new ProvisionDraft({
        title_of_invention: title_of_invention || "",
        background_of_invention: background_of_invention || "",
        summery_of_invention: summery_of_invention || "",
        fields_of_invention: fields_of_invention || "",
        detailed_description: detailed_description || "",
        advantages_of_invention: advantages_of_invention || "",
        add_embodiments: add_embodiments || "",
        add_few_claims: add_few_claims || "",
        add_key_features: add_key_features || "",
        add_abstract: add_abstract || "",
        add_custom_paragraph: add_custom_paragraph || "",
        project_id,
        u_id,
      });

      const savedDraft = await newDraft.save();
      return res
        .status(201)
        .json({ message: "Data saved successfully", savedDraft });
    }
  } catch (error) {
    console.error("Error details:", {
      message: error.message,
      name: error.name,
      stack: error.stack,
    });
    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: "Validation failed", errors });
    }
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
});

// ********************************** */ Fetch Innocheck data EndPoint

app.get("/api/getInnocheck", async (req, res) => {
  const { project_id } = req.query; // Retrieve project_id from query params
  try {
    const innocheckData = await InnoCheck.find({ project_id });
    if (innocheckData.length > 0) {
      res.json(innocheckData); // Return data if found
    } else {
      res.status(404).json({ message: "No Innocheck draft found." });
    }
  } catch (error) {
    console.error("Error fetching Innocheck data:", error);
    res.status(500).json({ message: "Error fetching Innocheck data." });
  }
});

// *************************************
app.get("/api/getInnocheckData", async (req, res) => {
  const { project_id } = req.query; // Retrieve project_id from query params

  // Ensure project_id is treated as a string (if needed)
  const projectId = String(project_id);

  try {
    const innocheckData = await InnoCheck.find({ project_id: projectId });

    if (innocheckData.length > 0) {
      const selectedButtons = innocheckData[0].selected_buttons || [];
      res.json({
        success: true,
        selectedButtons: selectedButtons,
        projectId: projectId,
      });
    } else {
      res
        .status(404)
        .json({ message: "No Innocheck data found for the given project ID." });
    }
  } catch (error) {
    console.error("Error fetching Innocheck data:", error);
    res.status(500).json({ message: "Error fetching Innocheck data." });
  }
});

// ************************************* Save or update Innocheck Endpoint

app.post("/api/saveInnocheck", async (req, res) => {
  const {
    summary_of_invention,
    key_features,
    problem_statement,
    solution_statement,
    novelty_statement,
    result_metric,
    advantages_of_invention,
    comparative_analysis,
    industrial_applicability,
    relevant_excerpts,
    innovators_in_the_field,
    recommendation,
    selected_buttons,
    // New field for Analyze Invention data
    analyze_invention_data,
    project_id,
    u_id,
  } = req.body;

  // Validate required fields
  if (!project_id || !u_id) {
    return res
      .status(400)
      .json({ message: "project_id and u_id are required" });
  }

  try {
    let existingInnocheck = await InnoCheck.findOne({ project_id });

    if (existingInnocheck) {
      // Update existing record
      existingInnocheck.summary_of_invention =
        summary_of_invention || existingInnocheck.summary_of_invention;
      existingInnocheck.key_features =
        key_features || existingInnocheck.key_features;
      existingInnocheck.problem_statement =
        problem_statement || existingInnocheck.problem_statement;
      existingInnocheck.solution_statement =
        solution_statement || existingInnocheck.solution_statement;
      existingInnocheck.novelty_statement =
        novelty_statement || existingInnocheck.novelty_statement;
      existingInnocheck.result_metric =
        result_metric || existingInnocheck.result_metric;
      existingInnocheck.advantages_of_invention =
        advantages_of_invention || existingInnocheck.advantages_of_invention;
      existingInnocheck.comparative_analysis =
        comparative_analysis || existingInnocheck.comparative_analysis;
      existingInnocheck.industrial_applicability =
        industrial_applicability || existingInnocheck.industrial_applicability;
      existingInnocheck.relevant_excerpts =
        relevant_excerpts || existingInnocheck.relevant_excerpts;
      existingInnocheck.innovators_in_the_field =
        innovators_in_the_field || existingInnocheck.innovators_in_the_field;
      existingInnocheck.recommendation =
        recommendation || existingInnocheck.recommendation;
      existingInnocheck.selected_buttons =
        selected_buttons || existingInnocheck.selected_buttons;

      // Update Analyze Invention data if provided
      if (analyze_invention_data) {
        existingInnocheck.analyze_invention_data = analyze_invention_data;
      }

      await existingInnocheck.save();
      return res.status(200).json({
        message: "Innocheck draft updated successfully",
        data: existingInnocheck,
      });
    } else {
      // Create new record
      const newInnocheck = new InnoCheck({
        summary_of_invention,
        key_features,
        problem_statement,
        solution_statement,
        novelty_statement,
        result_metric,
        advantages_of_invention,
        comparative_analysis,
        industrial_applicability,
        relevant_excerpts,
        innovators_in_the_field,
        recommendation,
        selected_buttons,
        // Include Analyze Invention data if available
        analyze_invention_data,
        project_id,
        u_id,
      });

      const savedInnocheck = await newInnocheck.save();
      return res.status(201).json({
        message: "Innocheck Result saved successfully",
        data: savedInnocheck,
      });
    }
  } catch (error) {
    console.error("Error saving or updating Innocheck:", error);
    return res
      .status(500)
      .json({ message: "Internal Server Error", error: error.message });
  }
});

// Updated endpoint for generating IDF from documents
app.post("/api/generateIDF", upload.array("files", 2), async (req, res) => {
  const jobId = uuidv4();
  console.log(`[${jobId}] Starting IDF generation job`);

  try {
    if (!req.files || req.files.length === 0) {
      console.log(`[${jobId}] Error: No files uploaded`);
      return res.status(400).json({ error: "No files uploaded" });
    }

    // Extract text from all uploaded files
    let mergedText = "";
    let processedFiles = 0;

    for (const file of req.files) {
      try {
        console.log(
          `[${jobId}] Processing file: ${file.originalname} (${file.mimetype}), size: ${file.size} bytes`
        );
        let extractedText = "";

        if (file.mimetype === "application/pdf") {
          try {
            const data = await pdfParse(file.buffer);
            extractedText = data.text || "";
            console.log(
              `[${jobId}] Extracted ${extractedText.length} characters from PDF`
            );
          } catch (pdfError) {
            console.error(`[${jobId}] PDF parsing error:`, pdfError.message);
            return res
              .status(400)
              .json({ error: `Error parsing PDF file: ${file.originalname}` });
          }
        } else if (
          file.mimetype ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ) {
          try {
            const { value } = await mammoth.extractRawText({
              buffer: file.buffer,
            });
            extractedText = value || "";
            console.log(
              `[${jobId}] Extracted ${extractedText.length} characters from DOCX`
            );
          } catch (docxError) {
            console.error(`[${jobId}] DOCX parsing error:`, docxError.message);
            return res
              .status(400)
              .json({ error: `Error parsing DOCX file: ${file.originalname}` });
          }
        } else {
          console.warn(
            `[${jobId}] Unsupported file type uploaded: ${file.mimetype}`
          );
          return res.status(400).json({
            error:
              "Unsupported file type. Please upload PDF or DOCX files only.",
          });
        }

        if (extractedText.trim()) {
          mergedText += extractedText + "\n\n";
          processedFiles++;
        } else {
          console.warn(
            `[${jobId}] No text extracted from file: ${file.originalname}`
          );
        }
      } catch (fileError) {
        console.error(
          `[${jobId}] Error extracting text from file ${file.originalname}:`,
          fileError
        );
        return res
          .status(400)
          .json({ error: `Error processing file: ${file.originalname}` });
      }
    }

    // If no text was extracted from any file
    if (!mergedText.trim() || processedFiles === 0) {
      console.error(
        `[${jobId}] Could not extract any text from the uploaded files`
      );
      return res
        .status(400)
        .json({ error: "Could not extract any text from the uploaded files" });
    }

    console.log(
      `[${jobId}] Successfully extracted text from ${processedFiles} files. Total text length: ${mergedText.length} characters`
    );

    // Limit the text size to avoid token limits
    const MAX_TEXT_LENGTH = 25000;
    if (mergedText.length > MAX_TEXT_LENGTH) {
      console.log(
        `[${jobId}] Truncating text from ${mergedText.length} to ${MAX_TEXT_LENGTH} characters`
      );
      mergedText = mergedText.substring(0, MAX_TEXT_LENGTH);
    }

    // Prepare the Gemini prompt
    const prompt = `I have given you a research I had published. Now I want you to generate the content of an invention disclosure form (IDF) I am creating. In the IDF, there are multiple fields such as Title of the Invention (a 1-liner title for the invention, could be different from the title of the research attached), Problem Statement (tells about the background of the invention), Solution Statement (tells about how the invention solves the background problem), and Novelty Statement (how the invention is novel as compared to the prior art in the same field), and Potential Applications (tells about how the invention could be used in various domains and as what kind of applications). for this, I want you to give me a json with key value pairs having 1 key and 1 associated value each, the keys being inventionTitle, problemStatement, solutionStatement, noveltyStatement, and potentialApplications respectively. give no other data\n\n${mergedText}`;

    console.log(
      `[${jobId}] Calling Gemini API with prompt length: ${prompt.length} characters`
    );

    // IMPORTANT: Use the correct model name that's working in your system
    try {
      // Direct Axios approach - use this if the Google SDK doesn't work for you
      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent?key=${GEMINI_API_KEY}`,
        {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            topP: 0.8,
            topK: 40,
            maxOutputTokens: 8192,
          },
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
          timeout: 60000, // 60 seconds timeout
        }
      );

      // Extract the generated text from Gemini's response
      if (!response.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        console.error(
          `[${jobId}] Invalid or empty response from Gemini API:`,
          response.data
        );
        return res
          .status(500)
          .json({ error: "Invalid response from AI service" });
      }

      const generatedText = response.data.candidates[0].content.parts[0].text;
      console.log(
        `[${jobId}] Received response from Gemini API, length: ${generatedText.length} characters`
      );

      // Parse the JSON from the generated text
      let parsedJson = null;
      try {
        // Try multiple approaches to extract JSON
        // 1. First try direct JSON parse
        try {
          parsedJson = JSON.parse(generatedText.trim());
        } catch (directParseError) {
          console.log(
            `[${jobId}] Direct JSON parsing failed, trying to extract JSON block`
          );

          // 2. Try to extract JSON from code blocks
          const jsonMatch =
            generatedText.match(/```(?:json)?\n([\s\S]*?)\n```/) ||
            generatedText.match(/```([\s\S]*?)```/) ||
            generatedText.match(/{[\s\S]*?}/);

          if (jsonMatch) {
            const jsonStr = jsonMatch[1] || jsonMatch[0];
            parsedJson = JSON.parse(jsonStr.trim());
          } else {
            throw new Error("No JSON pattern found in response");
          }
        }

        // Validate required fields
        const requiredFields = [
          "inventionTitle",
          "problemStatement",
          "solutionStatement",
          "noveltyStatement",
          "potentialApplications",
        ];
        const missingFields = requiredFields.filter(
          (field) => !parsedJson[field]
        );

        if (missingFields.length > 0) {
          console.warn(
            `[${jobId}] Missing fields in generated JSON: ${missingFields.join(
              ", "
            )}`
          );
          // Don't fail because of missing fields, just log warning
        }

        console.log(`[${jobId}] Successfully parsed JSON response`);
      } catch (jsonError) {
        console.error(
          `[${jobId}] Error parsing JSON from Gemini response:`,
          jsonError
        );
        console.log(`[${jobId}] Raw response:`, generatedText);
        return res.status(500).json({
          error: "Failed to parse structured data from the AI response",
          details: jsonError.message,
        });
      }

      // Return the structured data for the frontend to generate the IDF
      return res.status(200).json({
        success: true,
        idfData: parsedJson,
      });
    } catch (geminiError) {
      console.error(`[${jobId}] Error calling Gemini API:`, geminiError);
      return res.status(500).json({
        error: "Failed to generate IDF content",
        details: geminiError.message,
      });
    }
  } catch (error) {
    console.error(`[${jobId}] Unhandled error in /api/generateIDF:`, error);
    return res
      .status(500)
      .json({ error: "Internal server error", details: error.message });
  }
});

// New endpoint for retrying patent comparison (matrix and excerpts)
app.post("/api/retry-patent-comparison", async (req, res) => {
  try {
    const { patentId, keyFeatures } = req.body;

    if (!patentId || !keyFeatures) {
      return res.status(400).json({
        success: false,
        error: "Patent ID and key features are required",
      });
    }

    console.log(`[Retry Comparison] Starting retry for patent: ${patentId}`);

    // First, fetch the patent details (needed for Prompt3)
    const details = await getPatentDetails(patentId);
    const patentDescription = details.fullDescription || "";

    if (!patentDescription) {
      return res.status(400).json({
        success: false,
        error: "Could not retrieve patent description",
      });
    }

    // Generate comparison (Prompt3 only)
    const prompt3 = generatePrompt3(keyFeatures, patentDescription);
    console.log(`[Retry Comparison] Running Prompt3 for Patent ${patentId}`);

    const geminiResponse3 = await runGeminiPrompt(prompt3);
    const parsed = parsePrompt3Output(geminiResponse3, patentId);

    console.log(`[Retry Comparison] Completed Prompt3 for Patent ${patentId}`);

    // Find and update any existing job that might have this patent result
    let jobUpdated = false;

    for (const [jobId, job] of jobQueue.entries()) {
      if (job.status === "completed" && job.result?.comparisons) {
        const compIndex = job.result.comparisons.findIndex(
          (comp) => comp.patentId === patentId
        );

        if (compIndex !== -1) {
          // Update the job's comparison data
          job.result.comparisons[compIndex].matrix = parsed.matrix;
          job.result.comparisons[compIndex].excerpts = parsed.excerpts;
          console.log(
            `[Retry Comparison] Updated job ${jobId} with new comparison data`
          );
          jobUpdated = true;
        }
      }
    }

    if (!jobUpdated) {
      console.log(
        `[Retry Comparison] No matching job found to update for patent ${patentId}`
      );
    }

    return res.json({
      success: true,
      matrix: parsed.matrix,
      excerpts: parsed.excerpts,
    });
  } catch (error) {
    console.error("[Retry Comparison] Error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Failed to retry patent comparison",
    });
  }
});

//************************************** */ Register user Endpoint


// Update the register endpoint 
app.post("/register", async (req, res) => {
  const { name, email, password, department } = req.body;
  try {
    if (!name || !email || !password || !department) {
      return res.status(400).json({ 
        message: "All fields including department are required" 
      });
    }

    // Validate department data
    if (!department.dep_id || !department.dep_name) {
      return res.status(400).json({ 
        message: "Invalid department data" 
      });
    }

    const existingUser = await Registration.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    // REMOVED bcrypt hashing - saving plain text password
    const newUser = new Registration({
      name,
      email,
      password: password, // Plain text password
      department: {
        dep_id: department.dep_id,
        dep_name: department.dep_name
      },
      role: 'student'
    });

    await newUser.save();

    res.status(201).json({
      message: "User Registration Successfully",
      user: {
        id: newUser.u_id,
        name: newUser.name,
        email: newUser.email,
        department: newUser.department,
        role: newUser.role
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error, please try Again" });
  }
});
//************************************** */ Login User Endpoint


app.post("/login", async (req, res) => {
  // The identifier can be an email (for students) or an ID (for professors)
  const { role, identifier, password } = req.body;

  try {
    if (!role || !identifier || !password) {
      return res
        .status(400)
        .json({ message: "Role, identifier, and password are required" });
    }
    
    // Use the refactored loginUser helper function which handles both roles
    const user = await loginUser(role, identifier.trim(), password);

    // If login is successful, loginUser returns a standardized user object
    res.status(200).json({
      message: "Login Successfully",
      user: user,
    });
  } catch (error) {
    console.error("Login error:", error.message);
    
    const isCredentialError = error.message.toLowerCase().includes("invalid");
    res.status(isCredentialError ? 401 : 400).json({ message: error.message });
  }
});

// ************************************* */ save the invention endpoin from the textarea

app.post("/saveInvention", async (req, res) => {
  const { pdf_text, project_id, u_id } = req.body;

  try {
    const newInvention = new Invention({
      pdf_text: pdf_text,
      project_id: project_id,
      u_id: u_id,
    });

    const savedInvention = await newInvention.save();
    res.status(201).json({ success: true, data: savedInvention });
  } catch (err) {
    console.error("Error saving invention data", err);
    res
      .status(400)
      .json({ success: false, message: "Error saving the invention" });
  }
});

//
app.post("/generateReport", upload.single("file"), async (req, res) => {
  const { u_id, keywords, text } = req.body;
  const project_id = req.body.project_id || localStorage.getItem("project_id"); // Pass project_id from client
  const file = req.file;

  try {
    // Fetch existing project from database using project_id and u_id
    const project = await db.getProject(project_id, u_id);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Process file or text if provided, update project if needed
    const updatedText = file
      ? await extractTextFromFile(file)
      : text || project.text;
    const report = await generateReport(updatedText, JSON.parse(keywords));

    // Update project in database if necessary
    await db.updateProject(project_id, { text: updatedText, report });

    res.json({ success: true, text: updatedText });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Failed to generate report", details: error.message });
  }
});
//*************************************** */ File upload Endpoint

// API to get students from same department
app.get("/api/department-students", async (req, res) => {
  try {
    const { u_id } = req.query;
    
    if (!u_id) {
      return res.status(400).json({ error: "User ID is required" });
    }
    
    // Get current user to find their department
    const currentUser = await Registration.findOne({ u_id: Number(u_id) });
    
    if (!currentUser) {
      return res.status(404).json({ error: "User not found" });
    }
    
    // Check if user has department information
    if (!currentUser.department || !currentUser.department.dep_id) {
      return res.status(400).json({ error: "User department information is missing" });
    }
    
    // Find all students in the same department except current user
    const departmentStudents = await Registration.find({
      'department.dep_id': currentUser.department.dep_id,
      role: 'student',
      u_id: { $ne: Number(u_id) }
    }).select('u_id name email department');
    
    // Log for debugging
    console.log(`Found ${departmentStudents.length} students in department ${currentUser.department.dep_id}`);
    
    res.status(200).json({
      success: true,
      students: departmentStudents,
      currentUserDepartment: currentUser.department
    });
    
  } catch (error) {
    console.error("Error fetching department students:", error);
    res.status(500).json({ 
      error: "Failed to fetch department students",
      details: error.message 
    });
  }
});

// Update the /upload endpoint to handle members
// backend/server.js - Replace your existing /upload endpoint

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const u_id = req.body.u_id;
    if (!u_id)
      return res.status(400).json({ error: "User ID (u_id) is required." });

    const validUId = Number(u_id);
    if (isNaN(validUId))
      return res.status(400).json({ error: "Invalid User ID (u_id)." });

    // Parse department and role from request
    let department;
    let role = req.body.role || 'student';

    // Parse members from request
    let members = [];
    try {
      if (req.body.members) {
        members = JSON.parse(req.body.members);
      }
    } catch (e) {
      console.error("Error parsing members data:", e);
    }

    try {
      department = req.body.department ? JSON.parse(req.body.department) : null;
    } catch (e) {
      console.error("Error parsing department data:", e);
      return res.status(400).json({ error: "Invalid department data format." });
    }

    // Validate department data
    if (!department || !department.dep_id || !department.dep_name) {
      return res.status(400).json({ 
        error: "Department information is required (dep_id and dep_name)." 
      });
    }

    const textInput = req.body.text || "";
    const existingProjectId = req.body.project_id
      ? Number(req.body.project_id)
      : null;

    let extractedText = "";
    if (req.file) {
      console.log(
        `Processing uploaded file: ${req.file.originalname} (${req.file.mimetype})`
      );
      const fileBuffer = req.file.buffer;
      const fileType = req.file.mimetype;

      if (!fileBuffer || !fileType) {
        return res
          .status(400)
          .json({ error: "No file provided or invalid file." });
      }

      if (fileType === "application/pdf") {
        const data = await pdfParse(fileBuffer);
        extractedText = data.text;
        console.log(`Extracted ${extractedText.length} characters from PDF.`);
      } else if (
        fileType ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ) {
        const { value } = await mammoth.extractRawText({ buffer: fileBuffer });
        extractedText = value;
        console.log(`Extracted ${extractedText.length} characters from DOCX.`);
      } else {
        console.warn(`Unsupported file type uploaded: ${fileType}`);
        return res
          .status(400)
          .json({ error: "Unsupported file type. Please upload PDF or DOCX." });
      }
    } else if (textInput) {
      console.log("Processing text input.");
    } else {
      return res.status(400).json({ error: "No file or text input provided." });
    }

    const finalText =
      (extractedText || "") + (textInput ? "\n" + textInput : "");
    console.log(`Final text length for processing: ${finalText.length}`);

    if (!finalText || finalText.trim().length === 0) {
      console.error("Upload resulted in empty text content.");
      return res.status(400).json({
        error: "Could not extract text content from the provided input.",
      });
    }

    // Generate Title
    const generatedTitle = await generateInventionTitle(finalText);

    let project_id;
    let invention;
    let isNewProject = false;

    // Handle existing project
    if (existingProjectId) {
      console.log(
        `Attempting to update existing project: ${existingProjectId}`
      );
      invention = await Invention.findOne({
        project_id: existingProjectId,
        u_id: validUId,
      });
      if (!invention) {
        console.warn(
          `Project ${existingProjectId} not found for user ${validUId}. Cannot update.`
        );
        return res
          .status(404)
          .json({ error: "Project not found or you don't have access to it." });
      }
      
      // Update existing project
      invention.pdf_text = finalText;
      invention.project_title = generatedTitle;
      invention.department = {
        dep_id: department.dep_id,
        dep_name: department.dep_name
      };
      invention.role = role;
      
      // Update members if provided
      if (members && members.length > 0) {
        invention.members = members;
        invention.projectType = 'group';
      }
      
      project_id = existingProjectId;
      console.log(`Project ${project_id} found. Updating text, title, department, role, and members.`);
      
      // **NEW: Handle IDF revision for existing projects**
      // Get current IDF version
      const currentIDFVersion = await IDFVersion.findOne({
        project_id: project_id,
        is_current_version: true
      });
      
      if (currentIDFVersion) {
        // Create new IDF version
        const nextVersion = currentIDFVersion.version_number + 1;
        
        // Mark previous versions as not current
        await IDFVersion.updateMany(
          { project_id: project_id },
          { is_current_version: false }
        );
        
        // Create new version
        const newIDFVersion = new IDFVersion({
          project_id: project_id,
          u_id: validUId,
          version_number: nextVersion,
          idf_content: finalText,
          status: 'pending_evaluation',
          is_current_version: true
        });
        
        await newIDFVersion.save();
        
        // Update invention IDF tracking
        invention.current_idf_version = nextVersion;
        invention.idf_status = 'pending_evaluation';
        invention.can_access_innocheck = false;
      }
      
    } else {
      // Create New Project
      isNewProject = true;
      console.log("Creating a new project.");
      
      async function generateUniqueProjectId() {
        let new_project_id;
        let existingProject = true;
        let attempts = 0;
        const maxAttempts = 10;

        while (existingProject && attempts < maxAttempts) {
          new_project_id = Math.floor(Math.random() * 999999) + 1;
          existingProject = await Invention.findOne({
            project_id: new_project_id,
          });
          attempts++;
          if (existingProject)
            console.log(
              `Project ID ${new_project_id} already exists. Retrying...`
            );
        }
        if (attempts >= maxAttempts) {
          throw new Error(
            "Failed to generate a unique project ID after multiple attempts."
          );
        }
        console.log(`Generated unique project ID: ${new_project_id}`);
        return new_project_id;
      }

      project_id = await generateUniqueProjectId();

      invention = new Invention({
        project_id: project_id,
        u_id: validUId,
        pdf_text: finalText,
        project_title: generatedTitle,
        department: {
          dep_id: department.dep_id,
          dep_name: department.dep_name
        },
        role: role,
        members: members || [],
        projectType: members && members.length > 0 ? 'group' : 'individual',
        // **NEW: IDF tracking fields**
        current_idf_version: 1,
        idf_status: 'pending_evaluation',
        can_access_innocheck: false
      });
      console.log(`Prepared new invention document for project ${project_id} with department ${department.dep_name}`);
      
      // **NEW: Create initial IDF version**
      const initialIDFVersion = new IDFVersion({
        project_id: project_id,
        u_id: validUId,
        version_number: 1,
        idf_content: finalText,
        status: 'pending_evaluation',
        is_current_version: true
      });
      
      await initialIDFVersion.save();
      console.log(`Created initial IDF version for project ${project_id}`);
    }

    await invention.save();
    console.log(`Invention data for project ${project_id} saved successfully with department info.`);

    res.status(isNewProject ? 201 : 200).json({
      message: isNewProject
        ? "File processed, title generated, and new project created successfully!"
        : "Project updated successfully with new file content and title!",
      text: finalText,
      project_id: project_id,
      project_title: generatedTitle,
      department: invention.department,
      role: invention.role,
      members: invention.members,
      projectType: invention.projectType,
      // **NEW: IDF status fields**
      idf_status: invention.idf_status,
      current_idf_version: invention.current_idf_version,
      requires_novelty_evaluation: true
    });
  } catch (error) {
    console.error("Error in /upload route:", error);
    res.status(500).json({
      error: "Error processing upload",
      details: error.message || "An internal server error occurred.",
    });
  }
});


//*************************************** */ Endpoint to chat with PDF using Gemini API
app.post("/chat", async (req, res) => {
  try {
    const { query, project_id } = req.body;

    // Validate required fields
    if (!query || !project_id) {
      return res
        .status(400)
        .send({ error: "Both query and project_id are required." });
    }

    // Fetch the invention document from MongoDB
    const invention = await Invention.findOne({ project_id });
    if (!invention) {
      return res.status(404).send({ error: "Invention not found." });
    }

    const pdfText = invention.pdf_text;

    // Construct the prompt
    const prompt = `Based on the following document: ${pdfText}, answer the query: ${query}`;

    // Send the prompt to the Gemini API
    const response = await axios.post(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=" +
        GEMINI_API_KEY,
      {
        contents: [{ parts: [{ text: prompt }] }],
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    // Extract the answer from the response
    const answer = response.data.candidates[0].content.parts[0].text;
    res.status(200).send({ answer });
  } catch (error) {
    console.error("Error in /chat endpoint:", error.message);
    res.status(500).send({
      error: "Error communicating with Gemini API",
      details: error.message,
    });
  }
});

// *************************************** */

async function generateInventionTitle(text) {
  // Limit text sent to Gemini to avoid exceeding limits (e.g., first 10000 characters)
  const truncatedText = text.substring(0, 10000);
  const prompt = `Provide me a title for the provided invention content. Now the provided content may already have a title in it - if this is the case, return the exact title that is written in it. But many times, there won't be any title already in the given content. In that case, analyze the provided invention content deeply and generate a title for it. The final output should only contain the title, whether from the content itself or generated by you, with no extra content or headings:\n\n---\n\n${truncatedText}\n\n---\n\n`;
  try {
    console.log("Generating title with Gemini...");
    // Ensure GEMINI_API_KEY is accessible here (it should be from your setup)
    // Ensure axios is imported at the top of the file
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        // Optional: Add safety settings if needed
        // safetySettings: [
        //   { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
        //   // Add other categories as needed
        // ],
        generationConfig: {
          // Optional: Control output
          temperature: 0.6,
          topP: 0.9,
          topK: 40,
          maxOutputTokens: 50, // Limit tokens for title
          // stopSequences: ["\n"] // Stop at newline if title is single line
        },
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 45000, // Increased timeout for Gemini call (45 seconds)
      }
    );

    if (
      response.data &&
      response.data.candidates &&
      response.data.candidates[0].content &&
      response.data.candidates[0].content.parts &&
      response.data.candidates[0].content.parts[0].text
    ) {
      let title = response.data.candidates[0].content.parts[0].text.trim();
      // Clean up potential markdown or extra formatting
      title = title.replace(/[*#`]/g, "").replace(/\n/g, " ").trim();
      console.log("Generated Title:", title);
      return title || "Untitled Project"; // Return generated title or default
    } else {
      console.warn("Gemini response format unexpected:", response.data);
      // Check for blocked content
      if (response.data?.promptFeedback?.blockReason) {
        console.error(
          "Gemini prompt blocked:",
          response.data.promptFeedback.blockReason
        );
        return `Blocked Content - Check Logs`;
      }
      return "Untitled Project (Generation Error)";
    }
  } catch (error) {
    console.error(
      "Error generating invention title with Gemini:",
      error.response ? error.response.data : error.message
    );
    // Log specific Gemini error if available
    if (error.response && error.response.data && error.response.data.error) {
      console.error("Gemini API Error Details:", error.response.data.error);
    }
    return "Untitled Project (API Error)"; // Return default on error
  }
}
// EndPoint to count documents

app.get("/count", async (req, res) => {
  try {
    const count = await Invention.countDocuments();
    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: "Error counting documents", error });
  }
});
// New Endpoint created*****************
app.get("/api/getPdfText", async (req, res) => {
  const { project_id } = req.query;

  console.log("Received request for PDF with project_id:", project_id);

  if (!project_id) {
    return res.status(400).json({ error: "Project ID is required" });
  }

  try {
    // Try different data type formats for project_id to handle potential mismatches
    let invention = await Invention.findOne({ project_id: project_id });

    // If not found, try as string
    if (!invention) {
      console.log("Trying as string:", String(project_id));
      invention = await Invention.findOne({ project_id: String(project_id) });
    }

    // If still not found, try as number
    if (!invention && !isNaN(Number(project_id))) {
      console.log("Trying as number:", Number(project_id));
      invention = await Invention.findOne({ project_id: Number(project_id) });
    }

    if (!invention) {
      // If still not found, check if any inventions exist at all
      const count = await Invention.countDocuments();
      console.log(
        `No invention found with project_id ${project_id}. Total inventions in DB: ${count}`
      );
      return res.status(404).json({
        error: "No invention found with this project ID",
        project_id: project_id,
      });
    }

    console.log(
      "Invention found! PDF length:",
      invention.pdf_text?.length || 0
    );
    res.json({ pdf_text: invention.pdf_text });
  } catch (error) {
    console.error("Error fetching PDF text:", error);
    res.status(500).json({ error: "Failed to fetch PDF text" });
  }
});

// **************Invention Anlyzer Code Starts********

// --- Gemini API Setup ---
const geminiApiKey = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(geminiApiKey);
const geminiModel = genAI.getGenerativeModel({
  // Note: You mentioned earlier "gemini-1.5-pro" but if you need the newer version, adjust here.
  model: "gemini-2.5-pro",
});
// Add new model for flash version
const geminiFlashModel = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
});
const generationConfig = {
  temperature: 0.8,
  topP: 0.95,
  topK: 64,
  maxOutputTokens: 20000,
  responseMimeType: "text/plain",
};

/**
 * Runs a Gemini prompt and returns the text response.
 * Each call may take around 30 seconds.
 * @param {string} prompt - The prompt string.
 * @param {boolean} useFlashModel - Whether to use the flash model.
 * @returns {Promise<string>} - The Gemini response text.
 */
async function runGeminiPrompt(prompt, useFlashModel = false) {
  const startTime = performance.now();
  const promptId = Math.random().toString(36).substring(2, 10); // Generate a random ID for this prompt
  const modelName = useFlashModel ? "FLASH" : "PRO";
  console.log(
    `[PERF_LOG][GEMINI-${modelName}][${promptId}] Starting Gemini API call at ${new Date().toISOString()}`
  );
  console.log(
    `[PERF_LOG][GEMINI-${modelName}][${promptId}] Prompt first 100 chars: ${prompt.substring(
      0,
      100
    )}...`
  );

  try {
    const model = useFlashModel ? geminiFlashModel : geminiModel;
    const chatSession = model.startChat({
      generationConfig,
      history: [],
    });
    const result = await chatSession.sendMessage(prompt);
    const endTime = performance.now();
    const duration = (endTime - startTime) / 1000; // in seconds
    console.log(
      `[PERF_LOG][GEMINI-${modelName}][${promptId}] Completed in ${duration.toFixed(
        2
      )}s`
    );
    return result.response.text();
  } catch (error) {
    const endTime = performance.now();
    const duration = (endTime - startTime) / 1000; // in seconds
    console.error(
      `[PERF_LOG][GEMINI-${modelName}][${promptId}] Error after ${duration.toFixed(
        2
      )}s:`,
      error
    );
    throw error;
  }
}

// --- SERP API Helpers ---
const SERPAPI_KEY = process.env.SERPAPI_KEY;
/**
 * Searches for patents using the SERP API.
 * @param {string} query - The search query.
 * @param {number} num - Number of results to fetch (default 10).
 * @returns {Promise<Array>} - An array of result objects containing patent_id, title, assignee, and snippet.
 */

async function searchPatents(query, num = 20) {
  // Default num is now 20
  const startTime = performance.now();
  const queryId = Math.random().toString(36).substring(2, 10);
  console.log(
    `[PERF_LOG][SERP_PATENTS][${queryId}] Starting patent search for: "${query.substring(
      0,
      50
    )}..."`
  );

  try {
    const url = "https://serpapi.com/search";
    const params = {
      engine: "google_patents",
      q: query,
      num, // Use the passed-in num parameter
      api_key: SERPAPI_KEY,
      tbm: "patents", // Explicitly search patents
    };

    // Increased timeout for reliability
    const response = await axios.get(url, { params, timeout: 120000 });
    const results = response.data.organic_results || [];

    const endTime = performance.now();
    console.log(
      `[PERF_LOG][SERP_PATENTS][${queryId}] Completed in ${(
        (endTime - startTime) /
        1000
      ).toFixed(2)}s with ${results.length} results`
    );

    // Map results with better handling of missing fields
    return results.map((item) => ({
      patent_id: item.patent_id || null,
      title: item.title || "N/A",
      assignee: item.assignee || "N/A",
      snippet: item.snippet || "N/A",
      filing_date: item.filing_date || "N/A",
      inventor: item.inventor || "N/A",
      patent_link: item.patent_link || "",
      scholar_id: null,
      scholar_link: "",
      author: "",
      publication_date: item.publication_date || "N/A",
      is_scholar: false,
    }));
  } catch (error) {
    const endTime = performance.now();
    console.error(
      `[PERF_LOG][SERP_PATENTS][${queryId}] Error after ${(
        (endTime - startTime) /
        1000
      ).toFixed(2)}s:`,
      error.message
    );
    // Return empty array on error instead of throwing
    return [];
  }
}

async function searchScholarResults(query, num = 2) {
  // Default to 2 results
  const startTime = performance.now();
  const queryId = Math.random().toString(36).substring(2, 10);
  console.log(
    `[PERF_LOG][SERP_SCHOLAR][${queryId}] Starting scholar search for: "${query.substring(
      0,
      50
    )}..."`
  );

  try {
    const url = "https://serpapi.com/search";
    const params = {
      engine: "google_scholar", // Use the scholar engine
      q: query,
      num,
      api_key: SERPAPI_KEY,
    };
    const response = await axios.get(url, { params, timeout: 100000 });
    const results = response.data.organic_results || [];

    const endTime = performance.now();
    console.log(
      `[PERF_LOG][SERP_SCHOLAR][${queryId}] Completed in ${(
        (endTime - startTime) /
        1000
      ).toFixed(2)}s with ${results.length} results`
    );

    // Map results, extracting relevant fields and marking as scholar
    return results.map((item) => ({
      patent_id: null, // No patent_id for scholar results
      title: item.title || "",
      assignee: "", // Scholar results don't have assignees
      // Use publication_info.summary for snippet if available, otherwise snippet
      snippet: item.publication_info?.summary || item.snippet || "",
      filing_date: "", // No filing date
      inventor: "", // No inventor typically
      patent_link: "", // No direct patent link
      scholar_id: item.result_id || null, // Use result_id as scholar_id
      scholar_link: item.link || "",
      author:
        item.publication_info?.authors?.map((a) => a.name).join(", ") || "", // Extract authors
      publication_date: item.publication_info?.year || "", // Extract year
      is_scholar: true, // Mark as scholar result
    }));
  } catch (error) {
    const endTime = performance.now();
    console.error(
      `[PERF_LOG][SERP_SCHOLAR][${queryId}] Error after ${(
        (endTime - startTime) /
        1000
      ).toFixed(2)}s:`,
      error.message
    );
    // Don't throw, return empty array on error
    return [];
  }
}

// *** NEW function: searchScholarResults ***
// Specifically searches Google Scholar and formats results similarly
async function searchScholarResults(query, num = 2) {
  // Default to 2 results
  try {
    const url = "https://serpapi.com/search";
    const params = {
      engine: "google_scholar", // Use the scholar engine
      q: query,
      num,
      api_key: SERPAPI_KEY,
    };
    const response = await axios.get(url, { params, timeout: 100000 });
    const results = response.data.organic_results || [];

    // Map results, extracting relevant fields and marking as scholar
    return results.map((item) => ({
      patent_id: null, // No patent_id for scholar results
      title: item.title || "",
      assignee: "", // Scholar results don't have assignees
      // Use publication_info.summary for snippet if available, otherwise snippet
      snippet: item.publication_info?.summary || item.snippet || "",
      filing_date: "", // No filing date
      inventor: "", // No inventor typically
      patent_link: "", // No direct patent link
      scholar_id: item.result_id || null, // Use result_id as scholar_id
      scholar_link: item.link || "",
      author:
        item.publication_info?.authors?.map((a) => a.name).join(", ") || "", // Extract authors
      publication_date: item.publication_info?.year || "", // Extract year
      is_scholar: true, // Mark as scholar result
    }));
  } catch (error) {
    console.error(
      `Error in searchScholarResults for query "${query}":`,
      error.message
    );
    // Don't throw, return empty array on error
    return [];
    // throw error; // Original behavior
  }
}

/**
 * Retrieves full patent details using the SERP API's Google Patents Details endpoint.
 * Additionally, if a "description_link" is provided, fetches the full HTML description,
 * strips the HTML tags, and returns the full text.
 * If the stripped text is empty, falls back to using response.data.description or abstract.
 * Also returns the description_link.
 * @param {string} patentId - The patent ID.
 * @returns {Promise<Object>} - The patent details object with a "fullDescription" and "descriptionLink" field.
 */

async function getPatentDetails(patentId) {
  const startTime = performance.now();
  console.log(
    `[PERF_LOG][PATENT_DETAILS][${patentId}] Starting patent details fetch`
  );

  try {
    const url = "https://serpapi.com/search";
    const params = {
      engine: "google_patents_details",
      patent_id: patentId,
      api_key: SERPAPI_KEY,
    };

    // Step 1: Get initial patent details
    const detailsFetchStart = performance.now();
    console.log(
      `[PERF_LOG][PATENT_DETAILS][${patentId}] Fetching initial patent details`
    );
    const patentDetailsPromise = axios.get(url, {
      params,
      timeout: 120000,
    });

    // Step 2: Initialize variables
    let fullDescription = "";
    let abstract = "";
    let descriptionLink = "";
    let patentData = null;
    let claims = "";

    // Step 3: Wait for patent details
    try {
      const response = await patentDetailsPromise;
      const detailsFetchEnd = performance.now();
      console.log(
        `[PERF_LOG][PATENT_DETAILS][${patentId}] Initial details fetched in ${(
          (detailsFetchEnd - detailsFetchStart) /
          1000
        ).toFixed(2)}s`
      );

      patentData = response.data;
      abstract = patentData.abstract || "";
      descriptionLink = patentData.description_link;
      claims = patentData.claims || "";

      let assignees = [];
      if (patentData.assignees && Array.isArray(patentData.assignees)) {
        assignees = patentData.assignees;
      } else if (patentData.assignee) {
        assignees = [patentData.assignee]; // Wrap single assignee in an array
      }

      // Step 4: If we have a description link, fetch it in parallel
      if (descriptionLink) {
        // Start time for description fetch
        const descFetchStart = performance.now();
        console.log(
          `[PERF_LOG][PATENT_DETAILS][${patentId}] Fetching full description from link: ${descriptionLink}`
        );

        // Run both description fetching and HTML processing in parallel
        const [descResponse] = await Promise.all([
          axios
            .get(descriptionLink, {
              timeout: 120000,
              responseType: "text",
            })
            .catch((err) => {
              console.warn(
                `Warning: Could not fetch description link: ${err.message}`
              );
              return { data: patentData.description || "" };
            }),
        ]);

        const descFetchEnd = performance.now();
        console.log(
          `[PERF_LOG][PATENT_DETAILS][${patentId}] Description fetched in ${(
            (descFetchEnd - descFetchStart) /
            1000
          ).toFixed(2)}s`
        );

        // Process the HTML content
        const htmlProcessStart = performance.now();
        console.log(
          `[PERF_LOG][PATENT_DETAILS][${patentId}] Processing HTML content, size: ${descResponse.data.length} chars`
        );

        fullDescription = descResponse.data
          .replace(/<style[^>]*>.*<\/style>/gis, " ")
          .replace(/<script[^>]*>.*<\/script>/gis, " ")
          .replace(/<header[^>]*>.*<\/header>/gis, " ")
          .replace(/<footer[^>]*>.*<\/footer>/gis, " ")
          .replace(/<nav[^>]*>.*<\/nav>/gis, " ")
          .replace(/<img[^>]*>/gi, " ")
          .replace(/<a[^>]*>([^<]+)<\/a>/gi, "$1")
          .replace(/<[^>]+>/g, " ")
          .replace(/(&nbsp;|\s)+/g, " ")
          .trim();

        const htmlProcessEnd = performance.now();
        console.log(
          `[PERF_LOG][PATENT_DETAILS][${patentId}] HTML processing completed in ${(
            (htmlProcessEnd - htmlProcessStart) /
            1000
          ).toFixed(2)}s`
        );
        console.log(
          `[PERF_LOG][PATENT_DETAILS][${patentId}] Processed description size: ${fullDescription.length} chars`
        );
      } else {
        fullDescription = patentData.description || "";
        console.log(
          `[PERF_LOG][PATENT_DETAILS][${patentId}] No description link, using API description field: ${fullDescription.length} chars`
        );
      }

      // Truncate if necessary
      const MAX_DESC_LENGTH = 250000;
      if (fullDescription.length > MAX_DESC_LENGTH) {
        console.log(
          `[PERF_LOG][PATENT_DETAILS][${patentId}] Truncating description from ${fullDescription.length} to ${MAX_DESC_LENGTH} chars.`
        );
        fullDescription = fullDescription.substring(0, MAX_DESC_LENGTH);
      }

      const endTime = performance.now();
      console.log(
        `[PERF_LOG][PATENT_DETAILS][${patentId}] Completed in ${(
          (endTime - startTime) /
          1000
        ).toFixed(2)}s`
      );

      // Return enhanced response with claims
      return {
        ...patentData,
        fullDescription,
        descriptionLink,
        abstract,
        claims,
        title: patentData.title || "N/A",
        assignees: assignees || "N/A",
        filing_date: patentData.filing_date || "N/A",
        inventor: patentData.inventor || "N/A",
        publication_number: patentData.publication_number || "N/A",
      };
    } catch (error) {
      // Handle errors more gracefully
      console.error(
        `[PERF_LOG][PATENT_DETAILS][${patentId}] Error processing patent after ${(
          (performance.now() - startTime) /
          1000
        ).toFixed(2)}s:`,
        error.message
      );
      return {
        fullDescription: "",
        descriptionLink: "",
        abstract: "",
        claims: "",
        title: "Error Processing Patent",
        assignee: "N/A",
        filing_date: "N/A",
        inventor: "N/A",
        publication_number: patentId,
        error: error.message,
      };
    }
  } catch (error) {
    console.error(
      `[PERF_LOG][PATENT_DETAILS][${patentId}] Fatal error after ${(
        (performance.now() - startTime) /
        1000
      ).toFixed(2)}s:`,
      error.message
    );
    throw error;
  }
}

// --- Helper: Count Words ---
function countWords(text) {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// --- Prompt 1: Query Generation (Update) ---
function generatePrompt1(inventionText) {
  return `
  You are an expert patent searcher specialized in generating high-quality Google Patents search queries. You must perform internal brainstorming to identify invention's key words, find exhaustive set of synonyms, select relevant synonyms and deselect irrelevant ones so we can get best results only and then give the 3 queries at the end of the response. Do the brainstorming internally and don't give that output to me. The final output should be the queries at the end, wherein each query is enclosed within <h1> </h1> tags. In total, there should be 3 pair of <h1> </h1> tags and no more. No other tags to be used apart from the required h1 tags. Some general guidelines on how to use Google Patent are the use of Boolean operators such as OR to indicate detection of any of the key words (usually single word synonyms of a key words are separated by OR, also those key words need not be in double quotes), AND to indicate detection of all key words. We mostly don't want multi word phrases but if you do need to include them, they should be enclosed in double quotes. Also, the usage of wild cards such as * to replace any number of characters in a key word (for instance, car* means car and any other word starting with car such as cars). Sometimes, you can use NEAR keyword also coupled with others like (electric OR motor) NEAR (car OR vehicle). Don't use the minus (-) operator. Using all these operators/wildcards, detailed yet simple and specific queries have to be generated so that we can get the best result set. Don't use complicated codes or phrases in the queries. Use the queries that google patent database will actually give good results on.  Our biggest purpose is to create 3 best queries to find most relevant or closely similar prior art to our invention. You may combine or exclude terms to refine precision and recall. You can use up to 400 words in the total output of the queries– the queries should be targeted, detailed, specific, and exhaustive, covering various synonyms properly. I want the queries to be highly targetted so we can find novelty defeating prior art - so do the best ever job here. The final output (after free form brainstorming) must have the 3 queries, each enclosed within their respective <h1> </h1> tags. Before putting the queries in h1 tags, ensure that they will give actual results by verifying the syntax and seeing nothing wrong in them. The invention text is:
  ${inventionText}
  `;
}

// --- Prompt 2: Patent Selection (Update) ---
function generatePrompt2(inventionText, resultsText) {
  return `You are a highly analytical patent assessor with deep expertise in technical evaluation. Given the following invention description and a consolidated list of around 100 or fewer patent search results (each result includes the patent number, title, assignee, and a snippet), perform a comprehensive internal brainstorming analysis to determine which patent results are most relevant to the invention. In your analysis, consider technical details, synonyms, and context, and be sure to avoid selecting multiple patents from the same family or redundant entries. Do the brainstorming internally and don't give that output to me. Once the brainstorming is done, output exactly five unique patent IDs in the following format: \`patent/{publication_number}/en\` (for example, \`patent/US1234567B2/en\`), each enclosed within <h1> and </h1> tags and nothing else. The invention description is: ${inventionText} and the patent results are: ${resultsText}`;
}

// --- Prompt 3: Comparison (Update) ---
function generatePrompt3(keyFeatures, patentDescription) {
  return `You are an expert patent analyst. Your task is to perform a one on one exhaustive comparison between the provided key features of a new invention and the provided patent prior art description. You must perform brainstorming internally to analyze and scrutinize the key features against all the prior art embodiments listed in the prior art description. You must do the brainstorming internally but not give that as output at all. Immediately after the brainstorming is done, then you will provide a 3-column matrix of comparison between the key features and the prior art. The 3-column matrix would have 3 columns called Key Feature, Prior Art, and Overlap. In the key feature column, you will write the exact key feature; in the prior art column, you will write about how similar/dissimilar the prior art is to the key feature based on your interpretation; and in the Overlap column, you will write either Considerable, - (just the hyphen symbol, no other text), or Partial. Ensure that the entire table is properly provided with the pipe symbols separating the data within properly, including at the beginning and end of each row as well among other places. Finally, you will provide relevant excerpts from the prior art (only a couple of lines each that are most relevant) enclosed within a single pair of <h2> tags. Take around 300 words for the table matrix and around 200 words for the excerpts. Your output format should be such that the entire key feature matrix is enclosed within a single pair of <h1> tags and the excerpts within a single pair of <h2> tags. Ensure that the entire table is properly provided with the pipe symbols separating the data within properly, including at the beginning and end of each row as well among other places. Think step by step. The key features are: ${keyFeatures} and the prior art is: ${patentDescription}. Importantly: after concluding the internal brainstorming, you must provide the required 3-column matrix within a pair of h1 tags and then the relevant excerpts within a pair of h2 tags and no irrelevant content apart from these`;
}

// --- NEW: Prompt for Top 30 Selection ---
function generatePrompt_Top30Selection(inventionText, resultsText) {
  return `You are an expert patent searcher specialized in identifying potentially relevant prior art. Your task is to perform a preliminary screening of patent search results to identify the 30 most promising candidates for detailed analysis.

Given the invention description and approximately 120 patent search results (each with patent ID, title, assignee, and snippet), you must identify the 30 patents that show the highest potential for technical relevance.

SCREENING METHODOLOGY:
- Technical concept overlap: Look for patents mentioning similar technical elements, methods, or problems in title and snippet
- Snippet quality: Prioritize patents whose snippets contain substantive technical content rather than generic descriptions  
- Title relevance: Titles that describe specific technical solutions rather than broad categories
- Assignee diversity: Try to include patents from different organizations to ensure broad coverage
- Avoid clear mismatches: Exclude patents that are obviously in different technical domains despite keyword matches

INTERNAL ANALYSIS PROCESS:
1. Identify the core technical concepts from the invention
2. Scan each result for presence of relevant technical concepts in title and snippet
3. Weight patents that address similar technical problems or use similar technical approaches
4. Create mental buckets of patents by technical approach and select best representatives from each

OUTPUT REQUIREMENTS:
You must output EXACTLY 30 patent IDs in a numbered list format. Each line must follow this exact pattern:
<select>[NUMBER]. patent/[PUBLICATION_NUMBER]/en</select>

Example format:
<select>1. patent/US1234567B2/en</select>
<select>2. patent/WO2023123456A1/en</select>
... (continuing to exactly 30)

The invention description is: ${inventionText}

The patent search results are: ${resultsText}

Remember: Output exactly 30 selections in the specified format, no more, no less.`;
}

// --- NEW: Prompt for Final 5 Selection from Claims ---
function generatePrompt_Final5Selection(inventionText, patentsWithPartialDescriptions) {
  return `You are a patent prior art analyst with deep expertise in technical assessment. You have been provided with 30 pre-screened patents, each with their partial descriptions (first 50,000 characters), to make a final selection of the 5 most relevant prior art references.

IMPORTANT NOTE: You are seeing a substantial portion (up to 50,000 characters) of each patent's description. This extensive content typically includes the field of invention, background, summary, detailed description of embodiments, and often some claims. Use this comprehensive information to make a thorough assessment.

DESCRIPTION ANALYSIS METHODOLOGY:
With 50,000 characters available, you can analyze:

1. Field alignment: Complete understanding of the patent's technical domain
2. Problem-solution match: Full context of technical problems and their solutions
3. Technical approach similarity: Detailed methods, systems, and implementation details
4. Component overlap: Comprehensive mapping of technical elements to the invention
5. Embodiment variations: Multiple implementations that may relate to different aspects

SELECTION CRITERIA:
- Highest weight: Patents whose extensive descriptions show clear and comprehensive technical similarity
- Medium weight: Patents with strong relevance in core aspects but divergence in implementation
- Lower weight: Patents with transferable concepts or partial technical overlap
- Avoid: Patents that despite initial promise reveal fundamental differences in their detailed descriptions

The substantial descriptions provide deep insight into:
- Complete technical architecture
- Detailed implementation methods
- Multiple embodiments and variations
- Specific technical advantages and features
- Relationships between components

Perform systematic analysis:
1. Read all 30 partial descriptions thoroughly
2. Identify which 10-12 have strongest overall technical alignment
3. Among those, select the 5 with most comprehensive relevance
4. Consider both breadth and depth of technical overlap

The invention description is: ${inventionText}

The 30 patents with their partial descriptions are provided below: ${patentsWithPartialDescriptions}

Output EXACTLY 5 patent IDs in this format, each on its own line within h1 tags:
<h1>patent/[PUBLICATION_NUMBER]/en</h1>

Example:
<h1>patent/US1234567B2/en</h1>
<h1>patent/EP1234567B1/en</h1>
(continue for exactly 5 patents)`;
}

// --- NEW: Parser for Top 30 Selection ---
function parseTop30Selection(geminiOutput) {
  const selections = [];
  
  // Primary pattern: look for <select> tags
  const selectPattern = /<select>(\d+)\.\s*(patent\/[^<]+)<\/select>/g;
  let match;
  
  while ((match = selectPattern.exec(geminiOutput)) !== null) {
    selections.push(match[2].trim());
  }
  
  // Fallback pattern if AI doesn't use tags perfectly
  if (selections.length < 30) {
    const fallbackPattern = /(\d+)\.\s*(patent\/[\w\d]+\/\w+)/g;
    const fallbackMatches = geminiOutput.matchAll(fallbackPattern);
    
    for (const fbMatch of fallbackMatches) {
      const patentId = fbMatch[2].trim();
      if (!selections.includes(patentId)) {
        selections.push(patentId);
      }
    }
  }
  
  if (selections.length !== 30) {
    console.warn(`Expected 30 selections but got ${selections.length}`);
  }
  
  return selections.slice(0, 30); // Ensure max 30
}

// --- NEW Prompt 4: Patent Ranking (Add this) ---
function generatePrompt4(allComparisonTables, patentIds) {
  return `
  You are a patent relevance analyst with expertise in evaluating invention similarities. I will provide you with comparison tables for ${
    patentIds.length
  } different patents, each showing how they compare to key features of a new invention.

  ===== YOUR TASK =====

  STEP 1: TABLE ANALYSIS
  For each patent's comparison table:
  - The first column contains key features of the invention
  - The second column explains how the patent compares to each feature
  - The third column shows the overlap rating: "Considerable" (strong match), "Partial" (partial match), or "-" (no match)

  STEP 2: CALCULATE RELEVANCE SCORES
  For each patent:
  - Count occurrences of "Considerable" in the Overlap column
  - Count occurrences of "Partial" in the Overlap column 
  - Count occurrences of "-" in the Overlap column
  - Calculate total score = (Considerable_count × 2) + (Partial_count × 1)

  STEP 3: RANK THE PATENTS
  Assign ranks 1-${patentIds.length} where:
  - Rank 1 = Highest relevance score (most relevant)
  - Rank ${patentIds.length} = Lowest relevance score (least relevant)
  - For tied scores: patent with more "Considerable" ratings ranks higher
  - If still tied: patent with fewer "-" ratings ranks higher

  STEP 4: CREATE FEATURE SUMMARY
  For each patent, create a summary line:
  FOUND FEATURES: List the key features found in this patent (those with "Considerable" or "Partial" overlap)
   - Format as a cohesive sentence starting with "This reference covers..."
   - Mention the feature numbers (e.g., "features 1a, 2, and 3c...") and short description of how mapping is
   - Prioritize mentioning "Considerable" matches first, then "Partial"
   
  STEP 5: FORMAT OUTPUT
  Provide your complete analysis using this exact XML structure for each patent:

  <patent>
  <id>\${EXACT_PATENT_ID}</id>
  <rank>\${NUMERICAL_RANK}</rank>
  <found>\${FOUND_FEATURES_SUMMARY}</found>
  <considerable>\${COUNT_OF_CONSIDERABLE_MATCHES}</considerable>
  <partial>\${COUNT_OF_PARTIAL_MATCHES}</partial>
  <none>\${COUNT_OF_NO_MATCHES}</none>
  </patent>

  ===== INPUT DATA =====

  ${allComparisonTables
    .map(
      (table, index) => `
  PATENT ID: ${patentIds[index]}
  ${table}
  ------------------------------
  `
    )
    .join("\n\n")}

  ===== IMPORTANT NOTES =====
  
  1. Return exactly ${
    patentIds.length
  } <patent> blocks in order of descending relevance (highest rank first)
  2. Use the exact patent IDs as provided
  3. Make summary concise (under 80 words) but comprehensive
  4. Ensure your output is strictly formatted as specified - no additional text
  5. Include the count values to verify your calculations
  `;
}

// --- Add this function to parse the ranking output ---
function parsePrompt4Output(output) {
  if (!output || typeof output !== "string") {
    console.error("Invalid output from Prompt 4");
    return [];
  }

  // Extract <patent> blocks
  const patentBlocks = output.match(/<patent>[\s\S]*?<\/patent>/g) || [];

  return patentBlocks.map((block) => {
    // Extract data for each patent
    const idMatch = block.match(/<id>(.*?)<\/id>/);
    const rankMatch = block.match(/<rank>(.*?)<\/rank>/);
    const foundMatch = block.match(/<found>(.*?)<\/found>/);
    const considerableMatch = block.match(
      /<considerable>(.*?)<\/considerable>/
    );
    const partialMatch = block.match(/<partial>(.*?)<\/partial>/);
    const noneMatch = block.match(/<none>(.*?)<\/none>/);

    return {
      patentId: idMatch ? idMatch[1].trim() : "Unknown",
      rank: rankMatch ? parseInt(rankMatch[1].trim()) : 999,
      foundSummary: foundMatch
        ? foundMatch[1].trim()
        : "No feature summary available",
      metrics: {
        considerable: considerableMatch
          ? parseInt(considerableMatch[1].trim())
          : 0,
        partial: partialMatch ? parseInt(partialMatch[1].trim()) : 0,
        none: noneMatch ? parseInt(noneMatch[1].trim()) : 0,
      },
    };
  });
}

// NEW: Prompt for calculating the final novelty score based on the top patent.
function generatePrompt5_NoveltyScore(keyFeatures, topComparison) {
  return `
  You are an expert patent examiner tasked with assessing the novelty of an invention.
  Your goal is to provide a single, numerical novelty score out of 100.

  A score of 100 means the invention is completely novel and has no overlap with the provided prior art.
  A score of 0 means the invention is entirely anticipated by the prior art, with every key feature fully disclosed.

  You will be given the key features of the invention and a detailed comparison matrix against the single most relevant prior art document.

  ===== ANALYSIS CRITERIA =====
  1.  Review the 'Key Feature' column to understand the invention.
  2.  Review the 'Overlap' column ('Considerable', 'Partial', '-') to see the level of disclosure in the prior art.
  3.  'Considerable' overlap significantly reduces novelty.
  4.  'Partial' overlap moderately reduces novelty.
  5.  '-' (no overlap) indicates strong novelty for that feature.
  6.  Base your final score on the overall extent to which the prior art teaches or suggests the combination of key features.

  ===== INPUT DATA =====

  KEY FEATURES OF THE INVENTION:
  ${keyFeatures}

  COMPARISON WITH TOP PRIOR ART (Patent ID: ${topComparison.patentId}):
  ${topComparison.matrix}

  ===== OUTPUT INSTRUCTIONS =====
  Based on your expert analysis of the provided data, return ONLY a single integer number between 0 and 100 representing the final novelty score.
  Do NOT include the '%' symbol, any text, or any explanation. Your entire response must be just the number.
  `;
}

// --- Helper to Build a Consolidated Text Block from Patent Results ---
function buildResultsText(patentResults) {
  return patentResults
    .map(
      (result) =>
        `Patent ID: ${result.patent_id}, Title: ${result.title}, Assignee: ${result.assignee}, Snippet: ${result.snippet}`
    )
    .join(" || ");
}

// Add these new functions
/**
 * Helper function to extract a simplified patent number from a patent ID
 */
function extractPatentNumber(patentId) {
  if (!patentId) return "";
  return patentId.replace(/^patent\//, "").replace(/\/en$/, "");
}

/**
 * Post-processes a comparison matrix for better readability
 */
function postProcessMatrix(matrix, patentId) {
  if (!matrix) return "";

  const simplifiedPatentId = extractPatentNumber(patentId);

  // Replace "Prior Art" with "Search Result" in the column header
  let processedMatrix = matrix.replace(
    /\|\s*Prior Art\s*\|/i,
    "| Search Result |"
  );

  // Replace all instances of "prior art" with the patent number
  processedMatrix = processedMatrix.replace(
    /(P|p)rior (A|a)rt/g,
    simplifiedPatentId
  );

  return processedMatrix;
}

// REPLACE the original parsePrompt3Output with this updated version
function parsePrompt3Output(output, patentId) {
  const matrixMatch = output.match(/<h1>([\s\S]*?)<\/h1>/);
  let matrix = matrixMatch ? matrixMatch[1].trim() : "";

  // Post-process the matrix if a patent ID is provided
  if (patentId) {
    matrix = postProcessMatrix(matrix, patentId);
  }

  const excerptsMatch = output.match(/<h2>([\s\S]*?)<\/h2>/);
  const excerpts = excerptsMatch ? excerptsMatch[1].trim() : "";

  return { matrix, excerpts };
}

// --- Main Endpoint (Iteration 3) ---
// --- Main Endpoint (Asynchronous Version) ---
app.post("/api/process-invention", async (req, res) => {
  try {
    // Step 0: Validate input
    const { inventionText, keyFeatures } = req.body;
    if (!inventionText) {
      return res.status(400).json({ error: "inventionText is required" });
    }

    // Create a unique job ID
    const jobId = uuidv4();

    // Initialize job status
    jobQueue.set(jobId, {
      status: "processing",
      progress: 0,
      startTime: Date.now(),
      result: null,
      error: null,
    });

    // Process the invention analysis in the background
    processInventionAsync(jobId, inventionText, keyFeatures);

    // Return immediately with the job ID
    return res.status(202).json({
      jobId,
      status: "processing",
      message:
        "Invention analysis started. Check status with /api/process-invention/status/{jobId}",
    });
  } catch (err) {
    console.error("Error initiating invention analysis:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Add these new endpoints
// Status check endpoint
app.get("/api/process-invention/status/:jobId", (req, res) => {
  const { jobId } = req.params;

  if (!jobQueue.has(jobId)) {
    return res.status(404).json({ error: "Job not found" });
  }

  const job = jobQueue.get(jobId);
  return res.json({
    jobId,
    status: job.status,
    progress: job.progress,
    elapsedTime: Date.now() - job.startTime,
  });
});

// Results endpoint
app.get("/api/process-invention/result/:jobId", (req, res) => {
  const { jobId } = req.params;

  if (!jobQueue.has(jobId)) {
    return res.status(404).json({ error: "Job not found" });
  }

  const job = jobQueue.get(jobId);

  if (job.status !== "completed") {
    return res
      .status(400)
      .json({ error: "Job is not yet completed", status: job.status });
  }

  return res.json(job.result);
});

async function processInventionAsync(
  jobId,
  inventionText,
  providedKeyFeatures = null
) {
  const job = jobQueue.get(jobId);
  const startTime = performance.now();
  console.log(
    `[PERF_LOG][${jobId}] Starting invention analysis at ${new Date().toISOString()}`
  );

  try {
    // Step 1: Get Key Features
    const step1Start = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 1 - Key Features: Starting at ${new Date().toISOString()}`
    );
    job.progress = 10;
    let keyFeatures;
    if (providedKeyFeatures && providedKeyFeatures.trim() !== "") {
      console.log(
        `[Analyze Invention Log - Backend Step 1] Using provided key features for Job ${jobId}.`
      );
      keyFeatures = providedKeyFeatures
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      console.log(
        `[Analyze Invention Log - Backend Step 1.2] Provided Key Features (cleaned - first 200 chars):`,
        keyFeatures.substring(0, 200) + "..."
      );
    } else {
      console.log(
        `[Analyze Invention Log - Backend Step 1] Generating key features with Gemini for Job ${jobId}.`
      );
      const prompt4 = generatePrompt4(inventionText);
      const geminiResponse4 = await runGeminiPrompt(prompt4, true); // Use flash model for prompt4
      keyFeatures = geminiResponse4
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      console.log(
        `[Analyze Invention Log - Backend Step 1.2] Generated Key Features (cleaned - first 200 chars):`,
        keyFeatures.substring(0, 200) + "..."
      );
    }
    const step1End = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 1 - Key Features: Completed in ${(
        (step1End - step1Start) /
        1000
      ).toFixed(2)}s`
    );

    // Step 2: Generate Search Queries (TWO SETS IN PARALLEL)
    const step2Start = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 2 - Generate Queries: Starting at ${new Date().toISOString()}`
    );
    job.progress = 25;
    // Original prompt
    const prompt1 = generatePrompt1(inventionText);
    // Modified prompt with variation to get different results
    const prompt1Variation = generatePrompt1(
      inventionText +
        " Explore alternative embodiments and methods to achieve the same functional outcomes."
    );

    console.log(
      `[Analyze Invention Log - Backend Step 2] Running Prompt 1 in parallel (Generate Queries) for Job ${jobId}.`
    );

    // Run both prompt generations in parallel
    const [geminiResponse1, geminiResponse1Variation] = await Promise.all([
      runGeminiPrompt(prompt1),
      runGeminiPrompt(prompt1Variation),
    ]);

    // Extract queries from both responses
    const queries1 = [];
    const regex1 = /<h1>(.*?)<\/h1>/g;
    let match1;
    while ((match1 = regex1.exec(geminiResponse1)) !== null) {
      queries1.push(match1[1].trim());
    }

    const queries2 = [];
    let match2;
    while ((match2 = regex1.exec(geminiResponse1Variation)) !== null) {
      queries2.push(match2[1].trim());
    }

    // Combine all queries
    const queries = [...queries1, ...queries2].filter((q) => q.trim() !== "");

    console.log(
      `[Analyze Invention Log - Backend Step 2.1] Generated ${queries.length} SERP Queries (${queries1.length} from set 1, ${queries2.length} from set 2) for Job ${jobId}:`,
      JSON.stringify(queries, null, 2)
    );
    const step2End = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 2 - Generate Queries: Completed in ${(
        (step2End - step2Start) /
        1000
      ).toFixed(2)}s`
    );

    // Step 3: Fetch Patent Results from all queries in parallel
    const step3Start = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 3 - Fetch Patent Results: Starting at ${new Date().toISOString()}`
    );
    job.progress = 40;
    console.log(
      `[Analyze Invention Log - Backend Step 3] Fetching PATENT results for Job ${jobId}...`
    );

    // Search all queries in parallel with reduced results per query
    let patentResultsOnly = [];
    try {
      // Use Promise.allSettled instead of Promise.all to handle partial failures
      const settledResults = await Promise.allSettled(
        queries.map(async (query) => {
          console.log(
            `[Analyze Invention Log - Backend Step 3.1] Running PATENT SERP query for Job ${jobId}: "${query}"`
          );
          try {
            const results = await searchPatents(query, 20);
            console.log(
              `[Analyze Invention Log - Backend Step 3.2] Received ${results.length} PATENT results for query "${query}" (Job ${jobId})`
            );
            return results;
          } catch (queryError) {
            console.error(
              `Error in specific query "${query}":`,
              queryError.message
            );
            return []; // Return empty results but don't fail the whole batch
          }
        })
      );

      // Extract results from successful promises only
      patentResultsOnly = settledResults
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value)
        .flat();

      console.log(
        `[Analyze Invention Log - Backend Step 3.3] Total PATENT results fetched in parallel: ${patentResultsOnly.length}`
      );

      // Continue with empty results if nothing found rather than failing
      if (patentResultsOnly.length === 0) {
        console.warn(`No patent results found for any query in job ${jobId}`);
      }
    } catch (error) {
      // Log but DON'T rethrow the error - continue with whatever we have
      console.error(`Error in patent search process: ${error.message}`);
      patentResultsOnly = [];
    }

    // Deduplicate results based on patent_id
    const patentMap = new Map();
    patentResultsOnly.forEach((result) => {
      if (result.patent_id && !patentMap.has(result.patent_id)) {
        patentMap.set(result.patent_id, result);
      }
    });

    patentResultsOnly = Array.from(patentMap.values());
    console.log(
      `[Analyze Invention Log - Backend Step 3.3] Total unique PATENT results fetched: ${patentResultsOnly.length}`
    );

    // Step 3.5: Fetch Scholar Results Separately
    let scholarResultsOnly = [];
    if (queries.length > 0) {
      console.log(
        `[Analyze Invention Log - Backend Step 3.5] Fetching SCHOLAR results using first query for Job ${jobId}...`
      );
      scholarResultsOnly = await searchScholarResults(queries[0], 2); // Using the first query
      console.log(
        `[Analyze Invention Log - Backend Step 3.6] Received ${scholarResultsOnly.length} SCHOLAR results (Job ${jobId})`
      );
    } else {
      console.log(
        `[Analyze Invention Log - Backend Step 3.5] No queries generated, skipping Scholar search.`
      );
    }

    // Combine Patent and Scholar results for the final output, but filter for selection prompt
    const allResults = [...patentResultsOnly, ...scholarResultsOnly];
    const patentResultsForSelection = allResults.filter(
      (result) => !result.is_scholar
    ); // Use this for Prompt 2 input
    console.log(
      `[Analyze Invention Log - Backend Step 3.7] Total combined results: ${allResults.length}. Using ${patentResultsForSelection.length} patents for selection prompt.`
    );
    const step3End = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 3 - Fetch Patent Results: Completed in ${(
        (step3End - step3Start) /
        1000
      ).toFixed(2)}s`
    );

    // Step 4: Build consolidated text for Top 30 Selection
    const step4Start = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 4 - Build Results Text: Starting at ${new Date().toISOString()}`
    );
    const resultsText = buildResultsText(patentResultsForSelection);
    console.log(
      `[Analyze Invention Log - Backend Step 4] Built consolidated patent results text for Top 30 Selection (Job ${jobId})`
    );
    const step4End = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 4 - Build Results Text: Completed in ${(
        (step4End - step4Start) /
        1000
      ).toFixed(2)}s`
    );

    // Step 4.5: Select Top 30 Patents
    const step4_5Start = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 4.5 - Select Top 30: Starting at ${new Date().toISOString()}`
    );
    job.progress = 50;
    const promptTop30 = generatePrompt_Top30Selection(inventionText, resultsText);
    console.log(`[Analyze Invention] Running Top 30 Selection for Job ${jobId}.`);
    const geminiResponseTop30 = await runGeminiPrompt(promptTop30);
    const top30PatentIds = parseTop30Selection(geminiResponseTop30);
    console.log(`[Analyze Invention] Selected ${top30PatentIds.length} patents for detailed analysis`);
    const step4_5End = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 4.5 - Select Top 30: Completed in ${(
        (step4_5End - step4_5Start) /
        1000
      ).toFixed(2)}s`
    );

    // Step 4.6: Fetch Details for Top 30 (parallel)
    const step4_6Start = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 4.6 - Fetch Top 30 Details: Starting at ${new Date().toISOString()}`
    );
    job.progress = 55;
    console.log(`[Analyze Invention] Fetching details for 30 patents...`);

    const detailsPromises = top30PatentIds.map(async (patentId) => {
      const details = await getPatentDetails(patentId);
      return {
        patentId,
        details,
        claims: details.claims || "",
        description: details.fullDescription || "",
        descriptionLink: details.descriptionLink || ""
      };
    });

    const top30Details = await Promise.all(detailsPromises);
    console.log(`[Analyze Invention] Fetched details for ${top30Details.length} patents`);
    const step4_6End = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 4.6 - Fetch Top 30 Details: Completed in ${(
        (step4_6End - step4_6Start) /
        1000
      ).toFixed(2)}s`
    );

    // Step 4.7: Build partial descriptions text for final selection with 50K chars
    const step4_7Start = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 4.7 - Build Partial Descriptions (50K chars): Starting at ${new Date().toISOString()}`
    );

    const patentsWithPartialDescriptions = top30Details.map(p => {
      // Extract first 50,000 characters from description
      const partialDescription = (p.description || p.details.abstract || '').substring(0, 50000);
      
      return `Patent ID: ${p.patentId}
Title: ${p.details.title || 'N/A'}
Assignee: ${p.details.assignee || 'N/A'}
Filing Date: ${p.details.filing_date || 'N/A'}
Partial Description (50K chars): ${partialDescription}`;
    }).join('\n\n---\n\n');

    const step4_7End = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 4.7 - Build Partial Descriptions: Completed in ${(
        (step4_7End - step4_7Start) /
        1000
      ).toFixed(2)}s`
    );

    // Step 5: Select Final 5 from partial descriptions
    const step5Start = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 5 - Select Final 5: Starting at ${new Date().toISOString()}`
    );
    job.progress = 65;
    const promptFinal5 = generatePrompt_Final5Selection(inventionText, patentsWithPartialDescriptions);
    console.log(`[Analyze Invention] Running Final 5 Selection from partial descriptions (50K chars each)...`);
    const geminiResponseFinal5 = await runGeminiPrompt(promptFinal5);

    // Parse final 5 selections
    const selectedPatentIdsRaw = [];
    const regex2 = /<h1>(.*?)<\/h1>/g;
    let match3;
    while ((match3 = regex2.exec(geminiResponseFinal5)) !== null) {
      selectedPatentIdsRaw.push(match3[1].trim());
    }
        
    const selectedPatentIds = selectedPatentIdsRaw
      .map((id) => {
        let normalizedId = id;
        
        // NEW CLEANING LOGIC: Remove ** wrapping if present
        if (normalizedId.includes('**')) {
          normalizedId = normalizedId.replace(/\*\*/g, '');
        }
        
        // NEW CLEANING LOGIC: Remove duplicate patent/ prefixes
        normalizedId = normalizedId.replace(/^(patent\/)+/g, 'patent/');
        
        // Existing normalization logic
        if (!normalizedId.startsWith("patent/"))
          normalizedId = "patent/" + normalizedId;
        if (!normalizedId.endsWith("/en") && !/\/[a-z]{2}$/.test(normalizedId))
          normalizedId = normalizedId + "/en";
        return normalizedId;
      })
      .filter((id) => id !== "patent//en");

    const uniqueSelectedPatentIds = [...new Set(selectedPatentIds)].slice(0, 5);
    console.log(
      `[Analyze Invention Log - Backend Step 5] Selected Final Patent IDs for Job ${jobId}:`,
      JSON.stringify(uniqueSelectedPatentIds, null, 2)
    );
    const step5End = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 5 - Select Final 5: Completed in ${(
        (step5End - step5Start) /
        1000
      ).toFixed(2)}s`
    );

    // Step 6: Process Selected Patents (using stored details)
    const step6Start = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 6 - Process Selected Patents: Starting at ${new Date().toISOString()}`
    );
    job.progress = 75;
    console.log(
      `[Analyze Invention Log - Backend Step 6] Starting detailed analysis for ${uniqueSelectedPatentIds.length} selected patents (Job ${jobId})...`
    );
    
    const comparisonPromises = uniqueSelectedPatentIds.map(
      async (patentId, index) => {
        const patentStartTime = performance.now();
        console.log(
          `[PERF_LOG][${jobId}] Processing Patent ${index + 1}/${
            uniqueSelectedPatentIds.length
          } (${patentId}): Starting at ${new Date().toISOString()}`
        );
        console.log(
          `[Analyze Invention Log - Backend Step 6.0] Processing Patent ID: ${patentId} (Job ${jobId})`
        );
        try {
          // Find stored details from top30Details
          const storedPatentData = top30Details.find(d => d.patentId === patentId);

          if (!storedPatentData) {
            // If not in top30Details (shouldn't happen), fetch it
            console.warn(`Patent ${patentId} not found in top30Details, fetching...`);
            const details = await getPatentDetails(patentId);
            storedPatentData = {
              patentId,
              details,
              description: details.fullDescription || "",
              descriptionLink: details.descriptionLink || ""
            };
          }

          // Find matching patent in original SERP results for bibliographic data
          const matchingPatent = patentResultsForSelection.find(
            (result) => result.patent_id === patentId
          );

          console.log(
            `[Analyze Invention Log - Backend Step 6.0.1] Using stored details for ${patentId} (Job ${jobId})`
          );

          const patentDescription = storedPatentData.description;
          const descriptionWordCount = countWords(patentDescription);

          // Generate comparison (PROMPT 3)
          const prompt3StartTime = performance.now();
          console.log(
            `[PERF_LOG][${jobId}][${patentId}] Prompt 3 (Comparison): Starting at ${new Date().toISOString()}`
          );
          const prompt3 = generatePrompt3(keyFeatures, patentDescription);
          console.log(
            `[Analyze Invention Log - Backend Step 6.4] Running Prompt 3 (Comparison) for Patent ${patentId} (Job ${jobId}).`
          );
          const geminiResponse3 = await runGeminiPrompt(prompt3);
          const prompt3EndTime = performance.now();
          console.log(
            `[PERF_LOG][${jobId}][${patentId}] Prompt 3 (Comparison): Completed in ${(
              (prompt3EndTime - prompt3StartTime) /
              1000
            ).toFixed(2)}s`
          );

          // Parse response
          const parseStartTime = performance.now();
          console.log(
            `[PERF_LOG][${jobId}][${patentId}] Parse response: Starting`
          );
          const parsed = parsePrompt3Output(geminiResponse3, patentId);
          const parseEndTime = performance.now();
          console.log(
            `[PERF_LOG][${jobId}][${patentId}] Parse response: Completed in ${(
              (parseEndTime - parseStartTime) /
              1000
            ).toFixed(2)}s`
          );
          console.log(
            `[Analyze Invention Log - Backend Step 6.6] Parsed Matrix & Excerpts for Patent ${patentId} (Job ${jobId})`
          );

          // Enhanced details with proper handling of assignees and inventors
          const enhancedDetails = {
            title: storedPatentData.details.title || matchingPatent?.title || "",
            assignee: matchingPatent?.assignee || storedPatentData.details.assignee || "",
            assignees: matchingPatent?.assignee
              ? [matchingPatent.assignee]
              : Array.isArray(storedPatentData.details.assignees)
              ? storedPatentData.details.assignees
              : storedPatentData.details.assignee
              ? [storedPatentData.details.assignee]
              : [],
            filing_date:
              storedPatentData.details.filing_date || matchingPatent?.filing_date || "",
            inventor: matchingPatent?.inventor || storedPatentData.details.inventor || "",
            inventors: matchingPatent?.inventor
              ? [{ name: matchingPatent.inventor }]
              : Array.isArray(storedPatentData.details.inventors)
              ? storedPatentData.details.inventors
              : storedPatentData.details.inventor
              ? [{ name: storedPatentData.details.inventor }]
              : [],
            abstract: storedPatentData.details.abstract || "",
            snippet: matchingPatent?.snippet || storedPatentData.details.abstract || "",
            pdf: storedPatentData.details.pdf,
            publication_number: storedPatentData.details.publication_number,
            country: storedPatentData.details.country,
            publication_date: storedPatentData.details.publication_date,
          };

          console.log(
            `[Analyze Invention Log - Backend Step 6.7] Enhanced Details for Patent ${patentId} (Job ${jobId}).`
          );

          const patentEndTime = performance.now();
          console.log(
            `[PERF_LOG][${jobId}] Processing Patent ${index + 1}/${
              uniqueSelectedPatentIds.length
            } (${patentId}): Completed in ${(
              (patentEndTime - patentStartTime) /
              1000
            ).toFixed(2)}s`
          );

          return {
            patentId,
            details: enhancedDetails,
            matrix: parsed.matrix,
            excerpts: parsed.excerpts,
            descriptionWordCount,
            descriptionLink: storedPatentData.descriptionLink,
          };
        } catch (error) {
          console.error(`Error processing patent ${patentId}:`, error);
          const patentEndTime = performance.now();
          console.log(
            `[PERF_LOG][${jobId}] Processing Patent ${index + 1}/${
              uniqueSelectedPatentIds.length
            } (${patentId}): Failed after ${(
              (patentEndTime - patentStartTime) /
              1000
            ).toFixed(2)}s`
          );
          return {
            patentId,
            error: `Failed to process patent: ${error.message}`,
            details: {
              title: `Error processing ${extractPatentNumber(patentId)}`,
            },
            matrix: "",
            excerpts: "",
          };
        }
      }
    );

    const comparisons = await Promise.all(comparisonPromises);
    console.log(
      `[Analyze Invention Log - Backend Step 6.8] Completed parallel processing for all selected patents (Job ${jobId}).`
    );
    const step6End = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 6 - Process Selected Patents: Completed in ${(
        (step6End - step6Start) /
        1000
      ).toFixed(2)}s`
    );

    // Step 7: NEW - Rank Patents by Relevance
    const step7Start = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 7 - Rank Patents: Starting at ${new Date().toISOString()}`
    );
    job.progress = 90;
    console.log(
      `[Analyze Invention Log - Backend Step 7] Ranking patents by relevance for Job ${jobId}...`
    );

    // Only proceed if we have valid comparisons
    if (comparisons.length > 0 && comparisons.some((comp) => comp.matrix)) {
      try {
        // Extract matrices and patent IDs for ranking
        const comparisonMatrices = comparisons
          .map((comp) => comp.matrix || "")
          .filter(Boolean);
        const comparisonPatentIds = comparisons
          .map((comp) => comp.patentId)
          .filter((id, i) => comparisons[i].matrix);

        if (comparisonMatrices.length > 0) {
          // Generate ranking prompt
          const prompt4 = generatePrompt4(
            comparisonMatrices,
            comparisonPatentIds
          );
          console.log(
            `[Analyze Invention Log - Backend Step 7.1] Running Prompt 4 (Ranking) for Job ${jobId}.`
          );
          const geminiResponse4 = await runGeminiPrompt(prompt4, true); // Use flash model for prompt4
          console.log(`
            ========== START PROMPT4 OUTPUT ==========
            ${geminiResponse4}
            ========== END PROMPT4 OUTPUT ==========
            `);
          console.log(
            `[Analyze Invention Log - Backend Step 7.2] Received ranking data for Job ${jobId}.`
          );

          // Parse ranking output
          const patentRankings = parsePrompt4Output(geminiResponse4);
          console.log(
            `[Analyze Invention Log - Backend Step 7.3] Parsed ${patentRankings.length} patent rankings for Job ${jobId}.`
          );

          // Create a map for easier lookup
          const rankingMap = new Map();
          patentRankings.forEach((ranking) => {
            rankingMap.set(ranking.patentId, ranking);
          });

          // Enhance comparisons with ranking info
          comparisons.forEach((comp) => {
            if (rankingMap.has(comp.patentId)) {
              const ranking = rankingMap.get(comp.patentId);
              comp.rank = ranking.rank;
              comp.foundSummary = ranking.foundSummary;
              comp.missingSummary = ranking.missingSummary;
              comp.metrics = ranking.metrics;
            }
          });

          // Sort comparisons by rank
          comparisons.sort((a, b) => (a.rank || 999) - (b.rank || 999));
        }
      } catch (error) {
        console.error(`Error during patent ranking for Job ${jobId}:`, error);
        // Continue without ranking if there's an error
      }
    }
    const step7End = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 7 - Rank Patents: Completed in ${(
        (step7End - step7Start) /
        1000
      ).toFixed(2)}s`
    );



        // NEW: Step 7.5 - Calculate Novelty Score
    const step7_5_Start = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 7.5 - Calculate Novelty Score: Starting at ${new Date().toISOString()}`
    );
    let noveltyScore = null; // Default to null
    try {
      const topRankedComparison = comparisons.find(c => c.rank === 1);

      if (topRankedComparison && topRankedComparison.matrix) {
        console.log(`[Analyze Invention Log - Backend Step 7.5] Generating novelty score based on top patent: ${topRankedComparison.patentId}`);
        const prompt5 = generatePrompt5_NoveltyScore(keyFeatures, topRankedComparison);
        const geminiResponse5 = await runGeminiPrompt(prompt5, true); // Use flash model for efficiency
        
        const score = parseInt(geminiResponse5.trim());
        if (!isNaN(score) && score >= 0 && score <= 100) {
          noveltyScore = score;
          console.log(`[Analyze Invention Log - Backend Step 7.6] Novelty score calculated: ${noveltyScore}%`);
        } else {
          console.warn(`[Analyze Invention Log - Backend Step 7.6] Could not parse a valid score from Gemini response: "${geminiResponse5}"`);
        }
      } else {
        console.log(`[Analyze Invention Log - Backend Step 7.5] Skipping novelty score calculation: No top-ranked patent with a comparison matrix found.`);
      }
    } catch (error) {
      console.error(`Error during novelty score calculation for Job ${jobId}:`, error);
      // Continue without a score if this step fails
    }
    const step7_5_End = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Step 7.5 - Calculate Novelty Score: Completed in ${(
        (step7_5_End - step7_5_Start) /
        1000
      ).toFixed(2)}s`
    );
    // Step 8: Assemble Final Result
    job.progress = 95;
    const finalResult = {
      keyFeatures,
      queries,
      patentResults: allResults,
      selectedPatentIds: uniqueSelectedPatentIds,
      comparisons,
      noveltyScore,
    };

    // Store the final result and mark job as completed
    job.progress = 100;
    job.status = "completed";
    job.result = finalResult;

    const endTime = performance.now();
    const totalTime = (endTime - startTime) / 1000; // Convert to seconds
    console.log(
      `[PERF_LOG][${jobId}] Job completed successfully with total execution time: ${totalTime.toFixed(
        2
      )} seconds`
    );
    console.log(`[PERF_LOG][${jobId}] ==== TIMING SUMMARY ====`);
    console.log(
      `[PERF_LOG][${jobId}] Step 1 (Key Features): ${(
        (step1End - step1Start) /
        1000
      ).toFixed(2)}s`
    );
    console.log(
      `[PERF_LOG][${jobId}] Step 2 (Generate Queries): ${(
        (step2End - step2Start) /
        1000
      ).toFixed(2)}s`
    );
    console.log(
      `[PERF_LOG][${jobId}] Step 3 (Fetch Patent Results): ${(
        (step3End - step3Start) /
        1000
      ).toFixed(2)}s`
    );
    console.log(
      `[PERF_LOG][${jobId}] Step 4 (Build Results Text): ${(
        (step4End - step4Start) /
        1000
      ).toFixed(2)}s`
    );
    console.log(
      `[PERF_LOG][${jobId}] Step 4.5 (Select Top 30): ${(
        (step4_5End - step4_5Start) /
        1000
      ).toFixed(2)}s`
    );
    console.log(
      `[PERF_LOG][${jobId}] Step 4.6 (Fetch Top 30 Details): ${(
        (step4_6End - step4_6Start) /
        1000
      ).toFixed(2)}s`
    );
    console.log(
      `[PERF_LOG][${jobId}] Step 5 (Select Final 5): ${(
        (step5End - step5Start) /
        1000
      ).toFixed(2)}s`
    );
    console.log(
      `[PERF_LOG][${jobId}] Step 6 (Process Selected Patents): ${(
        (step6End - step6Start) /
        1000
      ).toFixed(2)}s`
    );
    console.log(
      `[PERF_LOG][${jobId}] Step 7 (Rank Patents): ${(
        (step7End - step7Start) /
        1000
      ).toFixed(2)}s`
    );
    console.log(`[PERF_LOG][${jobId}] ==== END TIMING SUMMARY ====`);
    console.log(
      `[PERF_LOG][${jobId}] Step 7.5 (Novelty Score): ${(
        (step7_5_End - step7_5_Start) /
        1000
      ).toFixed(2)}s`
    );
    // Cleanup timeout
    setTimeout(() => {
      if (jobQueue.has(jobId)) {
        jobQueue.delete(jobId);
        console.log(`Job ${jobId} removed from queue after timeout`);
      }
    }, 3600000);
  } catch (error) {
    console.error(`Error processing job ${jobId}:`, error);
    job.status = "failed";
    job.error = error.message;
    console.error(
      `[Analyze Invention Log - Backend ERROR] Job ${jobId} failed:`,
      error
    );
    const endTime = performance.now();
    console.log(
      `[PERF_LOG][${jobId}] Job failed after ${(
        (endTime - startTime) /
        1000
      ).toFixed(2)} seconds`
    );
  }
}

// **************Invention Analyzer code ends*********

// *************IDS Docx file download code Starts**********
function prepareIdsDataForTemplate(formData) {
  const data = {
    // Header fields - these are repeated in your template, docxtemplater will fill all occurrences
    Application_No: formData.applicationNo || "",
    Filled_On: formData.filingDate || "",
    Inventor: formData.firstNamedInventor || "",
    Art_Unit: formData.artUnit || "",
    Examiner_Name: formData.examinerName || "",
    Docket_Number: formData.attorneyDocketNumber || "",

    // Signature fields
    Signature: formData.signatureDetails?.signature || "",
    Date_Signed: formData.signatureDetails?.date || "", // Template shows "Date (YYYY-MM-DD)"
    Name_Print: formData.signatureDetails?.name || "",
    Registration_Number: formData.signatureDetails?.registrationNumber || "",

    // Certification Statement Marks (assuming template has [${CERT_STMT_1_MARK}] etc.)
    CERT_STMT_1_MARK: formData.certificationOption === "1" ? "X" : " ",
    CERT_STMT_2_MARK: formData.certificationOption === "2" ? "X" : " ",
  };

  // Max rows based on your template's explicit placeholders (e.g., ... and ...1)
  const MAX_ROWS_PER_TABLE = 2;

  // U.S. Patents
  (formData.usPatents || []).slice(0, MAX_ROWS_PER_TABLE).forEach((p, i) => {
    const suffix = i === 0 ? "" : i.toString(); // "" for first item, "1" for second, etc.
    data[`u_Examiner_Initial${suffix}`] = p.examinerInitial || "";
    data[`u_Cite_Number${suffix}`] = p.citeNo || "";
    data[`u_Patent_Number${suffix}`] = p.patentNumber || "";
    data[`u_Kind_Code${suffix}`] = p.kindCode || "";
    data[`u_Issue_Date${suffix}`] = p.issueDate || "";
    data[`u_Name_of_Pantentee${suffix}`] = p.patentee || ""; // Template uses "Pantentee"
    data[`u_Relevant_Passage${suffix}`] = p.relevantPassage || "";
  });
  // Fill remaining placeholders with empty strings if data is less than MAX_ROWS
  for (let i = (formData.usPatents || []).length; i < MAX_ROWS_PER_TABLE; i++) {
    const suffix = i === 0 ? "" : i.toString();
    data[`u_Examiner_Initial${suffix}`] = "";
    data[`u_Cite_Number${suffix}`] = "";
    data[`u_Patent_Number${suffix}`] = "";
    data[`u_Kind_Code${suffix}`] = "";
    data[`u_Issue_Date${suffix}`] = "";
    data[`u_Name_of_Pantentee${suffix}`] = "";
    data[`u_Relevant_Passage${suffix}`] = "";
  }

  // U.S. Patent Application Publications
  (formData.usPublications || [])
    .slice(0, MAX_ROWS_PER_TABLE)
    .forEach((p, i) => {
      const suffix = i === 0 ? "" : i.toString();
      data[`Examiner_Initial${suffix}`] = p.examinerInitial || ""; // Template uses Examiner_Initial (no 'u_')
      data[`Cite_Number${suffix}`] = p.citeNo || ""; // Template uses Cite_Number
      data[`us_publication${suffix}`] = p.publicationNumber || ""; // Template uses us_publication
      data[`Kind_Code${suffix}`] = p.kindCode || ""; // Template uses Kind_Code
      data[`Publication_Date${suffix}`] = p.publicationDate || ""; // Template uses Publication_Date
      data[`Name_of_Pantentee${suffix}`] = p.patentee || ""; // Template uses Name_of_Pantentee
      data[`Relevant_Passage${suffix}`] = p.relevantPassage || ""; // Template uses Relevant_Passage
    });
  for (
    let i = (formData.usPublications || []).length;
    i < MAX_ROWS_PER_TABLE;
    i++
  ) {
    const suffix = i === 0 ? "" : i.toString();
    data[`Examiner_Initial${suffix}`] = "";
    data[`Cite_Number${suffix}`] = "";
    data[`us_publication${suffix}`] = "";
    data[`Kind_Code${suffix}`] = "";
    data[`Publication_Date${suffix}`] = "";
    data[`Name_of_Pantentee${suffix}`] = "";
    data[`Relevant_Passage${suffix}`] = "";
  }

  // Foreign Patent Documents
  (formData.foreignPatents || [])
    .slice(0, MAX_ROWS_PER_TABLE)
    .forEach((p, i) => {
      const suffix = i === 0 ? "" : i.toString();
      data[`Foreign_Examiner_Initial${suffix}`] = p.examinerInitial || "";
      data[`Foreign_Cite_Number${suffix}`] = p.citeNo || "";
      data[`Foreign_Number${suffix}`] = p.foreignNumber || "";
      data[`Foreign_Code${suffix}`] = p.countryCode || "";
      data[`Foreign_Kind_Code${suffix}`] = p.kindCode || "";
      data[`Foreign_Date${suffix}`] = p.publicationDate || "";
      data[`Foreign_Pantentee${suffix}`] = p.patentee || ""; // Template uses "Pantentee"
      data[`Foreign_Relevant_Passage${suffix}`] = p.relevantPassage || "";
      data[`Foreign_T5_Mark${suffix}`] = p.translation ? "X" : " "; // For the T5 column checkmark
    });
  for (
    let i = (formData.foreignPatents || []).length;
    i < MAX_ROWS_PER_TABLE;
    i++
  ) {
    const suffix = i === 0 ? "" : i.toString();
    data[`Foreign_Examiner_Initial${suffix}`] = "";
    data[`Foreign_Cite_Number${suffix}`] = "";
    data[`Foreign_Number${suffix}`] = "";
    data[`Foreign_Code${suffix}`] = "";
    data[`Foreign_Kind_Code${suffix}`] = "";
    data[`Foreign_Date${suffix}`] = "";
    data[`Foreign_Pantentee${suffix}`] = "";
    data[`Foreign_Relevant_Passage${suffix}`] = "";
    data[`Foreign_T5_Mark${suffix}`] = " ";
  }

  // Non-Patent Literature Documents
  // Your template has `${PATENT_Examiner_Initial}`, `${PATENT_Cite_Number}`, `${PATENT_Number}` for NPL.
  // This seems like a copy-paste from the US Patents section.
  // I'll map to these for now, assuming `PATENT_Number` should be the `description`.
  // Ideally, NPL placeholders should be distinct (e.g., NPL_Description).
  (formData.nonPatentLit || [])
    .slice(0, MAX_ROWS_PER_TABLE)
    .forEach((npl, i) => {
      const suffix = i === 0 ? "" : i.toString(); // "" for first item, "1" for second
      data[`PATENT_Examiner_Initial${suffix}`] = npl.examinerInitial || ""; // Using template's placeholder
      data[`PATENT_Cite_Number${suffix}`] = npl.citeNo || ""; // Using template's placeholder
      data[`PATENT_Number${suffix}`] = npl.description || ""; // Assuming this is for description
      data[`NPL_T5_Mark${suffix}`] = npl.translation ? "X" : " "; // Assuming a placeholder for NPL T5 mark
    });
  for (
    let i = (formData.nonPatentLit || []).length;
    i < MAX_ROWS_PER_TABLE;
    i++
  ) {
    const suffix = i === 0 ? "" : i.toString();
    data[`PATENT_Examiner_Initial${suffix}`] = "";
    data[`PATENT_Cite_Number${suffix}`] = "";
    data[`PATENT_Number${suffix}`] = "";
    data[`NPL_T5_Mark${suffix}`] = " ";
  }

  return data;
}

// *************QuickForms Helper Functions (CORRECTED)**********

function prepareADSDataForTemplate(formData) {
  console.log("ADS Input Data:", JSON.stringify(formData, null, 2));

  // Get first inventor data
  const firstInventor =
    formData.inventors && formData.inventors.length > 0
      ? formData.inventors[0]
      : {};

  // Get first applicant data
  const firstApplicant =
    formData.applicants && formData.applicants.length > 0
      ? formData.applicants[0]
      : {};

  // Get first representative data
  const firstRep =
    formData.representatives && formData.representatives.length > 0
      ? formData.representatives[0]
      : {};

  // Get first assignee data
  const firstAssignee =
    formData.assignees && formData.assignees.length > 0
      ? formData.assignees[0]
      : {};

  const result = {
    // Basic Application Info - using exact template field names
    titleOfInvention: formData.titleOfInvention || "",
    attorneyDocketNumber: formData.attorneyDocketNumber || "",
    applicationNumber: formData.applicationNumber || "",
    applicationType: formData.applicationType || "",
    subjectMatter: formData.subjectMatter || "",
    totalDrawingSheets: formData.totalDrawingSheets || "",
    suggestedFigureForPublication: formData.suggestedFigureForPublication || "",
    filingDate: formData.filingDate || "",
    customerNumber: formData.customerNumber || "",
    correspondenceEmail: formData.correspondenceEmail || "",

    // First Inventor Fields (ADS template uses these exact names)
    prefix: firstInventor.prefix || "",
    givenName: firstInventor.givenName || "",
    middleName: firstInventor.middleName || "",
    familyName: firstInventor.familyName || "",
    suffix: firstInventor.suffix || "",
    residenceCity: firstInventor.residenceCity || "",
    residenceState: firstInventor.residenceState || "",
    residenceCountry: firstInventor.residenceCountry || "",
    mailingAddress1: firstInventor.mailingAddress1 || "",
    mailingAddress2: firstInventor.mailingAddress2 || "",
    mailingCity: firstInventor.mailingCity || "",
    mailingState: firstInventor.mailingState || "",
    mailingPostalCode: firstInventor.mailingPostalCode || "",
    mailingCountry: firstInventor.mailingCountry || "",

    // Applicant Fields (using first applicant)
    address1: firstApplicant.address1 || "",
    address2: firstApplicant.address2 || "",
    city: firstApplicant.city || "",
    stateProvince: firstApplicant.stateProvince || "",
    country: firstApplicant.country || "",
    postalCode: firstApplicant.postalCode || "",
    phoneNumber: firstApplicant.phoneNumber || "",
    faxNumber: firstApplicant.faxNumber || "",
    emailAddress: firstApplicant.emailAddress || "",

    // Representative Fields
    registrationNumber: firstRep.registrationNumber || "",

    // Domestic Benefits (first one)
    priorApplicationNumber:
      formData.domesticBenefits && formData.domesticBenefits.length > 0
        ? formData.domesticBenefits[0].priorApplicationNumber || ""
        : "",
    continuityType:
      formData.domesticBenefits && formData.domesticBenefits.length > 0
        ? formData.domesticBenefits[0].continuityType || ""
        : "",

    // Foreign Priority (first one)
    foreignApplicationNumber:
      formData.foreignPriorities && formData.foreignPriorities.length > 0
        ? formData.foreignPriorities[0].foreignApplicationNumber || ""
        : "",
    foreignCountry:
      formData.foreignPriorities && formData.foreignPriorities.length > 0
        ? formData.foreignPriorities[0].foreignCountry || ""
        : "",
    foreignFilingDate:
      formData.foreignPriorities && formData.foreignPriorities.length > 0
        ? formData.foreignPriorities[0].foreignFilingDate || ""
        : "",
    accessCode:
      formData.foreignPriorities && formData.foreignPriorities.length > 0
        ? formData.foreignPriorities[0].accessCode || ""
        : "",

    // Some fields that might be needed (keeping from ADS template analysis)
    Docket_Number: formData.attorneyDocketNumber || "",
    Application_No: formData.applicationNumber || "",
    Inventor: `${firstInventor.givenName || ""} ${
      firstInventor.familyName || ""
    }`.trim(),
  };

  console.log("ADS Output Data:", JSON.stringify(result, null, 2));
  return result;
}

function prepareCoverSheetDataForTemplate(formData) {
  console.log("Cover Sheet Input Data:", JSON.stringify(formData, null, 2));

  const firstInventor =
    formData.inventors && formData.inventors.length > 0
      ? formData.inventors[0]
      : {};
  const firstApplicant =
    formData.applicants && formData.applicants.length > 0
      ? formData.applicants[0]
      : {};

  const result = {
    // Inventor name fields (Cover Sheet template format)
    prefix: firstInventor.prefix || "",
    givenName: firstInventor.givenName || "",
    middleName: firstInventor.middleName || "",
    familyName: firstInventor.familyName || "",
    suffix: firstInventor.suffix || "",

    // Residence fields
    residenceCity: firstInventor.residenceCity || "",
    residenceState: firstInventor.residenceState || "",
    residenceCountry: firstInventor.residenceCountry || "",

    // Mailing address fields
    mailingAddress1: firstInventor.mailingAddress1 || "",
    mailingAddress2: firstInventor.mailingAddress2 || "",
    mailingCity: firstInventor.mailingCity || "",
    mailingState: firstInventor.mailingState || "",
    mailingPostalCode: firstInventor.mailingPostalCode || "",
    mailingCountry: firstInventor.mailingCountry || "",

    // Application fields
    titleOfInvention: formData.titleOfInvention || "",
    totalDrawingSheets: formData.totalDrawingSheets || "",

    // Contact fields
    firm_name: formData.correspondenceFirmName || "",
    phone: formData.correspondenceTelephone || "",
    email: formData.correspondenceEmail || "",

    // Fee amount
    fee: formData.totalFeeAmount || "",
  };

  console.log("Cover Sheet Output Data:", JSON.stringify(result, null, 2));
  return result;
}

function prepareDeclarationDataForTemplate(formData) {
  console.log("Declaration Input Data:", JSON.stringify(formData, null, 2));

  const firstInventor =
    formData.inventors && formData.inventors.length > 0
      ? formData.inventors[0]
      : {};

  const result = {
    // Basic fields that Declaration template expects
    titleOfInvention: formData.titleOfInvention || "",
    pctApplicationNumber: formData.pctApplicationNumber || "",
    filingDate: formData.filingDate || "",

    // Inventor fields (Declaration template format)
    prefix: firstInventor.prefix || "",
    givenName: firstInventor.givenName || "",
    middleName: firstInventor.middleName || "",
    familyName: firstInventor.familyName || "",
    suffix: firstInventor.suffix || "",

    // Additional fields based on template analysis
    residenceCity: firstInventor.residenceCity || "",
    residenceState: firstInventor.residenceState || "",
    residenceCountry: firstInventor.residenceCountry || "",
    mailingAddress1: firstInventor.mailingAddress1 || "",
    mailingAddress2: firstInventor.mailingAddress2 || "",
    mailingCity: firstInventor.mailingCity || "",
    mailingState: firstInventor.mailingState || "",
    mailingPostalCode: firstInventor.mailingPostalCode || "",
    mailingCountry: firstInventor.mailingCountry || "",
  };

  console.log("Declaration Output Data:", JSON.stringify(result, null, 2));
  return result;
}

// *************QuickForms Helper Functions End**********

app.post("/api/download-ids-form", async (req, res) => {
  try {
    const formData = req.body;
    console.log("Received form data for DOCX generation:", formData);

    const templatePath = path.join(
      __dirname,
      "templates",
      "IDS_Form_Template.docx"
    ); // Ensure this path is correct
    const content = fs.readFileSync(templatePath, "binary");

    const zip = new PizZip(content);
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      nullGetter: () => "", // Return empty string for undefined/null tags
      delimiters: {
        start: "${",
        end: "}",
      },
    });

    const templateData = prepareIdsDataForTemplate(formData);
    console.log("Data being passed to docxtemplater:", templateData);

    doc.render(templateData);

    const buf = doc.getZip().generate({
      type: "nodebuffer",
      compression: "DEFLATE",
    });

    const fileName = `IDS_Form_Populated_${Date.now()}.docx`;
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    res.send(buf);
  } catch (error) {
    console.error("Error generating DOCX:", error);
    // Log specific docxtemplater errors if available
    if (error.properties && error.properties.errors) {
      error.properties.errors.forEach((err) => console.error(err));
    }
    res.status(500).json({
      message: "Error generating DOCX file",
      error: error.message,
      details: error.properties || error.stack,
    });
  }
});
// *************IDS Docx file download code Ends**********



// *************QuickForms DOCX Download Code Starts**********



// Individual ADS Download
app.post("/api/download-ads", async (req, res) => {
  try {
    const formData = req.body;
    console.log("Received ADS form data:", JSON.stringify(formData, null, 2));

    const templatePath = path.join(__dirname, "templates", "ADS_Template.docx");
    if (!fs.existsSync(templatePath)) {
      return res.status(404).json({ message: "ADS template not found" });
    }

    const content = fs.readFileSync(templatePath, "binary");
    const pizZip = new PizZip(content);
    const doc = new Docxtemplater(pizZip, {
      paragraphLoop: true,
      linebreaks: true,
      nullGetter: () => "",
      delimiters: { start: "${", end: "}" },
    });

    const templateData = prepareADSDataForTemplate(formData);
    console.log("ADS Template Data:", JSON.stringify(templateData, null, 2));

    doc.render(templateData);

    const buf = doc.getZip().generate({
      type: "nodebuffer",
      compression: "DEFLATE",
    });

    const fileName = `ADS_Populated_${Date.now()}.docx`;
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    res.send(buf);
  } catch (error) {
    console.error("Error generating ADS:", error);
    if (error.properties && error.properties.errors) {
      error.properties.errors.forEach((err) => console.error(err));
    }
    res.status(500).json({
      message: "Error generating ADS file",
      error: error.message,
    });
  }
});

// Individual Cover Sheet Download
app.post("/api/download-cover-sheet", async (req, res) => {
  try {
    const formData = req.body;
    console.log(
      "Received Cover Sheet form data:",
      JSON.stringify(formData, null, 2)
    );

    const templatePath = path.join(
      __dirname,
      "templates",
      "Cover_Sheet_Template.docx"
    );
    if (!fs.existsSync(templatePath)) {
      return res
        .status(404)
        .json({ message: "Cover Sheet template not found" });
    }

    const content = fs.readFileSync(templatePath, "binary");
    const pizZip = new PizZip(content);
    const doc = new Docxtemplater(pizZip, {
      paragraphLoop: true,
      linebreaks: true,
      nullGetter: () => "",
      delimiters: { start: "${", end: "}" },
    });

    const templateData = prepareCoverSheetDataForTemplate(formData);
    console.log(
      "Cover Sheet Template Data:",
      JSON.stringify(templateData, null, 2)
    );

    doc.render(templateData);

    const buf = doc.getZip().generate({
      type: "nodebuffer",
      compression: "DEFLATE",
    });

    const fileName = `CoverSheet_Populated_${Date.now()}.docx`;
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    res.send(buf);
  } catch (error) {
    console.error("Error generating Cover Sheet:", error);
    if (error.properties && error.properties.errors) {
      error.properties.errors.forEach((err) => console.error(err));
    }
    res.status(500).json({
      message: "Error generating Cover Sheet file",
      error: error.message,
    });
  }
});

// Individual Declaration Download
app.post("/api/download-declaration", async (req, res) => {
  try {
    const formData = req.body;
    console.log(
      "Received Declaration form data:",
      JSON.stringify(formData, null, 2)
    );

    const templatePath = path.join(
      __dirname,
      "templates",
      "Declaration_Template.docx"
    );
    if (!fs.existsSync(templatePath)) {
      return res
        .status(404)
        .json({ message: "Declaration template not found" });
    }

    const content = fs.readFileSync(templatePath, "binary");
    const pizZip = new PizZip(content);
    const doc = new Docxtemplater(pizZip, {
      paragraphLoop: true,
      linebreaks: true,
      nullGetter: () => "",
      delimiters: { start: "${", end: "}" },
    });

    const templateData = prepareDeclarationDataForTemplate(formData);
    console.log(
      "Declaration Template Data:",
      JSON.stringify(templateData, null, 2)
    );

    doc.render(templateData);

    const buf = doc.getZip().generate({
      type: "nodebuffer",
      compression: "DEFLATE",
    });

    const fileName = `Declaration_Populated_${Date.now()}.docx`;
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    res.send(buf);
  } catch (error) {
    console.error("Error generating Declaration:", error);
    if (error.properties && error.properties.errors) {
      error.properties.errors.forEach((err) => console.error(err));
    }
    res.status(500).json({
      message: "Error generating Declaration file",
      error: error.message,
    });
  }
});

// Keep the ZIP endpoint as backup but fix it
app.post("/api/download-quick-forms", async (req, res) => {
  try {
    const formData = req.body;
    console.log(
      "Received form data for Quick Forms DOCX generation:",
      formData
    );

    const zip = new JSZip();
    const templateDir = path.join(__dirname, "templates");
    const docTypes = [
      {
        name: "ADS",
        template: "ADS_Template.docx",
        prepareFn: prepareADSDataForTemplate,
      },
      {
        name: "CoverSheet",
        template: "Cover_Sheet_Template.docx",
        prepareFn: prepareCoverSheetDataForTemplate,
      },
      {
        name: "Declaration",
        template: "Declaration_Template.docx",
        prepareFn: prepareDeclarationDataForTemplate,
      },
    ];

    for (const docType of docTypes) {
      try {
        const templatePath = path.join(templateDir, docType.template);
        if (!fs.existsSync(templatePath)) {
          console.error(`Template file not found: ${templatePath}`);
          continue;
        }

        const content = fs.readFileSync(templatePath, "binary");
        const pizZip = new PizZip(content);
        const doc = new Docxtemplater(pizZip, {
          paragraphLoop: true,
          linebreaks: true,
          nullGetter: () => "",
          delimiters: { start: "${", end: "}" },
        });

        const templateData = docType.prepareFn(formData);
        console.log(
          `${docType.name} Template Data:`,
          JSON.stringify(templateData, null, 2)
        );

        doc.render(templateData);

        const buf = doc.getZip().generate({
          type: "nodebuffer",
          compression: "DEFLATE",
        });

        zip.file(`${docType.name}_Populated_${Date.now()}.docx`, buf);
        console.log(`${docType.name}.docx populated successfully.`);
      } catch (renderError) {
        console.error(`Error rendering ${docType.name}.docx:`, renderError);
        if (renderError.properties && renderError.properties.errors) {
          renderError.properties.errors.forEach((err) => console.error(err));
        }
        zip.file(
          `${docType.name}_ERROR.txt`,
          `Failed to generate ${docType.name}.docx. Error: ${renderError.message}`
        );
      }
    }

    if (Object.keys(zip.files).length === 0) {
      return res.status(500).json({
        message:
          "No documents could be generated. Check server logs and template paths.",
      });
    }

    const zipBuffer = await zip.generateAsync({
      type: "nodebuffer",
      compression: "DEFLATE",
    });
    const zipFileName = `QuickForms_Package_${Date.now()}.zip`;

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${zipFileName}"`
    );
    res.setHeader("Content-Type", "application/zip");
    res.send(zipBuffer);
  } catch (error) {
    console.error("Error generating Quick Forms ZIP:", error);
    res.status(500).json({
      message: "Error generating Quick Forms ZIP package",
      error: error.message,
    });
  }
});

app.post('/api/ids-form', async (req, res) => {
  try {
    const formData = req.body;

    if (!formData.applicationNumber || typeof formData.applicationNumber !== 'string' || formData.applicationNumber.trim() === '') {
      return res.status(400).json({ message: "Application Number is required and must be a non-empty string." });
    }
    
    // Ensure date fields are correctly formatted or null
    if (formData.filingDate && isNaN(new Date(formData.filingDate).getTime())) {
        formData.filingDate = null; // Or handle as error
    } else if (formData.filingDate) {
        formData.filingDate = new Date(formData.filingDate);
    }

    if (formData.signature && formData.signature.date && isNaN(new Date(formData.signature.date).getTime())) {
        formData.signature.date = null; // Or handle as error
    } else if (formData.signature && formData.signature.date) {
        formData.signature.date = new Date(formData.signature.date);
    }
    
    // Sanitize array fields to ensure they are arrays
    formData.usPatents = Array.isArray(formData.usPatents) ? formData.usPatents : [];
    formData.usPatentApplications = Array.isArray(formData.usPatentApplications) ? formData.usPatentApplications : [];
    formData.foreignPatents = Array.isArray(formData.foreignPatents) ? formData.foreignPatents : [];
    formData.nonPatentLiterature = Array.isArray(formData.nonPatentLiterature) ? formData.nonPatentLiterature : [];


    const options = { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true };
    
    // Using applicationNumber as the unique key for finding and updating/inserting
    const savedIDS = await IDS.findOneAndUpdate(
      { applicationNumber: formData.applicationNumber },
      formData, // The $set operator is implicitly applied by findOneAndUpdate for top-level fields
      options
    );

    res.status(200).json(savedIDS);
  } catch (error) {
    console.error("Error saving IDS form data:", error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: "Validation Error", errors: error.errors });
    }
    res.status(500).json({ message: "Server error while saving IDS form.", error: error.message });
  }
});

app.get('/api/ids-form/by-project', async (req, res) => {
  try {
    const { project_id } = req.query;
    const u_id = req.query.u_id;
    
    if (!project_id) {
      return res.status(400).json({ error: "Project ID is required" });
    }

    console.log(`Searching for IDS with project_id: ${project_id}${u_id ? `, u_id: ${u_id}` : ''}`);
    
    // Try different query approaches to maximize chances of finding the document
    let query = { project_id: String(project_id) };
    let idsDocument = null;
    
    // First attempt: with string project_id (and u_id if provided)
    if (u_id) {
      query.u_id = Number(u_id);
    }
    idsDocument = await IDS.findOne(query);
    
    // Second attempt: with numeric project_id if applicable
    if (!idsDocument && !isNaN(Number(project_id))) {
      query.project_id = Number(project_id);
      idsDocument = await IDS.findOne(query);
    }
    
    // Third attempt: try with only project_id (in case u_id is causing issues)
    if (!idsDocument && u_id) {
      delete query.u_id;
      query.project_id = String(project_id);
      idsDocument = await IDS.findOne(query);
      
      // Fourth attempt: project_id as number without u_id
      if (!idsDocument && !isNaN(Number(project_id))) {
        query.project_id = Number(project_id);
        idsDocument = await IDS.findOne(query);
      }
    }
    
    // Debugging: Log what documents exist in the collection
    if (!idsDocument) {
      const count = await IDS.countDocuments();
      console.log(`No IDS document found. Total IDS documents in DB: ${count}`);
      if (count > 0) {
        const sample = await IDS.find().limit(3);
        console.log("Sample documents:", sample.map(doc => ({ 
          _id: doc._id,
          project_id: doc.project_id,
          u_id: doc.u_id,
          applicationNumber: doc.applicationNumber
        })));
      }
      return res.status(404).json({
        message: "IDS Form not found for this project.",
        project_id: project_id
      });
    }

    console.log(`Found IDS document with ID: ${idsDocument._id}`);
    res.status(200).json(idsDocument);
  } catch (error) {
    console.error("Error fetching IDS form data:", error);
    res.status(500).json({ 
      message: "Server error while fetching IDS form.", 
      error: error.message 
    });
  }
});

// *************QuickForms DOCX Download Code Ends**********

// POST endpoint to save or update a QForms document
app.post('/api/qforms', async (req, res) => {
  try {
    const formData = req.body;

    const options = { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true };

    // Save or update using applicationNumber as the unique key
    const savedQForm = await QForms.findOneAndUpdate(
      { applicationNumber: formData.applicationNumber },
      formData,
      options
    );

    res.status(200).json(savedQForm);
  } catch (error) {
    console.error("Error saving QForms data:", error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: "Validation Error", errors: error.errors });
    }
    res.status(500).json({ message: "Server error while saving QForms.", error: error.message });
  }
});

// GET endpoint to retrieve a QForms document by project_id and optionally u_id
app.get('/api/qforms/by-project', async (req, res) => {
  try {
    const { project_id, u_id } = req.query;

    console.log(`Searching for QForms with project_id: ${project_id}${u_id ? `, u_id: ${u_id}` : ''}`);

    let query = {};
    if (project_id) {
      query.project_id = mongoose.Types.ObjectId.isValid(project_id) ? new mongoose.Types.ObjectId(project_id) : project_id;
    }
    if (u_id) {
      query.u_id = mongoose.Types.ObjectId.isValid(u_id) ? new mongoose.Types.ObjectId(u_id) : u_id;
    }

    let qFormDocument = await QForms.findOne(query);

    // Second attempt: with only project_id (if u_id was provided and no result)
    if (!qFormDocument && u_id && project_id) {
      query = { project_id: mongoose.Types.ObjectId.isValid(project_id) ? new mongoose.Types.ObjectId(project_id) : project_id };
      qFormDocument = await QForms.findOne(query);
    }

    // Debugging: Log what documents exist in the collection
    if (!qFormDocument) {
      const count = await QForms.countDocuments();
      console.log(`No QForms document found. TotalLikelihood of QForms documents in DB: ${count}`);
      if (count > 0) {
        const sample = await QForms.find().limit(3);
        console.log("Sample documents:", sample.map(doc => ({
          _id: doc._id,
          project_id: doc.project_id,
          u_id: doc.u_id,
          applicationNumber: doc.applicationNumber,
          titleOfInvention: doc.titleOfInvention
        })));
      }
      return res.status(404).json({
        message: "QForms not found for this project.",
        project_id
      });
    }

    console.log(`Found QForms document with ID: ${qFormDocument._id}`);
    res.status(200).json(qFormDocument);
  } catch (error) {
    console.error("Error fetching QForms data:", error);
    res.status(500).json({
      message: "Server error while fetching QForms.",
      error: error.message
    });
  }
});




// Admin api start here

app.get("/api/admin/public/departments", async (req, res) => {
    try {
        const departments = await Department.find()
            .select('dep_id dep_name') // Only send necessary fields
            .sort({ dep_name: 1 });
        
        res.status(200).json({
            success: true,
            departments: departments
        });
    } catch (error) {
        console.error("Error fetching departments:", error);
        res.status(500).json({ 
            success: false,
            message: "Error fetching departments",
            departments: [] 
        });
    }
});

// --- Authentication Route ---
// This route is public and does not need authentication
app.use('/api/admin', authRoutes);
app.get("/api/admin/count", async(req,res) => {
  try{
    const RegistrationCount = await Registration.countDocuments();
    const ProfessorCount = await Professor.countDocuments();
    const DepartmentCount =await Department.countDocuments();
    const InventionCount = await Invention.countDocuments();



    res.status(200).json({
      registration: RegistrationCount,
      professor:ProfessorCount,
      department:DepartmentCount,
      invention:InventionCount
    });
  }
  catch(err){
    res.status(500).json({message:"Error counting documents", error:err.message});
  }
})
// --- Department Routes (Protected) ---
// Only an 'admin' can add a department
app.post("/api/admin/department", authMiddleware(['admin']), async (req, res) => {
    const { dep_id, dep_name } = req.body;
    try {
        const newDepartment = new Department({ dep_id, dep_name });
        await newDepartment.save();
        res.status(201).json({ message: "Department added Successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to add department", error });
    }
});

// Both 'admin' and 'professor' can view departments
app.get("/api/admin/get_department", async (req, res) => {
    try {
        const department = await Department.find().sort({ dep_id: 1 });
        res.status(200).json(department);
    } catch (error) {
        console.error("Error fetching departments:", error);
        res.status(500).json({ message: "Error fetching departments", error });
    }
});

// --- Professor Routes (Protected) ---
// Only an 'admin' can add a professor

app.post("/api/admin/add_professor", authMiddleware(['admin']), async (req, res) => {
    // MODIFIED: Destructure the new 'email' field from the request body
    const { professor_name, email, dep_id, password } = req.body;

    // MODIFIED: Update validation to include the 'email' field
    if (!professor_name || !email || !dep_id || !password) {
        return res.status(400).json({ message: "Professor name, email, department, and password are required" });
    }

    try {
        // Check if a professor with this email already exists
        const existingProfessor = await Professor.findOne({ email });
        if (existingProfessor) {
            return res.status(409).json({ message: "A professor with this email already exists." });
        }

        const counter = await Counter.findOneAndUpdate(
            { id: 'professor_id' }, { $inc: { seq: 1 } }, { new: true, upsert: true }
        );

        // MODIFIED: Add the 'email' field when creating the new Professor document
        const newProfessor = new Professor({
            professor_name,
            email, // Add the email here
            professor_id: counter.seq,
            dep_id,
            password,
        });

        await newProfessor.save();
        res.status(201).json({ message: "Professor added successfully", professor: newProfessor });
    } catch (error) {
        console.error("Error adding professor:", error);
        // Provide a more specific error message for duplicate keys if the initial check fails
        if (error.code === 11000) {
            return res.status(409).json({ message: "Duplicate field value entered. Professor email must be unique." });
        }
        res.status(500).json({ message: "Failed to add professor", error: error.message });
    }
});

// Both 'admin' and 'professor' can view professors
app.get("/api/admin/get_professor", authMiddleware(['admin', 'professor']), async (req, res) => {
    try {
        const professors = await Professor.find()
            .populate({ path: 'dep_id', model: 'Department', select: 'dep_name', foreignField: 'dep_id', localField: 'dep_id' })
            .sort({ professor_id: 1 });
        res.status(200).json(professors);
    } catch (error) {
        console.error("Error Fetching Professors:", error);
        res.status(500).json({ message: "Error fetching professors" });
    }
});

// Add this single API endpoint to your server.js file
app.get("/api/admin/student", authMiddleware(['admin', 'professor']), async (req, res) => {
  try {
    const userRole = req.user?.role;
    
    if (!userRole) {
      return res.status(400).json({ success: false, message: "User role not found" });
    }

    let initialMatch = { role: 'student' };

    if (userRole === 'professor') {
      const professorId = req.user.professor_id || req.user.id || req.user._id;
      const professor = await Professor.findOne({ 
        $or: [{ professor_id: Number(professorId) }, { professor_id: String(professorId) }] 
      });
      
      if (!professor) {
        return res.status(404).json({ success: false, message: "Professor profile not found" });
      }
      initialMatch['department.dep_id'] = professor.dep_id;
    }

    const students = await Registration.aggregate([
      { $match: initialMatch },
      {
        $lookup: {
          from: "innochecks",
          localField: "u_id",
          foreignField: "u_id",
          as: "inventionsData"
        }
      },
      {
        $addFields: {
          inventionScore: {
            $avg: {
              $map: {
                input: "$inventionsData",
                as: "inv",
                in: { $ifNull: [ { $toDouble: "$$inv.analyze_invention_data.noveltyScore" }, 0 ] }
              }
            }
          }
        }
      },
      { $sort: { createdAt: -1 } },
      
      // ========================== THE CORRECTED STAGE ==========================
      {
        $project: {
          // Use PURE INCLUSION mode. Only specify the fields you want to KEEP.
          // By not listing 'password' or 'inventionsData', they are automatically removed.
          _id: 1,
          u_id: 1,
          name: 1,
          email: 1,
          department: 1,
          createdAt: 1,
          inventionScore: 1
        }
      }
      // =======================================================================
    ]);

    // This final check ensures score is never null, which can break the frontend.
    const finalStudents = students.map(student => ({
        ...student,
        inventionScore: student.inventionScore || 0
    }));

    res.status(200).json({
      success: true,
      count: finalStudents.length,
      data: finalStudents,
      filteredBy: userRole === 'professor' ? 'department' : 'all'
    });
    
  } catch (error) {
    console.error("Error in /api/admin/student aggregation:", error);
    res.status(500).json({
      success: false,
      message: "An internal server error occurred while fetching student data.",
      error: error.message
    });
  }
});
// ===== PROJECT APPROVAL ENDPOINTS =====

app.put("/api/admin/projects/:projectId/approve", authMiddleware(['admin', 'professor']), async (req, res) => {
  try {
    const { projectId } = req.params;
    const userRole = req.user?.role;
    
    console.log("Approve request - User:", req.user);
    console.log("Project ID to approve:", projectId);
    
    // Find the project
    const project = await Invention.findOne({ 
      $or: [
        { project_id: Number(projectId) },
        { project_id: String(projectId) }
      ]
    });
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }
    
    // Check if already approved
    if (project.status === 'approved') {
      return res.status(400).json({
        success: false,
        message: "Project is already approved"
      });
    }
    
    // Get approver ID - FIXED: Use professor_id for professors
    let approverId;
    if (userRole === 'professor') {
      approverId = req.user.professor_id; // Use professor_id, not id
    } else {
      approverId = req.user.id || req.user._id;
    }
    
    // If professor, verify department match
    if (userRole === 'professor') {
      // Find professor using professor_id
      const professor = await Professor.findOne({ professor_id: Number(approverId) });
      
      if (!professor) {
        return res.status(404).json({
          success: false,
          message: "Professor profile not found"
        });
      }
      
      // Check department match
      if (Number(professor.dep_id) !== Number(project.department.dep_id)) {
        return res.status(403).json({
          success: false,
          message: "You can only approve projects from your department"
        });
      }
    }
    
    // Update using updateOne to avoid validation issues
    const updateResult = await Invention.updateOne(
      { _id: project._id },
      {
        $set: {
          status: 'approved',
          approvedBy: Number(approverId),
          approvedAt: new Date(),
          allowedModules: ['innocheck', 'provisiodraft', 'draftmaster', 'idspro', 'quickforms'], // FIXED: Changed 'provisional' to 'provisiodraft'
          declinedBy: null,
          declinedAt: null,
          declineReason: null
        }
      }
    );
    
    if (updateResult.modifiedCount === 0) {
      throw new Error("Failed to update project");
    }
    
    // Get approver name
    let approverName = 'Admin';
    if (userRole === 'professor') {
      const prof = await Professor.findOne({ professor_id: Number(approverId) });
      approverName = prof?.professor_name || 'Professor';
    }
    
    res.status(200).json({
      success: true,
      message: "Project approved successfully",
      data: {
        project_id: project.project_id,
        status: 'approved',
        approvedBy: approverName,
        approvedAt: new Date()
      }
    });
    
  } catch (error) {
    console.error("Error in approve endpoint:", error.message);
    res.status(500).json({
      success: false,
      message: "Server error while approving project",
      error: error.message
    });
  }
});

// Fixed decline endpoint
app.put("/api/admin/projects/:projectId/decline", authMiddleware(['admin', 'professor']), async (req, res) => {
  try {
    const { projectId } = req.params;
    const { reason } = req.body;
    const userRole = req.user?.role;
    
    console.log("Decline request - User:", req.user);
    console.log("Project ID to decline:", projectId);
    
    // Find the project
    const project = await Invention.findOne({ 
      $or: [
        { project_id: Number(projectId) },
        { project_id: String(projectId) }
      ]
    });
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }
    
    // Get decliner ID - FIXED: Use professor_id for professors
    let declinerId;
    if (userRole === 'professor') {
      declinerId = req.user.professor_id; // Use professor_id, not id
    } else {
      declinerId = req.user.id || req.user._id;
    }
    
    // If professor, verify department match
    if (userRole === 'professor') {
      const professor = await Professor.findOne({ professor_id: Number(declinerId) });
      
      if (!professor) {
        return res.status(404).json({
          success: false,
          message: "Professor profile not found"
        });
      }
      
      if (Number(professor.dep_id) !== Number(project.department.dep_id)) {
        return res.status(403).json({
          success: false,
          message: "You can only decline projects from your department"
        });
      }
    }
    
    // Update using updateOne
    const updateResult = await Invention.updateOne(
      { _id: project._id },
      {
        $set: {
          status: 'declined',
          declinedBy: Number(declinerId),
          declinedAt: new Date(),
          declineReason: reason || 'No reason provided',
          allowedModules: ['innocheck'],
          approvedBy: null,
          approvedAt: null
        }
      }
    );
    
    if (updateResult.modifiedCount === 0) {
      throw new Error("Failed to update project");
    }
    
    res.status(200).json({
      success: true,
      message: "Project declined successfully",
      data: {
        project_id: project.project_id,
        status: 'declined',
        declinedAt: new Date(),
        declineReason: reason || 'No reason provided'
      }
    });
    
  } catch (error) {
    console.error("Error in decline endpoint:", error.message);
    res.status(500).json({
      success: false,
      message: "Server error while declining project",
      error: error.message
    });
  }
});

// Also fix the projects list endpoint professor ID handling
app.get("/api/admin/projects", authMiddleware(['admin', 'professor']), async (req, res) => {
  try {
    const userRole = req.user?.role;
    
    console.log("User from token:", req.user);
    
    let query = {};
    
    // If professor, filter by department
    if (userRole === 'professor') {
      // FIXED: Use professor_id from token
      const professorId = req.user.professor_id;
      
      console.log("Looking for professor with ID:", professorId);
      
      const professor = await Professor.findOne({ professor_id: Number(professorId) });
      
      if (!professor) {
        console.error("Professor not found with professor_id:", professorId);
        
        return res.status(404).json({
          success: false,
          message: "Professor profile not found"
        });
      }
      
      console.log("Found professor:", professor.professor_name, "with department:", professor.dep_id);
      
      // Filter projects by professor's department
      query['department.dep_id'] = professor.dep_id;
    }
    
    // Add status filter if provided
    const statusFilter = req.query.status;
    if (statusFilter && ['pending', 'approved', 'declined'].includes(statusFilter)) {
      query.status = statusFilter;
    }
    
    // Fetch projects first
    const projects = await Invention.find(query)
      .sort({ createdAt: -1 })
      .lean();
    
// In backend/server.js

// Find the endpoint: app.get("/api/admin/projects", ...);
// And modify the Promise.all block inside it like this:

// ... inside app.get("/api/admin/projects", ...)
const projectsWithUserData = await Promise.all(projects.map(async (project) => {
    try {
        // Get user data
        const user = await Registration.findOne({ u_id: project.u_id })
            .select('name email department u_id')
            .lean();
        
        // Get professor data if approved/declined
        let approvedByData = null;
        let declinedByData = null;
        
        if (project.approvedBy) {
            approvedByData = await Professor.findOne({ professor_id: project.approvedBy })
                .select('professor_name professor_id')
                .lean();
        }
        
        if (project.declinedBy) {
            declinedByData = await Professor.findOne({ professor_id: project.declinedBy })
                .select('professor_name professor_id')
                .lean();
        }

        // --- NEW: Fetch Novelty Score ---
        const innoCheckData = await InnoCheck.findOne({ project_id: String(project.project_id) })
            .select('analyze_invention_data.noveltyScore')
            .lean();
            
        // Extract the score, defaulting to null if not found
        const noveltyScore = innoCheckData?.analyze_invention_data?.noveltyScore ?? null;
        // --- END NEW CODE ---
        
        return {
            _id: project._id,
            project_id: project.project_id,
            project_title: project.project_title,
            student: {
                id: user?.u_id || project.u_id,
                name: user?.name || 'Unknown',
                email: user?.email || 'Unknown'
            },
            department: project.department,
            status: project.status || 'pending',
            // --- NEW: Add noveltyScore to the returned object ---
            noveltyScore: noveltyScore,
            // --- END NEW CODE ---
            approvedBy: approvedByData,
            approvedAt: project.approvedAt,
            declinedBy: declinedByData,
            declinedAt: project.declinedAt,
            declineReason: project.declineReason,
            createdAt: project.createdAt,
            updatedAt: project.updatedAt
        };
    } catch (err) {
        console.error(`Error populating data for project ${project.project_id}:`, err);
        return {
            ...project, // return original project data on error
            student: { name: 'Error Loading' },
            noveltyScore: null // ensure noveltyScore is present but null
        };
    }
}));
// ... rest of the endpoint remains the same
    
    res.status(200).json({
      success: true,
      count: projectsWithUserData.length,
      data: projectsWithUserData,
      filteredBy: userRole === 'professor' ? 'department' : 'all'
    });
    
  } catch (error) {
    console.error("Error fetching projects:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching projects",
      error: error.message
    });
  }
});

// Get project status (for students to check their project status)
app.get("/api/project/:projectId/status", async (req, res) => {
  try {
    const { projectId } = req.params;
    const u_id = req.query.u_id;
    
    if (!u_id) {
      return res.status(400).json({
        success: false,
        message: "User ID is required"
      });
    }
    
    const project = await Invention.findOne({ 
      project_id: projectId,
      u_id: Number(u_id)
    })
    .populate({
      path: 'approvedBy',
      model: 'Professor',
      select: 'professor_name'
    })
    .populate({
      path: 'declinedBy',
      model: 'Professor',
      select: 'professor_name'
    });
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or access denied"
      });
    }
    
    res.status(200).json({
      success: true,
      data: {
        project_id: project.project_id,
        project_title: project.project_title,
        status: project.status,
        allowedModules: project.allowedModules,
        completedModules: project.completedModules,
        approvedBy: project.approvedBy?.professor_name,
        approvedAt: project.approvedAt,
        declinedBy: project.declinedBy?.professor_name,
        declinedAt: project.declinedAt,
        declineReason: project.declineReason
      }
    });
    
  } catch (error) {
    console.error("Error fetching project status:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching project status",
      error: error.message
    });
  }
});

// Update completed modules (called when a student completes a module)
app.put("/api/project/:projectId/module-complete", async (req, res) => {
  try {
    const { projectId } = req.params;
    const { module, u_id } = req.body;
    
    const project = await Invention.findOne({ 
      project_id: projectId,
      u_id: Number(u_id)
    });
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }
    
    // Add module to completed modules if not already there
    if (!project.completedModules.includes(module)) {
      project.completedModules.push(module);
      await project.save();
    }
    
    res.status(200).json({
      success: true,
      message: "Module marked as complete",
      completedModules: project.completedModules
    });
    
  } catch (error) {
    console.error("Error updating module status:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
});


// This route handles adding members to an existing project.
app.put('/api/project/:projectId/members', async (req, res) => {
  const { projectId } = req.params;
  const { members, u_id } = req.body; // u_id is the ID of the user performing the action

  // Basic validation
  if (!members || !Array.isArray(members) || members.length === 0) {
    return res.status(400).json({ success: false, message: 'Member data is missing or invalid.' });
  }
  if (!u_id) {
    return res.status(400).json({ success: false, message: 'User ID is required to perform this action.' });
  }

  try {
    // 1. Find the project by its project_id
    const project = await Invention.findOne({ project_id: projectId });

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    // 2. Security Check: Ensure the user performing the action is the project owner
    if (project.u_id !== u_id) {
      return res.status(403).json({ success: false, message: 'You are not authorized to add members to this project.' });
    }

    // 3. Business Logic Check: Ensure members haven't already been added
    if (project.members && project.members.length > 0) {
      return res.status(400).json({ success: false, message: 'This project already has members. Cannot add more.' });
    }

    // 4. Update the project document
    project.members = members;
    project.projectType = 'group'; // Change project type since members are added

    // 5. Save the updated project
    const updatedProject = await project.save();

    // 6. Send a success response with the updated project data
    return res.status(200).json({
      success: true,
      message: 'Members added successfully!',
      project: updatedProject,
    });

  } catch (error) {
    console.error('Error adding members to project:', error);
    return res.status(500).json({ success: false, message: 'An internal server error occurred.' });
  }
});

// backend/server.js - Add these endpoints

// Add the get IDF versions endpoint if it's missing
app.get("/api/idf-versions/:projectId", async (req, res) => {
  try {
    const { projectId } = req.params;
    const { u_id } = req.query;
    
    if (!u_id) {
      return res.status(400).json({ error: "User ID required" });
    }
    
    // Verify project access
    const project = await Invention.findOne({
      project_id: Number(projectId),
      $or: [
        { u_id: Number(u_id) },
        { 'members.u_id': Number(u_id) }
      ]
    });
    
    if (!project) {
      return res.status(403).json({ error: "Access denied" });
    }
    
    const versions = await IDFVersion.find({ 
      project_id: Number(projectId) 
    }).sort({ version_number: -1 });
    
    res.json({ 
      success: true, 
      versions,
      current_status: project.idf_status,
      can_access_innocheck: project.can_access_innocheck
    });
    
  } catch (error) {
    console.error("Error fetching IDF versions:", error);
    res.status(500).json({ error: "Failed to fetch IDF versions" });
  }
});


// Add the IDF revision endpoint if it's missing
app.post("/api/idf/revise", async (req, res) => {
  try {
    const { project_id, u_id, revised_content } = req.body;
    
    if (!project_id || !u_id || !revised_content) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    
    // Get current project
    const project = await Invention.findOne({ 
      project_id: Number(project_id),
      $or: [
        { u_id: Number(u_id) },
        { 'members.u_id': Number(u_id) }
      ]
    });
    
    if (!project) {
      return res.status(404).json({ error: "Project not found or access denied" });
    }
    
    // Get next version number
    const lastVersion = await IDFVersion.findOne({ 
      project_id: Number(project_id) 
    }).sort({ version_number: -1 });
    
    const nextVersion = lastVersion ? lastVersion.version_number + 1 : 1;
    
    // Mark previous versions as not current
    await IDFVersion.updateMany(
      { project_id: Number(project_id) },
      { is_current_version: false }
    );
    
    // Create new IDF version
    const newIDFVersion = new IDFVersion({
      project_id: Number(project_id),
      u_id: Number(u_id),
      version_number: nextVersion,
      idf_content: revised_content,
      status: 'pending_evaluation',
      is_current_version: true
    });
    
    await newIDFVersion.save();
    
    // Update project with new content
    project.pdf_text = revised_content;
    project.current_idf_version = nextVersion;
    project.idf_status = 'pending_evaluation';
    project.can_access_innocheck = false;
    await project.save();
    
    // Reset any existing InnoCheck data since IDF has changed
    await InnoCheck.deleteMany({ project_id: String(project_id) });
    
    res.json({
      success: true,
      message: "IDF revised successfully. Previous InnoCheck data cleared.",
      version_number: nextVersion,
      idf_version: newIDFVersion
    });
    
  } catch (error) {
    console.error("Error revising IDF:", error);
    res.status(500).json({ error: "Failed to revise IDF" });
  }
});


app.post("/api/idf/ai-suggestions", async (req, res) => {
  try {
    const { project_id, current_content, novelty_score } = req.body;
    
    if (!project_id || !current_content) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    
    // Get prior art summary from existing InnoCheck data
    let prior_art_summary = "Similar concepts found in patent databases";
    
    try {
      const innocheckData = await InnoCheck.findOne({ project_id: String(project_id) });
      if (innocheckData && innocheckData.analyze_invention_data && innocheckData.analyze_invention_data.comparisons) {
        // Extract titles from top 3 comparisons for context
        const topComparisons = innocheckData.analyze_invention_data.comparisons.slice(0, 3);
        prior_art_summary = topComparisons.map((comp, index) => 
          `${index + 1}. ${comp.details?.title || 'Patent analysis'}: Found overlapping features`
        ).join('\n');
      }
    } catch (err) {
      console.log("Could not fetch prior art context:", err.message);
      // Continue with default summary
    }
    
const prompt = `
# ROLE AND GOAL
You are an expert Patent Analyst and Innovation Consultant. Your task is to analyze an Invention Disclosure Form (IDF) that has scored low on an automated novelty assessment. Your primary goal is to provide a constructive, expert critique that empowers the inventor to refine their disclosure, emphasizing its unique aspects and overcoming similarities to existing technology.

# CONTEXT
- **Invention Disclosure Form (IDF) Content:** The user has submitted the following invention description.
- **Novelty Score:** The submission received a low score of **${novelty_score || 'N/A'}%**, indicating significant overlap with known concepts.
- **Key Prior Art Findings:** The low score is primarily due to similarities with the following concepts/patents/publications:
  """
  ${prior_art_summary} 
  """

# USER'S CURRENT IDF
"""
${current_content}
"""

# TASK
Based on all the information above, provide a detailed analysis and a strategic plan for the inventor to enhance the novelty of their disclosure. Adhere strictly to the following structured format.

---

### **Invention Novelty Enhancement Report**

**1. Executive Summary of Novelty Gap:**
Begin with a concise, high-level paragraph explaining *why* the invention, as currently described, has a low novelty score. Directly reference the key prior art findings.

**2. Analysis Against Prior Art:**
Provide a point-by-point comparison. For each key prior art finding you were given, explain the specific overlap with the user's IDF and, more importantly, identify any potential, even if subtle, points of differentiation that could be expanded upon.
- **Overlap with Prior Art 1:** [Explain the similarity]
- **Potential Differentiation from Prior Art 1:** [Suggest a possible angle of uniqueness]
- **Overlap with Prior Art 2:** [Explain the similarity]
- **Potential Differentiation from Prior Art 2:** [Suggest a possible angle of uniqueness]

**3. Strategic Recommendations for Enhancing Novelty:**
This is the core of your output. Provide specific, actionable strategies. Frame these as constructive advice.

*   **Refining the Core Inventive Concept:** Suggest ways to narrow the focus or shift the angle of the invention to move away from the prior art. Is there a more specific problem it can solve uniquely?
*   **Introducing Unique Technical Features:** Propose specific technical elements, process steps, or component combinations that are not present in the prior art.
*   **Exploring a Niche Application or Environment:** Suggest applying the invention to a different field, a specific user group, or a unique operational environment where the existing solutions are insufficient.
*   **Elaborating on Unexpected Results or Advantages:** Identify areas where the inventor could add data or detailed descriptions of non-obvious benefits.

**4. Actionable Content Rewrite Suggestions:**
Do NOT rewrite the entire IDF. Instead, provide targeted, side-by-side examples of how to improve specific, critical sentences from the original disclosure to better articulate novelty.

*   **Regarding the Problem Statement:**
    *   **Original:** "[Quote a sentence from the original IDF]"
    *   **Suggested Enhancement:** "[Provide a rewritten version that better frames the problem as unique]"
*   **Regarding the Core Mechanism:**
    *   **Original:** "[Quote a key sentence about how it works]"
    *   **Suggested Enhancement:** "[Rewrite it to include a specific, novel technical detail you recommended above]"

**5. Guiding Questions for the Inventor:**
Conclude with 3-5 thought-provoking questions to help the inventor think more deeply about their invention's uniqueness.
- Example: "What is the one specific technical feature that, if removed, would make your invention identical to existing solutions?"
- Example: "Can you quantify the primary benefit of your invention (e.g., speed, efficiency, cost) compared to the existing solutions?"

---

# IMPORTANT INSTRUCTIONS
- Maintain a professional, encouraging, and constructive tone.
- Base all suggestions firmly on the inventor's original core idea. Do not invent a completely new concept.
- Clearly distinguish between elements already present in the user's IDF and your proposed novel additions.
- Use clear, concise language, avoiding excessive jargon where possible.
`;
    
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          topP: 0.8,
          topK: 40,
          maxOutputTokens: 4096,
        }
      }
    );
    
    const suggestions = response.data.candidates[0].content.parts[0].text;
    
    // Save suggestions to current IDF version using a robust query
    await IDFVersion.updateOne(
      { 
        $or: [
            { project_id: Number(project_id) },
            { project_id: String(project_id) }
        ],
        is_current_version: true 
      },
      { 
        $set: {
          ai_suggestions: suggestions,
          updated_at: new Date()
        }
      }
    );
    
    res.json({
      success: true,
      suggestions
    });
    
  } catch (error) {
    console.error("Error generating AI suggestions:", error);
    res.status(500).json({ error: "Failed to generate AI suggestions" });
  }
});

app.post("/api/idf/apply-ai-suggestions", async (req, res) => {
  try {
    const { project_id, u_id, enhanced_content } = req.body;
    
    if (!project_id || !u_id || !enhanced_content) {
      return res.status(400).json({ error: "Missing required fields, including enhanced_content" });
    }
    
    // =================== FIX STARTS HERE (Line 4200) ===================
    // 1. First, try to find the document explicitly marked as the current version.
    let currentIDF = await IDFVersion.findOne({
      $or: [
        { project_id: Number(project_id) },
        { project_id: String(project_id) }
      ],
      is_current_version: true
    });

    // 2. FALLBACK: If no document is marked as current, find the one with the highest version number.
    if (!currentIDF) {
      console.warn(`No IDF with is_current_version=true found for project ${project_id}. Falling back to latest version number.`);
      currentIDF = await IDFVersion.findOne({
        $or: [
          { project_id: Number(project_id) },
          { project_id: String(project_id) }
        ]
      }).sort({ version_number: -1 }); // Sort descending to get the latest
    }
    // =================== FIX ENDS HERE ===================
    
    if (!currentIDF) {
      // This 404 now only triggers if the project has NO IDF versions at all.
      console.error(`FATAL: No IDF versions found for project ${project_id}`);
      return res.status(404).json({ error: "No IDF versions found for this project" });
    }

    const enhancedContent = enhanced_content.trim();
    
    const nextVersion = currentIDF.version_number + 1;
    
    await IDFVersion.updateMany(
      { project_id: currentIDF.project_id },
      { $set: { is_current_version: false } } // Use $set for clarity
    );
    
    const newIDFVersion = new IDFVersion({
      project_id: currentIDF.project_id,
      u_id: Number(u_id),
      version_number: nextVersion,
      idf_content: enhancedContent,
      status: 'ai_enhanced',
      is_current_version: true
    });
    
    await newIDFVersion.save();
    
    const project = await Invention.findOneAndUpdate(
      { project_id: currentIDF.project_id },
      {
        $set: {
          pdf_text: enhancedContent,
          current_idf_version: nextVersion,
          idf_status: 'pending_evaluation',
          can_access_innocheck: false
        }
      }
    );
    
    await InnoCheck.deleteMany({ project_id: String(project_id) });
    
    res.json({
      success: true,
      message: "AI suggestions applied successfully",
      enhanced_content: enhancedContent,
      version_number: nextVersion
    });
    
  } catch (error) {
    console.error("Error applying AI suggestions:", error);
    res.status(500).json({ error: "Failed to apply AI suggestions" });
  }
});


app.get("/api/professor/approved-projects", async (req, res) => {
    // This endpoint expects the professor's ID to be passed as a query parameter
    const professorId = req.query.professorId;

    if (!professorId) {
        return res.status(400).json({ success: false, message: "Professor ID is required." });
    }

    try {
        // Find all inventions where 'approvedBy' matches the professor's ID
        const projects = await Invention.find({ approvedBy: Number(professorId) })
            .sort({ approvedAt: -1 }) // Sort by most recently approved
            .lean(); // Use .lean() for better performance

        if (!projects) {
            return res.status(404).json({ success: false, data: [] });
        }

        // Enhance the project data with the student's name and email for display
        const populatedProjects = await Promise.all(
            projects.map(async (project) => {
                const student = await Registration.findOne({ u_id: project.u_id })
                    .select('name email')
                    .lean();
                
                return {
                    ...project,
                    studentName: student ? student.name : 'Unknown Student',
                    studentEmail: student ? student.email : 'N/A'
                };
            })
        );

        res.status(200).json({ success: true, data: populatedProjects });

    } catch (error) {
        console.error("Error fetching professor's approved projects:", error);
        res.status(500).json({ success: false, message: 'Server error while fetching projects.' });
    }
});

// New API: Fetch all student registrations for Admin Panel only
// app.get("/api/admin/students", authMiddleware(['admin']), async (req, res) => {
//     try {
//         const students = await Registration.find()
//             .select('-password') // Exclude password field
//             .sort({ createdAt: -1 }) // Newest first
//             .lean(); // Better performance (plain JS objects)

//         res.status(200).json({
//             success: true,
//             count: students.length,
//             data: students
//         });
//     } catch (error) {
//         console.error("Error fetching student data:", error);
//         res.status(500).json({
//             success: false,
//             message: "Server error while fetching student data",
//             error: error.message
//         });
//     }
// });




// Add this new endpoint. It MUST be placed after the authMiddleware is set up for admin routes.
// This assumes the professor logs in via the /admin/login route and gets an 'adminToken'.

app.get("/api/professor/projects", authMiddleware(['professor', 'admin']), async (req, res) => {
    try {
        // 1. Get the professor's ID from the token payload
        const professorId = req.user.professor_id; 
        if (!professorId) {
            return res.status(403).json({ message: "Invalid token: Professor ID missing." });
        }

        // 2. Find the professor to get their department ID
        const professor = await Professor.findOne({ professor_id: professorId });
        if (!professor) {
            return res.status(404).json({ message: "Professor profile not found." });
        }
        
        // 3. Find all inventions matching the professor's department ID
        const projects = await Invention.find({ 'department.dep_id': professor.dep_id })
            .sort({ createdAt: -1 })
            .lean(); // .lean() for performance

        // 4. (Optional but Recommended) Enhance projects with student info and novelty score
        const enhancedProjects = await Promise.all(projects.map(async (project) => {
            const student = await Registration.findOne({ u_id: project.u_id })
                .select('name email')
                .lean();

            const innoCheck = await InnoCheck.findOne({ project_id: String(project.project_id) })
                .select('analyze_invention_data.noveltyScore')
                .lean();
            
            return {
                ...project,
                studentName: student ? student.name : 'Unknown Student',
                studentEmail: student ? student.email : 'N/A',
                noveltyScore: innoCheck?.analyze_invention_data?.noveltyScore ?? null
            };
        }));

        res.status(200).json({ success: true, data: enhancedProjects });

    } catch (error) {
        console.error("Error fetching professor's projects:", error);
        res.status(500).json({ success: false, message: 'Server error fetching projects.' });
    }
});


// backend/server.js

app.post(
  "/api/projects/:projectId/generate-module",
  authMiddleware(["professor", "admin"]),
  async (req, res) => {
    const { projectId } = req.params;
    const { moduleName } = req.body; // e.g., 'provisional'
    const professorId = req.user.professor_id;

    try {
      // 1. Fetch project
      const project = await Invention.findOne({ project_id: projectId });
      if (!project) {
        return res.status(404).json({ message: "Project not found." });
      }

      // 2. Security check → professor must belong to same department
      const professor = await Professor.findOne({ professor_id: professorId });
      if (!professor || professor.dep_id !== project.department.dep_id) {
        return res.status(403).json({
          message:
            "Forbidden: You can only generate modules for projects in your department.",
        });
      }

      // 3. Ensure project is approved
      if (project.status !== "approved") {
        return res.status(400).json({
          message: "Project must be approved before generating modules.",
        });
      }

      // 4. Prevent duplicate module generation
      if (project.completedModules.includes(moduleName)) {
        return res.status(400).json({
          message: `${moduleName} draft has already been generated.`,
        });
      }

      // 5. Handle module generation logic
      let generatedContent;
      let DraftModel;

      switch (moduleName) {
        case "provisional":
          generatedContent = {
            title_of_invention: `Provisional for ${project.project_title}`,
            background_of_invention: `Generated background based on: ${project.pdf_text.substring(
              0,
              200
            )}...`,
            summery_of_invention: `Generated summary based on: ${project.pdf_text.substring(
              0,
              200
            )}...`,
            project_id: project.project_id.toString(),
            u_id: project.u_id,
          };
          DraftModel = ProvisionDraft;
          break;

        // Future modules can be added here
        // case "draftmaster":
        //   generatedContent = { ... };
        //   DraftModel = DraftMaster;
        //   break;

        default:
          return res
            .status(400)
            .json({ message: "Invalid or unsupported module name." });
      }

      // 6. Save the generated draft
      const draftDoc = new DraftModel(generatedContent);
      await draftDoc.save();

      // 7. Update project with completed module
      project.completedModules.push(moduleName);
      // project.allowedModules.push("draftmaster"); // unlock next if needed
      await project.save();

      return res.status(201).json({
        message: `${moduleName} draft generated successfully.`,
        project,
      });
    } catch (error) {
      console.error("Error generating module draft:", error);
      res.status(500).json({
        message: "Server error while generating module draft.",
      });
    }
  }
);


app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
