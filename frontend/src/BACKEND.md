# Kotlin/Ktor Backend Implementation Guide

This document describes the backend API that should be implemented using the [Kotlin Ktor Starter](https://github.com/initialcapacity/kotlin-ktor-starter) template to support the PDF to Knowledge Graph application.

## Architecture Overview

```
Frontend (React/TypeScript) → Backend API (Kotlin/Ktor) → Services
                                                         ├─ MinerU OCR
                                                         ├─ Entity Extraction (NLP)
                                                         └─ Database (PostgreSQL)
```

## Required Dependencies

Add these to your `build.gradle.kts`:

```kotlin
dependencies {
    // Ktor
    implementation("io.ktor:ktor-server-core")
    implementation("io.ktor:ktor-server-netty")
    implementation("io.ktor:ktor-server-content-negotiation")
    implementation("io.ktor:ktor-serialization-kotlinx-json")
    implementation("io.ktor:ktor-server-cors")
    
    // Database
    implementation("org.jetbrains.exposed:exposed-core:0.44.0")
    implementation("org.jetbrains.exposed:exposed-dao:0.44.0")
    implementation("org.jetbrains.exposed:exposed-jdbc:0.44.0")
    implementation("org.postgresql:postgresql:42.6.0")
    
    // File upload
    implementation("io.ktor:ktor-server-multipart")
    
    // Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core")
}
```

## Database Schema

```sql
-- Documents table
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    filename VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL,
    markdown TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Entities table
CREATE TABLE entities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    label VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Relationships table
CREATE TABLE relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    source_entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    target_entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    label VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Processing jobs table
CREATE TABLE processing_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    job_type VARCHAR(50) NOT NULL, -- 'ocr' or 'extraction'
    status VARCHAR(50) NOT NULL,
    progress INT DEFAULT 0,
    message TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_entities_document_id ON entities(document_id);
CREATE INDEX idx_relationships_document_id ON relationships(document_id);
CREATE INDEX idx_processing_jobs_document_id ON processing_jobs(document_id);
```

## API Endpoints

### 1. Upload Document

**POST** `/api/documents/upload`

Upload a PDF file for processing.

**Request:**
- Content-Type: `multipart/form-data`
- Body: PDF file in `file` field

**Response:**
```json
{
  "documentId": "uuid-here"
}
```

**Implementation:**
```kotlin
post("/api/documents/upload") {
    val multipart = call.receiveMultipart()
    var documentId: UUID? = null
    var filename = ""
    
    multipart.forEachPart { part ->
        when (part) {
            is PartData.FileItem -> {
                filename = part.originalFileName ?: "unknown.pdf"
                val bytes = part.streamProvider().readBytes()
                
                // Save document to database
                documentId = transaction {
                    Documents.insertAndGetId {
                        it[Documents.filename] = filename
                        it[Documents.status] = "uploaded"
                    }.value
                }
                
                // Save file to storage
                val file = File("uploads/${documentId}.pdf")
                file.writeBytes(bytes)
                
                // Start OCR processing in background
                launch {
                    processWithMinerU(documentId!!, file)
                }
            }
            else -> {}
        }
        part.dispose()
    }
    
    call.respond(HttpStatusCode.OK, mapOf("documentId" to documentId.toString()))
}
```

### 2. Get Processing Status

**GET** `/api/documents/{documentId}/status`

Get the current processing status of a document.

**Response:**
```json
{
  "documentId": "uuid",
  "status": "processing",
  "progress": 45,
  "stage": "ocr",
  "message": "Processing PDF with MinerU OCR..."
}
```

**Implementation:**
```kotlin
get("/api/documents/{id}/status") {
    val documentId = call.parameters["id"]?.let { UUID.fromString(it) }
        ?: return@get call.respond(HttpStatusCode.BadRequest)
    
    val job = transaction {
        ProcessingJobs
            .select { ProcessingJobs.documentId eq documentId }
            .orderBy(ProcessingJobs.createdAt to SortOrder.DESC)
            .limit(1)
            .firstOrNull()
    }
    
    if (job == null) {
        call.respond(HttpStatusCode.NotFound)
    } else {
        call.respond(ProcessingStatus(
            documentId = documentId.toString(),
            status = job[ProcessingJobs.status],
            progress = job[ProcessingJobs.progress],
            stage = job[ProcessingJobs.jobType],
            message = job[ProcessingJobs.message]
        ))
    }
}
```

### 3. Get Document Markdown

**GET** `/api/documents/{documentId}/markdown`

Get the markdown output from OCR.

**Response:**
```json
{
  "markdown": "# Document Title\n\n## Section 1..."
}
```

### 4. Extract Entities

**POST** `/api/documents/{documentId}/extract`

Trigger entity and relationship extraction.

**Response:**
```json
{
  "jobId": "uuid"
}
```

**Implementation:**
```kotlin
post("/api/documents/{id}/extract") {
    val documentId = call.parameters["id"]?.let { UUID.fromString(it) }
        ?: return@post call.respond(HttpStatusCode.BadRequest)
    
    val jobId = transaction {
        ProcessingJobs.insertAndGetId {
            it[ProcessingJobs.documentId] = documentId
            it[jobType] = "extraction"
            it[status] = "pending"
            it[progress] = 0
        }.value
    }
    
    // Start extraction in background
    launch {
        extractEntitiesAndRelationships(documentId, jobId)
    }
    
    call.respond(HttpStatusCode.OK, mapOf("jobId" to jobId.toString()))
}
```

### 5. Get Entities

**GET** `/api/documents/{documentId}/entities`

Get extracted entities for a document.

**Response:**
```json
[
  {
    "id": "uuid",
    "label": "Machine Learning",
    "type": "concept",
    "documentId": "uuid"
  }
]
```

### 6. Get Relationships

**GET** `/api/documents/{documentId}/relationships`

Get extracted relationships for a document.

**Response:**
```json
[
  {
    "id": "uuid",
    "source": "entity-uuid-1",
    "target": "entity-uuid-2",
    "label": "subset of",
    "documentId": "uuid"
  }
]
```

### 7. Get All Documents

**GET** `/api/documents`

List all documents.

**Response:**
```json
[
  {
    "id": "uuid",
    "filename": "document.pdf",
    "status": "completed",
    "createdAt": "2025-10-01T12:00:00Z",
    "updatedAt": "2025-10-01T12:05:00Z"
  }
]
```

### 8. Delete Document

**DELETE** `/api/documents/{documentId}`

Delete a document and all associated data.

**Response:**
```json
{
  "success": true
}
```

## MinerU OCR Integration

MinerU is a Python library for PDF extraction. You'll need to integrate it via:

1. **Python subprocess** - Call Python script from Kotlin
2. **HTTP service** - Run MinerU as a separate Python service
3. **RabbitMQ/Kafka** - Queue-based processing

### Example Python Service Integration

```kotlin
suspend fun processWithMinerU(documentId: UUID, pdfFile: File): String {
    // Update job status
    transaction {
        ProcessingJobs.insert {
            it[ProcessingJobs.documentId] = documentId
            it[jobType] = "ocr"
            it[status] = "processing"
            it[progress] = 0
        }
    }
    
    // Call MinerU Python service
    val client = HttpClient()
    val response = client.post("http://localhost:5000/process") {
        setBody(MultiPartFormDataContent(formData {
            append("file", pdfFile.readBytes(), Headers.build {
                append(HttpHeaders.ContentType, "application/pdf")
                append(HttpHeaders.ContentDisposition, "filename=${pdfFile.name}")
            })
        }))
    }
    
    val markdown = response.body<String>()
    
    // Update document with markdown
    transaction {
        Documents.update({ Documents.id eq documentId }) {
            it[Documents.markdown] = markdown
            it[Documents.status] = "completed"
        }
        
        ProcessingJobs.update({ 
            (ProcessingJobs.documentId eq documentId) and 
            (ProcessingJobs.jobType eq "ocr")
        }) {
            it[status] = "completed"
            it[progress] = 100
        }
    }
    
    return markdown
}
```

## Entity Extraction Service

You can use various NLP services:

1. **OpenAI API** - GPT-4 for entity extraction
2. **Local LLM** - Llama, Mistral via Ollama
3. **spaCy/Stanford NLP** - Traditional NLP libraries

### Example OpenAI Integration

```kotlin
suspend fun extractEntitiesAndRelationships(documentId: UUID, jobId: UUID) {
    val markdown = transaction {
        Documents.select { Documents.id eq documentId }
            .first()[Documents.markdown]
    }
    
    val openAI = OpenAI(apiKey = System.getenv("OPENAI_API_KEY"))
    
    val prompt = """
        Extract entities and relationships from this markdown document.
        Return JSON with:
        - entities: [{label, type}]
        - relationships: [{source, target, label}]
        
        Document:
        $markdown
    """.trimIndent()
    
    val response = openAI.completion(prompt)
    val result = Json.decodeFromString<ExtractionResult>(response)
    
    // Save to database
    transaction {
        result.entities.forEach { entity ->
            val entityId = Entities.insertAndGetId {
                it[Entities.documentId] = documentId
                it[label] = entity.label
                it[type] = entity.type
            }
        }
        
        result.relationships.forEach { rel ->
            Relationships.insert {
                it[Relationships.documentId] = documentId
                it[sourceEntityId] = findEntityId(rel.source)
                it[targetEntityId] = findEntityId(rel.target)
                it[label] = rel.label
            }
        }
    }
}
```

## CORS Configuration

```kotlin
install(CORS) {
    allowMethod(HttpMethod.Options)
    allowMethod(HttpMethod.Get)
    allowMethod(HttpMethod.Post)
    allowMethod(HttpMethod.Put)
    allowMethod(HttpMethod.Delete)
    allowHeader(HttpHeaders.ContentType)
    allowHeader(HttpHeaders.Authorization)
    anyHost() // For production, restrict to specific domains
}
```

## Environment Variables

Create a `.env` file:

```bash
# Database
DATABASE_URL=jdbc:postgresql://localhost:5432/pdf_graph
DATABASE_USER=postgres
DATABASE_PASSWORD=password

# MinerU Service
MINERU_SERVICE_URL=http://localhost:5000

# OpenAI (for entity extraction)
OPENAI_API_KEY=sk-...

# Server
PORT=8080
HOST=0.0.0.0
```

## Running the Backend

```bash
# Start PostgreSQL
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=password postgres

# Start MinerU Python service (separate project)
cd mineru-service
python app.py

# Start Kotlin/Ktor backend
./gradlew run
```

## Frontend Configuration

Update the frontend to use your backend:

```typescript
// In /services/api.ts
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
```

Then in your React app, change:
```typescript
const USE_REAL_API = true; // Enable real API calls
```

## Testing

```bash
# Upload a PDF
curl -X POST http://localhost:8080/api/documents/upload \
  -F "file=@test.pdf"

# Check status
curl http://localhost:8080/api/documents/{id}/status

# Get markdown
curl http://localhost:8080/api/documents/{id}/markdown

# Extract entities
curl -X POST http://localhost:8080/api/documents/{id}/extract

# Get entities
curl http://localhost:8080/api/documents/{id}/entities
```

## Next Steps

1. Clone the Kotlin Ktor Starter template
2. Implement the database schema
3. Create the API endpoints
4. Set up MinerU Python service
5. Integrate entity extraction (OpenAI/local LLM)
6. Deploy both services
7. Update frontend `BASE_URL` to point to your deployment
