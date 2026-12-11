# Project 04 - Starjot

Last updated: 14 November 2026

Duration: 10 October - 2 November 2026

Source code: [github.com/Asorajx/starjot](https://github.com/Asorajx/starjot)

## 1. Overview

Starjot is a browser-based workspace for creating notes and organising project work in one place.

It combines a note editor and canvas with project views, helping users capture information, organise ideas, and track work without switching between separate tools.

### 1.1 Problem

When notes, canvases and project tasks are kept in separate tools, there is no direct link between a task and the notes behind it, and finding something means checking each tool in turn.

### 1.2 Solution

Starjot brings notes and project organisation together in a single workspace. Users can create and organise notes, capture ideas on a canvas, and manage project work through different views.

### 1.3 Goals

- Capture and organise notes and ideas in one place
- Keep notes and project work accessible in one workspace
- Support different ways of viewing and managing work
- Allow users to find and connect related information
- Save workspace data locally in the browser

### 1.4 Key Features

| Feature | Description |
|---|---|
| Notespace | Create, edit, organise and search notes with rich text, images, tables and links. |
| Canvas | Arrange ideas visually with boxes and drawings. |
| Linked Notes | Connect related notes and see which notes link back to each one. |
| Import & Export | Bring in notes from common file types and export notes or canvases. |
| Boardspace | Plan project work in summary, list, board and timeline views. |
| Reminders & Inbox | Set reminders in notes and review them in an inbox when they are due. |
| Local Storage | Everything is saved in the browser, with no account needed. |

## 2. Scope

The current implementation does not provide:

- Cloud accounts or cross-device synchronisation
- Real-time collaboration between users
- A server-hosted workspace

## 3. Requirements

### 3.1 Functional Requirements

| ID | Requirement |
|---|---|
| FR-01 | Create, edit, delete and search notes. |
| FR-02 | Format note content as blocks, with links, images, tables and drawings. |
| FR-03 | Group notes into categories, and star notes to keep them at hand. |
| FR-04 | Place boxes and drawings on a canvas, and export it as PNG, PDF, Markdown or text. |
| FR-05 | Link notes to each other, and list the notes that link to the current one. |
| FR-06 | Import notes from Markdown, HTML, text, CSV and PDF files. |
| FR-07 | Export notes as PDF, HTML, Markdown or text. |
| FR-08 | Show project work in summary, list, board and timeline views. |
| FR-09 | Add a notification to the inbox when a reminder in a note comes due, kept unread until it is opened. |
| FR-10 | Search across the whole workspace from one search window. |
| FR-11 | Save notes, categories, project work, the inbox and preferences in the browser. |
| FR-12 | Keep a copy of any saved data that cannot be read, instead of overwriting it. |

### 3.2 Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Privacy | No accounts or server. All data stays in the current browser. |
| NFR-02 | Reliability | Damaged saved data is copied to its own key before anything replaces it, so it can be recovered. |
| NFR-03 | Usability | Light and dark themes. |
| NFR-04 | Maintainability | Storage code is kept apart from the interface, so the storage method can be replaced later. |
| NFR-05 | Maintainability | Type-checking, the tests and the build run on every push and pull request. |

## 4. Setup & Design

### 4.1 Technology Stack

| Technology | Purpose |
|---|---|
| React | Application interface |
| TypeScript | Application behaviour and type safety |
| CSS | Styling |
| Vite | Development and building |
| Browser storage | Locally saved data |
| Vitest | Automated testing |

### 4.2 System Architecture

Starjot separates the user interface, shared data types, and browser storage into different parts of the project.

- Notespace handles notes, editing, canvas content, and note organisation.
- Boardspace handles project work and its different views.
- Storage modules read and save workspace data and preferences in the browser.
- Search and shared components support navigation and interaction across the application.

### 4.3 Design Decisions

- Notes and project work are placed in the same application so related information is easier to access.
- Project work can be viewed in different ways from one shared set of data.
- Notes can contain structured content as well as visual canvas elements.

### 4.4 Installation & Usage

Starjot runs in the browser at [asorajx.github.io/starjot](https://asorajx.github.io/starjot/#home), with nothing to install.

To run it from source, run `npm install`, then `npm run dev`, and open the local address shown in the terminal.

## 5. Methodology

Starjot was developed as a modular application, with separate areas for notes, project work, storage, and shared interface components.

Features are supported by automated tests covering application behaviour, storage, editing, import and export, and other workspace functions. The project also includes type checking and a production build as part of its checks.

## 6. Testing & Findings

Starjot includes automated tests for areas such as note editing, storage, search, reminders, canvas, import and export, and project views. The tests are in [tests](../tests).

The automated tests provide repeatable checks, but they do not replace manual review of the interface and browser-specific behaviour.

## 7. Limitations & Risks

- Workspace data is stored in the current browser and may be lost if browser storage is cleared or becomes unavailable.
- Local data is not automatically synchronised between devices.
- Browser storage capacity can limit the amount of data that can be saved.
- Imported content may not retain every detail of its original formatting.
- Reminders depend on the application and browser environment; they should not be treated as a guaranteed notification service.
- Complex editing and canvas content may behave differently across browsers or screen sizes.

## 8. Challenges

| Challenge | How it was handled |
|---|---|
| Supporting several kinds of note content | The editor separates functionality such as text, images, tables, links, and drawings into modules. |
| Presenting project work in different ways | Boardspace provides summary, list, board, and timeline views of project work. |
| Keeping locally saved data usable | Storage modules handle reading and writing workspace data and retain copies of damaged data where possible. |

## 9. Lessons Learned

- Split a complex editor into independent modules. Separating text, images, tables, links and drawings made each kind of content easier to add and fix on its own.
- Build several views on one shared set of data. Summary, list, board and timeline stay in step because none of them keeps its own copy.
- Keep damaged data instead of discarding it. A saved copy leaves a way to recover work when something goes wrong.

## 10. Future Improvements

- **Desktop Application**
  - Develop an installable Windows application, with macOS support planned afterwards.
  - Adapt and test the editor, window controls, shortcuts, and printing for desktop use.
- **Workspace Storage**
  - Store workspace data in a user-selected local folder instead of relying on browser storage.
  - Support moving an existing browser workspace into the desktop application.
- **Backup & Recovery**
  - Add a full workspace backup and restore option, including notes, images, and project data.
  - Improve recovery from damaged files, failed saves, and conflicting changes.
- **Cross-Device Access**
  - Design workspace folders to work with third-party services such as OneDrive or Google Drive.
  - Detect conflicts and protect user data when changes occur on different devices.
- **Canvas Improvements**
  - Add more visual elements, such as images, shapes, and sticky notes.
- **Attachments**
  - Support additional files, such as PDFs, Word documents, spreadsheets, and ZIP files.
  - Explore in-app previews and opening files in external applications.
- **Notifications**
  - Explore desktop notifications and reminders when Starjot is not open.
- **Accessibility & Compatibility**
  - Continue improving keyboard navigation and accessibility.
  - Expand testing across browsers, screen sizes, and future desktop platforms.
- **Mobile Application**
  - Explore a mobile version after the desktop application is stable.
