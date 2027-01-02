# Assignment 1 — Developing a Movie Reviews System

**Submission in pairs is mandatory.**

Develop a REST API for a movie and review database.

The system must include:

- **Movie management:** Add, edit, delete, search for, and display movie details. Movie information must include, among other things, the title, release year, genre, director, cast, and description.
- **Review management:** Add, edit, delete, and display reviews for movies, including a numeric rating and free-text content.
- **Movie details:** When displaying a movie's details, display the number of reviews submitted for that movie.
- **Movie ratings:** Calculate and display the average rating and the number of reviews.
- **User management:** Implement an authorization system.

## Technology and Engineering Requirements

Use the following technologies and principles:

- Backend: Node.js, Express, TypeScript
- Database: MongoDB via Mongoose
- Architecture: Separation of responsibilities between the different components of the code
- API: A REST interface documented using Swagger
- User management using JWT
- Testing: Unit, integration, and API tests following TDD principles
- Version control: Git and GitHub
- Swagger documentation

Maintain an organized project structure, handle errors, validate data, and ensure separation between system components.

## Submission

- Submit in pairs.
- Only one member of each pair should submit.
- Submit a file containing:
  - Student names and ID numbers
  - A link to a public GitHub repository
  - A link to a video demonstrating the system's tests being run and its Swagger documentation

**Note:** Many assignment details have intentionally been left open. Use your judgment to identify missing requirements and decide how to implement them so that the system behaves correctly and logically. For example, the assignment does not specify which actions require user authentication or whether the ID of the user who created a movie should be stored with that movie's data.
