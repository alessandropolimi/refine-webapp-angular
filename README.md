PROJECT: Trust Building in Users’ Interaction with Vision-Language Models
Interactive Survey Platform with Graph-Based Evaluation (Angular Edition)

This project is a web-based interactive survey platform designed to analyze how users build trust when interacting with Vision-Language Models (VLMs).
The system combines a multi-step survey workflow with multimedia content (videos) and interactive graph-based elements, allowing users to provide structured feedback across multiple stages.

The application is implemented as a full-stack web system with a clear separation between frontend, backend, and database layers.

General Architecture Overview

The platform follows a client–server architecture structured into three main components:

Frontend: A Single Page Application (SPA) developed with Angular.

Backend: A Node.js + Express REST API.

Database: A relational MySQL / MariaDB database for persistent storage.

Each component is developed independently and communicates through HTTP requests using JSON as the data exchange format.

Frontend Architecture (Angular)

The frontend is responsible for user interaction, navigation, state visualization, and static asset rendering.
It is implemented as an Angular SPA, where navigation is handled through the Angular Router without full page reloads.

Main Responsibilities

User authentication UI (login / registration screens)

Survey navigation and progress tracking (resume vs view mode)

Video playback and multi-step questionnaires

Collection of quantitative ratings and qualitative comments

Graph visualization for the “Ask Model / Graph” page

Communication with the backend REST API via HttpClient

Core Pages / Components

LoginComponent
Handles user login and triggers backend authentication. On success, stores the logged user in localStorage and redirects to the dashboard.

DashboardComponent
Displays the list of surveys for the logged user and allows:

Creating a new survey session

Resuming unfinished surveys

Viewing completed surveys (read-only navigation)

SurveyComponent
Core component for the survey workflow. It:

Implements a task/page navigation model (multi-page per task)

Loads videos from static assets

Loads graphs from assets/data/graph.json

Collects ratings and comments

Saves progress step-by-step using the backend API

Supports “resume” vs “view” logic via localStorage (surveyMode)

FinalComponent
Provides the final trust rating step and ends the flow by returning to the dashboard.

Routing (Angular Router)

Routing is defined in app.routes.ts and includes:

Redirect from / to /login

Lazy loading for /register

/dashboard, /survey/:id, /final

A safety redirect to avoid /survey without an ID

A wildcard route redirecting unknown URLs to /login

State Management

State is managed primarily inside components with class properties and lifecycle hooks (ngOnInit).
Lightweight persistence is handled through localStorage, used for:

loggedUser (current session user)

surveyMode (resume or view)

temporary survey flow variables (e.g., final trust rating)

Survey progress is synchronized with backend data using:

getSteps(surveyId) to load stored progress

local step mapping (stepsMap) to restore answers when navigating backwards

Backend Architecture (Node.js + Express REST API)

The backend is implemented as a REST API (Node.js + Express) and acts as the system’s persistence and business-logic layer.
It receives JSON payloads from the Angular frontend and stores/retrieves survey-related data from the MySQL/MariaDB database.

API Base URL

The Angular frontend calls the backend through:

http://localhost:3001/api/...

(as configured in SurveyService)

Available API Endpoints (as used by the frontend)

POST /api/user/login
Authenticates a user with username and password.

GET /api/survey/:username
Retrieves all surveys associated with a specific user (dashboard list).

POST /api/survey
Creates a new survey session for a user and returns a new survey ID.

POST /api/survey-step
Stores answers for a specific step (task/page data).
The frontend sends data page-by-page (not the full survey at once).

GET /api/survey-steps/:surveyId
Retrieves all saved steps for a given survey, enabling resume and backward navigation.

PUT /api/survey/:id/complete
Marks a survey as completed.

Design Notes

Each endpoint has a single responsibility, supporting modularity and maintainability.

The API follows a stateless REST approach and does not render server-side views.

Data is exchanged exclusively in JSON format.

The structure supports future extension (e.g., storing explicit graph IDs per task if required).

Graph Visualization Component

A key feature of the platform is the integration of interactive graphs that complement the video-based survey experience.

In this Angular version, graphs are handled as static experimental stimuli:

Stored as a JSON dataset: assets/data/graph.json

Loaded in the frontend using Angular HttpClient

Converted into internal structures (FrameGraph, FrameNode, FrameEdge)

Rendered as SVG diagrams

Nodes can be dragged to improve readability (client-side interaction)

Why graphs are handled in the frontend

Graphs are static resources used as experimental material, not user-generated content.
Therefore, they are loaded directly from assets, avoiding unnecessary backend complexity.

Database Design

The database is structured to support multiple users, multiple survey sessions, and step-based answer persistence.

Conceptual Structure

Users

Stores authentication credentials and optional demographic information.

Surveys

One record per survey session, linked to a user.

Includes completion state.

Survey Steps / Answers

Stores ratings and comments per step (task).

Enables partial completion and later resuming.

Supports retrieving stored values to populate UI when navigating backwards.

This relational design ensures data integrity while supporting the experimental workflow.

Frontend–Backend Communication

The frontend communicates with the backend via HTTP requests, exchanging JSON payloads.

Typical Data Flow

User logs in → frontend sends credentials to backend (/user/login)

Backend validates → frontend stores loggedUser

User starts a survey → backend creates a survey (POST /survey)

During the survey:

Answers are sent step-by-step (POST /survey-step)

Backend stores data persistently

If the user exits and returns later:

Backend provides saved steps (GET /survey-steps/:id)

Frontend resumes from the correct task/page

On completion:

Backend marks survey completed (PUT /survey/:id/complete)

Frontend redirects to the final screen

This approach improves robustness and reduces the risk of data loss.

Design Philosophy

The project emphasizes:

Modularity: clear separation between UI (Angular), logic/API (Node.js), and persistence (MySQL)

Scalability: easy addition of tasks, videos, or question logic

Usability: smooth navigation, back/continue behavior, and progress persistence

Research-oriented data collection: storage is structured for later quantitative and qualitative analysis

Conclusion

This platform provides a structured and extensible solution for studying trust in Vision-Language Models through interactive surveys.
By combining an Angular-based frontend, a Node.js/Express REST API backend, and a relational database, the system bridges user experience design with experimental research requirements, while supporting partial completion and reliable progress tracking.
