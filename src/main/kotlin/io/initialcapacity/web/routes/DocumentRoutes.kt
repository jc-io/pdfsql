package io.initialcapacity.web.routes

import io.ktor.server.routing.*
import io.ktor.server.application.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.http.*
import io.ktor.http.content.*
import java.io.File
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import kotlinx.serialization.Serializable
import kotlinx.coroutines.*

@Serializable
data class StatusResponse(val progress: Int, val stage: String, val markdownReady: Boolean)

data class DocumentStatus(
    var progress: Int = 0,
    var stage: String = "uploaded",
    var markdownReady: Boolean = false
)

data class DocumentData(
    val id: String,
    val filename: String,
    var markdown: String = "# Processing...",
    var status: DocumentStatus = DocumentStatus(),
    var entities: List<Map<String, String>> = listOf(),
    var relationships: List<Map<String, String>> = listOf()
)

val documents = ConcurrentHashMap<String, DocumentData>()

fun Routing.documentRoutes() {
    val scope = CoroutineScope(Dispatchers.IO + SupervisorJob())

    route("/documents") {

        /**
         * Upload + trigger MinerU model
         */
        post {
            val multipart = call.receiveMultipart()
            var uploadedDocumentId: String? = null

            val uploadDir = File("uploads")
            if (!uploadDir.exists()) uploadDir.mkdirs()

            multipart.forEachPart { part ->
                if (part is PartData.FileItem) {
                    val ext = File(part.originalFileName ?: "file").extension
                    val documentId = UUID.randomUUID().toString()
                    val file = File(uploadDir, "$documentId.$ext")

                    println("📄 Uploading document: ${file.absolutePath}")

                    part.streamProvider().use { input ->
                        file.outputStream().buffered().use { output ->
                            input.copyTo(output)
                        }
                    }

                    documents[documentId] = DocumentData(id = documentId, filename = file.name)
                    uploadedDocumentId = documentId
                }
                part.dispose()
            }

            if (uploadedDocumentId == null) {
                call.respondText("No file uploaded", status = HttpStatusCode.BadRequest)
                return@post
            }

            val doc = documents[uploadedDocumentId]!!
            doc.status.stage = "processing"
            doc.status.progress = 0
            doc.status.markdownReady = false

            // Respond immediately with document ID
            call.respond(mapOf("documentId" to uploadedDocumentId))

            // Launch MinerU in background coroutine
            scope.launch {
                try {
                    val inputFile = File("uploads/${doc.filename}")
                    val outputDir = File("uploads/md/${doc.id}")
                    if (!outputDir.exists()) outputDir.mkdirs()
            
                    // Adjust path to match what your script produces
                    val mdOutputFile = File("uploads/md/${doc.id}.md")
            
                    val process = ProcessBuilder(
                        "./MinerU/run_mineru.sh",
                        inputFile.absolutePath,
                        mdOutputFile.absolutePath // pass full path if script allows
                    ).redirectErrorStream(true).start()
            
                    process.inputStream.bufferedReader().useLines { lines ->
                        lines.forEach { println(it) }
                    }
            
                    val exitCode = process.waitFor()
            
                    if (exitCode == 0 && mdOutputFile.exists()) {
                        doc.markdown = mdOutputFile.readText()
                        doc.status.stage = "complete"
                        doc.status.progress = 100
                        doc.status.markdownReady = true
                    } else {
                        doc.markdown = "# Error: MinerU processing failed"
                        doc.status.stage = "error"
                        doc.status.progress = 100
                        doc.status.markdownReady = false
                    }
                } catch (e: Exception) {
                    println("❌ MinerU execution error: ${e.message}")
                    doc.status.stage = "error"
                    doc.status.progress = 100
                    doc.status.markdownReady = false
                    doc.markdown = "# Error: ${e.message}"
                }
            }
            
        }

        /**
         * Status endpoint with live progress
         */
        get("/{id}/status") {
            val id = call.parameters["id"]
            val doc = documents[id]
            if (doc != null) {
                call.respond(
                    StatusResponse(
                        progress = doc.status.progress,
                        stage = doc.status.stage,
                        markdownReady = doc.status.markdownReady
                    )
                )
            } else {
                call.respondText("Document not found", status = HttpStatusCode.NotFound)
            }
        }

        /**
         * Markdown retrieval (only once processing complete)
         */
        get("/{id}/markdown") {
            val id = call.parameters["id"]
            val doc = documents[id]

            if (doc == null) {
                call.respondText("Document not found", status = HttpStatusCode.NotFound)
                return@get
            }

            if (!doc.status.markdownReady) {
                call.respondText(
                    "Markdown not ready yet. Current stage: ${doc.status.stage}, progress: ${doc.status.progress}%",
                    status = HttpStatusCode.Accepted
                )
                return@get
            }

            call.respond(mapOf("markdown" to doc.markdown))
        }

        /**
         * List all documents
         */
        get {
            call.respond(documents.values.map {
                mapOf(
                    "id" to it.id,
                    "filename" to it.filename,
                    "status" to it.status.stage,
                    "progress" to it.status.progress,
                    "markdownReady" to it.status.markdownReady
                )
            })
        }
    }
}
