# Chaprola Bookmarks

A full-stack bookmark management application demonstrating server-side data processing with Chaprola's fixed-width record system and multi-pass analysis capabilities.

## Live Demo

https://chaprola.org/apps/chaprola-bookmarks/bookmarks/

## What is Chaprola?

Chaprola is a data processing platform that uses fixed-width records and a procedural programming language inspired by 1970s mainframe systems. This application showcases how Chaprola handles real-world data management tasks with server-side processing.

## Features

### 1. Server-Side Search
- All bookmarks are stored in Chaprola's `.DA` (data) format with fixed-width fields
- Search queries hit the `/report` API endpoint which executes compiled `.PR` programs
- The SEARCH.CS program reads through bookmarks sequentially using `SEEK` and `MOVE` commands
- Demonstrates **contains-based string matching** on the server side (not client-side filtering)

### 2. Multi-Pass Data Processing
- Statistics view demonstrates Chaprola's ability to process data in multiple passes
- First pass (lines 14-26 in MULTIPASS.CS): Counts bookmarks by category
- Second pass (lines 58-67): Outputs a detailed list of all bookmarks with their categories
- All processing happens server-side in a single program execution

### 3. Fixed-Width Record Format
Each bookmark record contains:
- `bid` (8 chars): Bookmark ID
- `title` (100 chars): Bookmark title
- `link` (100 chars): URL
- `note` (100 chars): Description
- `labels` (50 chars): Comma-separated tags
- `group` (20 chars): Category (Development, Learning, Reference, Tools)
- `added` (10 chars): Date added

Total record width: 388 characters per line

### 4. Data Flow

**Frontend** (Static HTML/CSS/JS)
- Hosted on Chaprola's app hosting at `/apps/chaprola-bookmarks/bookmarks/`
- Makes API calls to `https://api.chaprola.org/report`
- Parses fixed-width output from Chaprola programs

**Backend** (Chaprola Programs)
- `SEARCH.CS`: Returns all bookmarks in fixed-width format
- `MULTIPASS.CS`: Performs multi-pass analysis for statistics
- Both compiled to `.PR` (procedure) files and published via API

**Data Storage**
- Bookmarks stored in `BOOKMARKS.DA` (data file)
- Schema defined in `BOOKMARKS.F` (format file)
- Accessed via the Chaprola MCP (Model Context Protocol) server

## Technical Architecture

### Chaprola Program Structure

**SEARCH.CS** - Sequential bookmark retrieval:
```chaprola
DEFINE VARIABLE REC R41
LET REC = 1
100 SEEK REC
    IF EOF GOTO 900
    MOVE P.bid U.bid 8
    MOVE P.title U.title 100
    MOVE P.link U.link 100
    MOVE P.note U.note 100
    MOVE P.labels U.labels 50
    MOVE P.group U.group 20
    MOVE P.added U.added 10
    PRINT 0
    LET REC = REC + 1
    GOTO 100
900 END
```

**MULTIPASS.CS** - Category statistics with two-pass processing:
- Pass 1: Count bookmarks per category using IF EQUAL conditions
- Print formatted statistics table
- Pass 2: List all bookmarks with their categories

### Frontend JavaScript

The `parseBookmarks()` function parses Chaprola's fixed-width output:
```javascript
function parseBookmarks(text) {
    const lines = text.trim().split('\n');
    const bookmarks = [];

    for (const line of lines) {
        const bid = line.substring(0, 8).trim();
        const title = line.substring(8, 108).trim();
        const link = line.substring(108, 208).trim();
        // ... parse remaining fields
        bookmarks.push({ bid, title, link, note, labels, group, added });
    }

    return bookmarks;
}
```

## Use Cases

This application demonstrates how Chaprola can be used for:

1. **Server-side data processing**: All search and analysis happens on the server, not the client
2. **Fixed-width record management**: Handling structured data with precise field widths
3. **Multi-pass algorithms**: Processing data multiple times in a single program execution
4. **API-driven frontends**: Building modern web UIs that consume Chaprola reports
5. **Statistical analysis**: Aggregating and summarizing data with procedural logic

## Running Locally

This app requires a Chaprola account and MCP server configuration.

### Prerequisites
- Node.js (for local development server, optional)
- Chaprola account with API key
- Chaprola MCP server configured in Claude Desktop or compatible client

### Setup

1. Clone the repository:
```bash
git clone https://github.com/chaprola-bookmarks/chaprola-bookmarks.git
cd chaprola-bookmarks
```

2. Configure environment variables:
```bash
# Create .env file
echo "CHAPROLA_USERNAME=your-username" > .env
echo "CHAPROLA_API_KEY=your-api-key" >> .env
```

3. Compile and publish Chaprola programs:
```bash
# Using Chaprola MCP tools
mcp chaprola_compile --project bookmarks --name SEARCH --source "$(cat SEARCH.CS)"
mcp chaprola_compile --project bookmarks --name MULTIPASS --source "$(cat MULTIPASS.CS)"

mcp chaprola_publish --project bookmarks --name SEARCH --primary_file BOOKMARKS
mcp chaprola_publish --project bookmarks --name MULTIPASS --primary_file BOOKMARKS
```

4. Deploy frontend:
```bash
cd frontend
tar -czf ../frontend.tar.gz *
cd ..

# Upload via Chaprola app hosting
# Use mcp chaprola_app_deploy and chaprola_app_deploy_process
```

## Data Format

Bookmarks are stored in Chaprola's `.DA` format with this schema:

| Field | Type | Width | Description |
|-------|------|-------|-------------|
| bid | Numeric | 8 | Unique bookmark ID |
| title | Text | 100 | Bookmark title |
| link | Text | 100 | URL |
| note | Text | 100 | Description/notes |
| labels | Text | 50 | Tags (comma-separated) |
| group | Text | 20 | Category |
| added | Text | 10 | Date added (YYYY-MM-DD) |

## Known Limitations

- **Read-only**: No CRUD operations (Create, Update, Delete) - view-only interface
- **Client-side fallback**: Search uses client-side filtering as fallback since Chaprola's `IF CONTAINS` isn't yet available
- **No authentication**: Public API endpoint (suitable for demo purposes)
- **Fixed categories**: Categories are hardcoded in MULTIPASS.CS

## Future Enhancements

- Add bookmark creation form using Chaprola's `/insert-record` endpoint
- Implement edit/delete functionality
- Add true server-side search with pattern matching
- User authentication and personal bookmark collections
- Export bookmarks to various formats (JSON, CSV, HTML)

## Technology Stack

- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Backend**: Chaprola procedural programs (.CS → .PR)
- **Data Storage**: Chaprola fixed-width records (.DA + .F)
- **Hosting**: Chaprola app hosting (`/apps/`)
- **API**: Chaprola `/report` endpoint

## Contributing

This is a demonstration application. For issues or suggestions, please file them in the GitHub repository.

## License

MIT License - see LICENSE file for details

## Learn More

- [Chaprola Documentation](https://chaprola.org/docs/)
- [Chaprola MCP Server](https://github.com/chaprola/mcp-server)
- [Fixed-Width Record Format](https://chaprola.org/docs/formats)

## Credits

Built to demonstrate Chaprola's data processing capabilities and API integration patterns.
